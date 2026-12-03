import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import * as crypto from 'crypto';
import * as cp from 'child_process';
import { getSettings, ImagePasteSettings } from './settings';
import { writeRenderedHtml, openRenderedInBrowser } from './export';
import {
  createImagePasteHelpers,
  extensionFromMime,
  extractLocalImageRefs,
  looksLikeAutoPastedImage,
  resolveAltText,
} from '@mikedown/core/shared/imagePaste';
import { githubAnchorId } from '@mikedown/core/shared/anchoring';
import { BacklinkEntry } from './backlinkProvider';
import { pickBestWikilinkTarget } from './wikilinkResolve';
import { SupportPrompt, SessionTracker } from './supportPrompt';
import { ENTRY_COPY } from './supportCopy';

const {
  formatInsertPath,
  isInsideManagedFolder,
  isOutsideResourceRoots,
  resolveFilename,
  resolveLocalImagePaths,
  resolveTargetFolder,
  resizeSiblingPath,
} = createImagePasteHelpers({
  path,
  sha1Hex: (data) => crypto.createHash('sha1').update(data).digest('hex'),
});
import { SupportAction } from './supportPromptEligibility';
import type { AiEngineService } from './ai/engineService';
import type { AiStatusBar } from './ai/statusBar';
import { handleAiMessage, isAiWebviewMessage } from './ai/webviewBridge';
import { isDocsBaseFile, type DocsHost } from './ai/docsHost';
import { saveAiSettingsPatch } from './ai/vscodeAi';
import { editorStrings, stringsAsJsonScript } from './l10nStrings';

/**
 * MikeDown custom text editor provider.
 *
 * Implements the VS Code CustomTextEditorProvider interface to render
 * Markdown files in a WYSIWYG webview panel.
 */
export class MarkdownEditorProvider implements vscode.CustomTextEditorProvider {
  public static readonly viewType = 'mikedown.editor';

  /**
   * M3 — Tracks the currently active webview panel so that extension commands
   * (registered in extension.ts) can post messages to the active editor.
   * Updated whenever resolveCustomTextEditor is called and the panel gains focus.
   */
  public static activePanel: vscode.WebviewPanel | undefined = undefined;
  /** The document associated with the currently active panel. */
  public static activeDocument: vscode.TextDocument | undefined = undefined;
  /** All open MikeDown webview panels mapped to their document, for broadcasting messages (e.g. theme changes). */
  private static openPanels = new Map<vscode.WebviewPanel, vscode.TextDocument>();
  /** Tracks panels by file path — when 2+ panels share a path, it's a diff view. */
  private static panelsByPath = new Map<string, Set<{ panel: vscode.WebviewPanel; webview: vscode.Webview }>>();
  /** Heading slugs waiting for the file a chat citation is opening to send `ready`. */
  private static pendingSectionReveal = new Map<string, string>();
  /** Tracks file paths with a pending diff redirect to prevent duplicate opens. */
  private static diffRedirectPending = new Set<string>();
  /** StatusBarManager (assigned by extension.ts) — doc + selection word/char counts. */
  public static statusBar: import('./statusBar').StatusBarManager | undefined = undefined;
  /** Last plain text per panel so we can re-show document stats on focus change. */
  private static lastDocTextByPanel = new WeakMap<vscode.WebviewPanel, string>();
  /** BacklinkProvider (assigned by extension.ts) — backs the sidebar Backlinks section. */
  public static backlinkProvider: import('./backlinkProvider').BacklinkProvider | undefined = undefined;
  /** TagProvider (assigned by extension.ts) — backs the tag click → QuickPick flow. */
  public static tagProvider: import('./tagProvider').TagProvider | undefined = undefined;
  /** Support-appeal engagement hook (assigned by extension.ts) — fires on each doc open. */
  public static onDocOpen: (() => void) | undefined = undefined;
  /** T2 test seam — see `dispatchTestMessage`'s doc comment. */
  public static instance: MarkdownEditorProvider | undefined = undefined;
  /** AI engines, adapters and the cloud gate (src/ai/engineService.ts); set on activate. */
  public static aiService: AiEngineService | undefined = undefined;
  /** Documentation bases for the Chat panel (src/ai/docsHost.ts); set on activate. */
  public static docsHost: DocsHost | undefined = undefined;
  /** The `AI: …` status bar item (src/ai/statusBar.ts); set on activate. */
  public static aiStatusBar: AiStatusBar | undefined = undefined;

  /** Push fresh engine statuses to every open panel (after a settings or status change). */
  public static async broadcastAiEngines(): Promise<void> {
    const service = MarkdownEditorProvider.aiService;
    if (!service || MarkdownEditorProvider.openPanels.size === 0) {return;}
    const engines = await service.listEngines().catch(() => []);
    for (const panel of MarkdownEditorProvider.openPanels.keys()) {
      void panel.webview.postMessage({ type: 'aiEngines', engines });
    }
  }

  /**
   * Broadcast the current backlink list to every open MikeDown panel. Called
   * by extension.ts whenever the workspace-wide index changes (save / create /
   * delete) so all visible sidebars stay in sync.
   */
  public static broadcastBacklinks(): void {
    if (!MarkdownEditorProvider.backlinkProvider) {return;}
    for (const [panel, doc] of MarkdownEditorProvider.openPanels) {
      MarkdownEditorProvider.sendBacklinksToWebview(panel.webview, doc);
    }
  }

  /**
   * Broadcast the workspace tag list (with doc counts) to every open panel —
   * feeds the sidebar Tags section and `#` autocomplete. Called by extension.ts
   * whenever the tag index changes.
   */
  public static broadcastTags(): void {
    for (const [panel, doc] of MarkdownEditorProvider.openPanels) {
      MarkdownEditorProvider.sendTagsToWebview(panel.webview, doc);
    }
  }

  /** Counts exclude the panel's own document; the webview merges in its live
   *  tags so typed-but-unsaved tags show up immediately. */
  private static sendTagsToWebview(webview: vscode.Webview, document: vscode.TextDocument): void {
    const tags = MarkdownEditorProvider.tagProvider?.getAllTags(document.uri.fsPath) ?? [];
    void webview.postMessage({ type: 'tags', tags });
  }

  /**
   * M3 — First visible MikeDown panel, in open order. Used by the
   * `mikedown.support` command when no panel is currently active (e.g. focus
   * moved to a non-MikeDown editor) but one is still visible in a split.
   */
  public static findVisiblePanel(): vscode.WebviewPanel | undefined {
    for (const panel of MarkdownEditorProvider.openPanels.keys()) {
      if (panel.visible) {
        return panel;
      }
    }
    return undefined;
  }

  /**
   * Open a documentation base file for a chat citation and bring its heading
   * into view. Always in MikeDown's own editor, since the text editor has no
   * reveal. A file that is already open is revealed where it is: a second panel
   * on one path reads as a diff view, which closes them all (`pathPanels` below).
   */
  private static async openDocsBaseFile(uri: vscode.Uri, section: string | undefined, viewColumn: vscode.ViewColumn): Promise<void> {
    const target = uri.fsPath;
    const open = MarkdownEditorProvider.panelsByPath.get(target);
    if (open && open.size > 0) {
      const [first] = open;
      first.panel.reveal(first.panel.viewColumn);
      if (section) {
        for (const p of open) {void p.webview.postMessage({ type: 'revealSection', slug: section });}
      }
      return;
    }
    try {
      await vscode.workspace.fs.stat(uri);
    } catch {
      void vscode.window.showWarningMessage(vscode.l10n.t('MikeDown could not find {0}. It may have moved or been deleted.', path.basename(target)));
      return;
    }
    if (section) {
      MarkdownEditorProvider.pendingSectionReveal.set(target, section);
      setTimeout(() => MarkdownEditorProvider.pendingSectionReveal.delete(target), 15_000);
    }
    try {
      await vscode.commands.executeCommand('vscode.openWith', uri, 'mikedown.editor', { viewColumn });
    } catch (err) {
      MarkdownEditorProvider.pendingSectionReveal.delete(target);
      void vscode.window.showWarningMessage(vscode.l10n.t('MikeDown could not open {0}: {1}', path.basename(target), String(err)));
    }
  }

  private static sendBacklinksToWebview(
    webview: vscode.Webview,
    document: vscode.TextDocument
  ): void {
    if (!MarkdownEditorProvider.backlinkProvider) {return;}
    const entries = MarkdownEditorProvider.backlinkProvider.getBacklinksFor(document.uri);
    const workspaceFolder = vscode.workspace.getWorkspaceFolder(document.uri);
    // Occurrence index per (source file + link href): entries arrive in line
    // order, matching the document order of the rendered `<a>` elements, so the
    // Nth backlink here scrolls to the Nth matching link in the opened doc.
    const occurrenceCounts = new Map<string, number>();
    const items = entries.map(e => {
      const fsPath = e.sourceFile.fsPath;
      const displayPath = workspaceFolder
        ? path.relative(workspaceFolder.uri.fsPath, fsPath).split(path.sep).join('/')
        : path.basename(fsPath);
      // openLink resolves hrefs relative to the current document. We use the
      // source file's path relative to the current doc's directory so the
      // existing 'openLink' handler can navigate to it without a new code path.
      const fromDir = path.dirname(document.uri.fsPath);
      const rel = path.relative(fromDir, fsPath).split(path.sep).join('/');
      const href = rel.startsWith('.') ? rel : './' + rel;
      const occKey = `${fsPath}\n${e.linkHref}`;
      const occurrence = occurrenceCounts.get(occKey) ?? 0;
      occurrenceCounts.set(occKey, occurrence + 1);
      return {
        uri: href,
        displayPath,
        line: e.lineNumber,
        lineText: e.lineText,
        linkHref: e.linkHref,
        occurrence,
      };
    });
    void webview.postMessage({ type: 'backlinks', items });
  }

  /**
   * Per-document baselines for orphan-image cleanup. Keyed by document fsPath.
   *
   * `imagePathsBaseline` is the set of absolute on-disk image paths that were
   * referenced by the document at last save (or initial open). On each save we
   * compute what's currently referenced and delete anything that fell out of
   * the set — provided it's inside the configured imagePaste folder and no
   * other markdown file in the workspace references it.
   *
   * `sessionPastedAbsPaths` covers the paste-then-delete-before-save case:
   * images written this session that haven't been part of any saved baseline
   * yet, but should be cleaned up if the user removes them before saving.
   */
  private imagePathsBaseline = new Map<string, Set<string>>();
  private sessionPastedAbsPaths = new Map<string, Set<string>>();

  /** Support appeal — persisted state, URLs, and side effects (M3, src/supportPrompt.ts). */
  public readonly supportPrompt: SupportPrompt;

  constructor(private readonly context: vscode.ExtensionContext) {
    this.supportPrompt = new SupportPrompt(context);
    MarkdownEditorProvider.instance = this;
  }

  /**
   * T2 test seam: invoke a webview→host message handler directly, bypassing
   * the real webview's `onDidReceiveMessage` round trip — integration tests
   * running under @vscode/test-electron can't script the actual webview
   * content (it's a real Electron webview, not something Mocha can type
   * into). Only wires the handlers the slash-command integration tests
   * need; extend as more messages need direct-dispatch coverage.
   */
  public async dispatchTestMessage(
    document: vscode.TextDocument,
    webviewPanel: vscode.WebviewPanel,
    message: WebviewMessage
  ): Promise<void> {
    switch (message.type) {
      case 'saveSettings':
        this.handleSaveSettings(webviewPanel, message);
        return;
      case 'pickImage':
        await this.handlePickImage(document, webviewPanel.webview, message);
        return;
    }
  }

  /** Handles a `saveSettings` message from the webview: persists whichever
   *  fields the payload carries into `mikedown.*` config, then shows either
   *  the slash-menu-disable toast (Open Settings / Undo) or the generic
   *  "settings saved" toast. Extracted out of the `onDidReceiveMessage`
   *  switch so `dispatchTestMessage` (T2) can invoke it directly. */
  private handleSaveSettings(webviewPanel: vscode.WebviewPanel, message: WebviewMessage): void {
    const settings = (message as any).settings || {};
    const config = vscode.workspace.getConfiguration('mikedown');
    if (settings.fontSize) {
      updateSetting(config, 'fontSize', settings.fontSize);
    }
    if (typeof settings.ctrlWheelZoom === 'boolean') {
      updateSetting(config, 'ctrlWheelZoom', settings.ctrlWheelZoom);
    }
    if (settings.fontFamily !== undefined) {
      updateSetting(config, 'fontFamily', settings.fontFamily);
    }
    if (settings.headingFontFamily !== undefined) {
      updateSetting(config, 'headingFontFamily', settings.headingFontFamily);
    }
    if (settings.imagePaste && typeof settings.imagePaste === 'object') {
      const ip = settings.imagePaste;
      const pairs: Array<[string, unknown]> = [
        ['imagePaste.enabled', ip.enabled],
        ['imagePaste.folder', ip.folder],
        ['imagePaste.folderRelativeTo', ip.folderRelativeTo],
        ['imagePaste.filenamePattern', ip.filenamePattern],
        ['imagePaste.pathStyle', ip.pathStyle],
        ['imagePaste.altText', ip.altText],
        ['imagePaste.maxSizeMB', ip.maxSizeMB],
        ['imagePaste.cleanupUnreferenced', ip.cleanupUnreferenced],
      ];
      for (const [key, value] of pairs) {
        if (value !== undefined) {
          updateSetting(config, key, value);
        }
      }
    }
    if (settings.imageResize && typeof settings.imageResize === 'object') {
      const ir = settings.imageResize;
      if (ir.overwrite !== undefined) {
        updateSetting(config, 'imageResize.overwrite', ir.overwrite);
      }
    }
    if (typeof settings.wikilinkCreateOnClick === 'boolean') {
      updateSetting(config, 'wikilink.createOnClick', settings.wikilinkCreateOnClick);
    }
    // Sidebar defaults — only seed values for newly-opened panels.
    // Use "Apply to open documents" in the modal to push to open panels.
    if (settings.sidebarVisibility === 'always' || settings.sidebarVisibility === 'never') {
      updateSetting(config, 'sidebar.visibility', settings.sidebarVisibility);
    }
    if (settings.sidebarPosition === 'left' || settings.sidebarPosition === 'right') {
      updateSetting(config, 'sidebar.position', settings.sidebarPosition);
    }
    // Support appeal footer link (M6) — the Appearance checkbox and the
    // footer's × (dismiss forever) both post this key.
    const supportShowSidebarLink = (settings as { supportShowSidebarLink?: unknown }).supportShowSidebarLink;
    if (typeof supportShowSidebarLink === 'boolean') {
      void config.update('support.showSidebarLink', supportShowSidebarLink, vscode.ConfigurationTarget.Global);
    }
    if (typeof settings.sidebarWidth === 'number' && settings.sidebarWidth >= 160 && settings.sidebarWidth <= 360) {
      updateSetting(config, 'sidebar.width', Math.round(settings.sidebarWidth));
    }
    // Behavior tab
    if (typeof settings.defaultEditor === 'boolean') {
      updateSetting(config, 'defaultEditor', settings.defaultEditor);
    }
    if (settings.linkClickBehavior === 'navigateCurrentTab' || settings.linkClickBehavior === 'openNewTab' || settings.linkClickBehavior === 'showContextMenu') {
      updateSetting(config, 'linkClickBehavior', settings.linkClickBehavior);
    }
    if (typeof settings.autoReloadUnmodifiedFiles === 'boolean') {
      updateSetting(config, 'autoReloadUnmodifiedFiles', settings.autoReloadUnmodifiedFiles);
    }
    if (typeof settings.renderMermaidDiagrams === 'boolean') {
      updateSetting(config, 'renderMermaidDiagrams', settings.renderMermaidDiagrams);
    }
    if (typeof settings.renderMath === 'boolean') {
      updateSetting(config, 'renderMath', settings.renderMath);
    }
    if (typeof settings.tagsEnabled === 'boolean') {
      updateSetting(config, 'tags.enabled', settings.tagsEnabled);
    }
    if (settings.themeToggleScope === 'vscode' || settings.themeToggleScope === 'editorOnly') {
      updateSetting(config, 'themeToggleScope', settings.themeToggleScope);
    }
    // Markdown tab
    if (settings.markdownNormalization === 'preserve' || settings.markdownNormalization === 'normalize') {
      updateSetting(config, 'markdownNormalization', settings.markdownNormalization);
    }
    if (
      settings.headingRenameUpdateLinks === 'ask' ||
      settings.headingRenameUpdateLinks === 'always' ||
      settings.headingRenameUpdateLinks === 'never'
    ) {
      updateSetting(config, 'headingRename.updateLinks', settings.headingRenameUpdateLinks);
    }
    if (
      settings.headingNumbering === 'off' ||
      settings.headingNumbering === 'fromH1' ||
      settings.headingNumbering === 'fromH2'
    ) {
      updateSetting(config, 'headingNumbering', settings.headingNumbering);
    }
    if (settings.tocStyle === 'list' || settings.tocStyle === 'placeholder') {
      updateSetting(config, 'tocStyle', settings.tocStyle);
    }
    if (typeof settings.tablePadColumns === 'boolean') {
      updateSetting(config, 'tables.padColumns', settings.tablePadColumns);
    }
    if (settings.normalizationStyle && typeof settings.normalizationStyle === 'object') {
      const ns = settings.normalizationStyle;
      if (ns.boldMarker === '**' || ns.boldMarker === '__') {
        updateSetting(config, 'normalizationStyle.boldMarker', ns.boldMarker);
      }
      if (ns.italicMarker === '*' || ns.italicMarker === '_') {
        updateSetting(config, 'normalizationStyle.italicMarker', ns.italicMarker);
      }
      if (ns.listMarker === '-' || ns.listMarker === '*' || ns.listMarker === '+') {
        updateSetting(config, 'normalizationStyle.listMarker', ns.listMarker);
      }
      if (ns.headingStyle === 'atx' || ns.headingStyle === 'setext') {
        updateSetting(config, 'normalizationStyle.headingStyle', ns.headingStyle);
      }
    }
    // Spelling tab
    if (typeof settings.spellCheckEnabled === 'boolean') {
      updateSetting(config, 'spellCheck.enabled', settings.spellCheckEnabled);
    }
    if (settings.spellCheckLanguage === 'en' || settings.spellCheckLanguage === 'en-GB') {
      updateSetting(config, 'spellCheck.language', settings.spellCheckLanguage);
    }
    if (typeof settings.spellCheckIgnoreCodeBlocks === 'boolean') {
      updateSetting(config, 'spellCheck.ignoreCodeBlocks', settings.spellCheckIgnoreCodeBlocks);
    }
    if (Array.isArray(settings.spellCheckUserWords)) {
      // Global scope so the custom dictionary follows the user across
      // workspaces and rides Settings Sync.
      const words = (settings.spellCheckUserWords as unknown[])
        .filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
        .map(w => w.trim());
      updateSetting(config, 'spellCheck.userWords', words);
    }
    // Behavior tab — slash commands
    if (typeof settings.slashCommandsEnabled === 'boolean') {
      updateSetting(config, 'slashCommands.enabled', settings.slashCommandsEnabled);
    }
    if (settings.slashCommandsDateFormat === 'iso' || settings.slashCommandsDateFormat === 'long') {
      updateSetting(config, 'slashCommands.dateFormat', settings.slashCommandsDateFormat);
    }
    if (typeof settings.slashCommandsTimeZone === 'string') {
      updateSetting(config, 'slashCommands.timeZone', settings.slashCommandsTimeZone);
    }
    // Toolbar layout: null (Reset to Default) removes the user setting. Always
    // Global; the setting is application scoped, so a workspace copy is ignored.
    if (settings.toolbarLayout === null) {
      updateSetting(config, 'toolbarLayout', undefined);
    } else if (settings.toolbarLayout && typeof settings.toolbarLayout === 'object' && !Array.isArray(settings.toolbarLayout)) {
      updateSetting(config, 'toolbarLayout', settings.toolbarLayout);
    }
    // AI tab: `ai.*` keys from serializeAiSettings (never a secret).
    if (Object.keys(settings).some(k => k.startsWith('ai.'))) {
      void saveAiSettingsPatch(settings);
    }
    // The in-menu "Turn off slash commands" footer row saves with
    // source: 'slashMenu' — show a dedicated toast with Open Settings /
    // Undo instead of (not in addition to) the generic save toast.
    if (message.source === 'slashMenu') {
      const openSettings = vscode.l10n.t('Open Settings');
      const undo = vscode.l10n.t('Undo');
      void vscode.window.showInformationMessage(
        vscode.l10n.t('Slash commands are turned off. You can turn them back on in MikeDown Settings → Behavior.'),
        openSettings,
        undo
      ).then(selection => {
        if (selection === openSettings) {
          void webviewPanel.webview.postMessage({ type: 'command', command: 'openSettings', tab: 'behavior' });
        } else if (selection === undo) {
          updateSetting(vscode.workspace.getConfiguration('mikedown'), 'slashCommands.enabled', true);
        }
        // Dismissing (selection undefined) does nothing.
      });
    } else if (!(message as any).silent) {
      // "Add to Dictionary" saves silently — a toast on every added word
      // would be noise.
      void vscode.window.showInformationMessage(vscode.l10n.t('MikeDown settings saved.'));
    }
  }

  /**
   * Called when VS Code opens a file with this custom editor.
   */
  // eslint-disable-next-line @typescript-eslint/require-await -- interface requires an async-compatible signature (Thenable<void>); this override happens to have no top-level await
  public async resolveCustomTextEditor(
    document: vscode.TextDocument,
    webviewPanel: vscode.WebviewPanel,
    _token: vscode.CancellationToken
  ): Promise<void> {
    // Configure the webview
    // M7 — Include the document's parent directory (and workspace folders) in
    // localResourceRoots so that relative image paths can be resolved and served.
    const workspaceFolderRoots = (vscode.workspace.workspaceFolders ?? []).map(f => f.uri);
    const docDirUri = vscode.Uri.joinPath(document.uri, '..');
    webviewPanel.webview.options = {
      enableScripts: true,
      localResourceRoots: [
        vscode.Uri.file(path.join(this.context.extensionPath, 'packages', 'core', 'src', 'styles')),
        // vscode-theme.css: maps the VS Code theme onto the core's --mikedown-* tokens.
        vscode.Uri.file(path.join(this.context.extensionPath, 'src', 'webview')),
        vscode.Uri.file(path.join(this.context.extensionPath, 'dist')),
        vscode.Uri.file(path.join(this.context.extensionPath, 'out', 'webview')),
        // Hunspell dictionaries, fetched by the webview's spell checker.
        vscode.Uri.file(path.join(this.context.extensionPath, 'dictionaries')),
        // KaTeX stylesheet + fonts for math rendering.
        vscode.Uri.file(path.join(this.context.extensionPath, 'node_modules', 'katex', 'dist')),
        docDirUri,
        ...workspaceFolderRoots
      ]
    };

    // Set the initial HTML content
    webviewPanel.webview.html = this.getWebviewContent(webviewPanel.webview);

    // M3 — Track the active panel so extension commands can post messages to it.
    MarkdownEditorProvider.activePanel = webviewPanel;
    MarkdownEditorProvider.activeDocument = document;
    MarkdownEditorProvider.openPanels.set(webviewPanel, document);

    // Nag-prompt engagement signal — count each document open.
    MarkdownEditorProvider.onDocOpen?.();

    // Track panels by file path for diff detection.
    const fsPath = document.uri.fsPath;
    const entry = { panel: webviewPanel, webview: webviewPanel.webview };
    if (!MarkdownEditorProvider.panelsByPath.has(fsPath)) {
      MarkdownEditorProvider.panelsByPath.set(fsPath, new Set());
    }
    const pathPanels = MarkdownEditorProvider.panelsByPath.get(fsPath)!;
    pathPanels.add(entry);

    // Diff detection: a known diff scheme (git:/gitfs: from Source Control) or
    // 2+ panels sharing the same path indicates VS Code opened a diff view.
    // Redirect to the source text diff for proper green/red line highlighting.
    // Must be an allowlist — remote sessions can hand us vscode-remote: URIs
    // for ordinary files, which are NOT diffs and must load the editor.
    const DIFF_SCHEMES = ['git', 'gitfs', 'pr'];
    if (DIFF_SCHEMES.includes(document.uri.scheme) || pathPanels.size > 1) {
      // Register dispose handler for cleanup before returning early
      webviewPanel.onDidDispose(() => {
        MarkdownEditorProvider.openPanels.delete(webviewPanel);
        if (MarkdownEditorProvider.activePanel === webviewPanel) {
          MarkdownEditorProvider.activePanel = undefined;
          MarkdownEditorProvider.activeDocument = undefined;
        }
        const panels = MarkdownEditorProvider.panelsByPath.get(fsPath);
        if (panels) {
          panels.delete(entry);
          if (panels.size === 0) {
            MarkdownEditorProvider.panelsByPath.delete(fsPath);
          }
        }
      });

      // Only trigger the source diff redirect once per file path
      if (!MarkdownEditorProvider.diffRedirectPending.has(fsPath)) {
        MarkdownEditorProvider.diffRedirectPending.add(fsPath);
        const fileUri = vscode.Uri.file(fsPath);
        // eslint-disable-next-line @typescript-eslint/no-misused-promises -- fire-and-forget by design; setTimeout ignores the returned promise
        setTimeout(async () => {
          MarkdownEditorProvider.diffRedirectPending.delete(fsPath);
          try {
            await vscode.commands.executeCommand('mikedown.showDiff', fileUri);
          } catch { /* git history unavailable */ }
          // Close the WYSIWYG diff panels since the source diff is now open
          const panels = MarkdownEditorProvider.panelsByPath.get(fsPath);
          if (panels) {
            for (const p of [...panels]) {
              p.panel.dispose();
            }
          }
        }, 0);
      }

      return; // Skip full WYSIWYG editor setup
    }
    MarkdownEditorProvider.aiStatusBar?.setEditorActive(true);
    webviewPanel.onDidChangeViewState(e => {
      if (e.webviewPanel.active) {
        MarkdownEditorProvider.activePanel = webviewPanel;
        MarkdownEditorProvider.activeDocument = document;
        // Re-show document stats for this panel immediately from cache.
        // Selection stats are ephemeral — webview re-posts on selectionUpdate.
        const sb = MarkdownEditorProvider.statusBar;
        if (sb) {
          sb.hideSelection();
          const cached = MarkdownEditorProvider.lastDocTextByPanel.get(webviewPanel);
          if (cached !== undefined) {sb.showDocument(cached);}
          else {sb.hide();}
        }
        MarkdownEditorProvider.aiStatusBar?.setEditorActive(true);
      } else if (MarkdownEditorProvider.activePanel === webviewPanel) {
        MarkdownEditorProvider.activePanel = undefined;
        MarkdownEditorProvider.activeDocument = undefined;
        MarkdownEditorProvider.aiStatusBar?.setEditorActive(false);
      }
    });

    // Send initial document content to the webview.
    // IMPORTANT: use document.getText() directly — no transformation that could trigger a change event.
    //
    // Dirty-flag guarantee chain:
    //   1. resolveCustomTextEditor sends 'update' with raw content (here via updateWebview)
    //   2. Webview sets isLoading = true, calls setContent, sets isLoading = false
    //   3. onUpdate is suppressed during load → no 'edit' message → no WorkspaceEdit → dirty flag stays clean
    this.updateWebview(document, webviewPanel.webview);
    this.sendThemeToWebview(webviewPanel.webview);
    this.sendSettingsToWebview(webviewPanel.webview, document);

    // Snapshot the set of images this doc references at open time. Orphan
    // cleanup compares against this baseline on save to figure out what was
    // removed. Subsequent saves replace it with the new set.
    if (!this.imagePathsBaseline.has(document.uri.fsPath)) {
      this.imagePathsBaseline.set(
        document.uri.fsPath,
        this.computeReferencedImagePaths(document.uri, document.getText())
      );
    }

    // Listen for configuration changes and broadcast to ALL open panels
    // so that e.g. toggling editor theme in one tab updates all tabs.
    const configListener = vscode.workspace.onDidChangeConfiguration(e => {
      if (e.affectsConfiguration('mikedown')) {
        for (const [panel, doc] of MarkdownEditorProvider.openPanels) {
          this.sendThemeToWebview(panel.webview);
          this.sendSettingsToWebview(panel.webview, doc);
          // Sidebar config changes are *defaults* for newly-opened panels.
          // Existing panels keep their session state (pin/position/width set
          // via the header). Users can re-apply via Settings → Apply button.
        }
      }
    });
    this.context.subscriptions.push(configListener);

    // v1.6.0 — Watch image files in the document directory tree so the webview
    // can flag images as broken the moment their on-disk file is deleted (or
    // un-flag them when the file reappears). Without this, a deleted image
    // keeps rendering its last-loaded bytes until the document is reloaded.
    const imageWatcher = vscode.workspace.createFileSystemWatcher(
      new vscode.RelativePattern(docDirUri, '**/*.{png,jpg,jpeg,gif,webp,svg,bmp,avif,ico,tiff,tif}')
    );
    const broadcastImageStatus = (uri: vscode.Uri, exists: boolean): void => {
      void webviewPanel.webview.postMessage({
        type: exists ? 'imageFileFound' : 'imageFileMissing',
        uri: webviewPanel.webview.asWebviewUri(uri).toString(),
        fsPath: uri.fsPath,
      });
    };
    const imageWatcherDeleteSub = imageWatcher.onDidDelete(uri => {
      broadcastImageStatus(uri, false);
    });
    const imageWatcherCreateSub = imageWatcher.onDidCreate(uri => {
      broadcastImageStatus(uri, true);
    });

    // Track in-flight webview edits to suppress their change events.
    // Uses a counter of in-flight edits (not events): the guard stays up
    // for the entire duration of each applyEdit() call, so even if a single
    // WorkspaceEdit fires multiple onDidChangeTextDocument events (e.g.
    // delete + insert for a full-document replace), all of them are suppressed.
    let webviewEditsInFlight = 0;

    // M3 — Support appeal: this panel's current editing session (edit count +
    // first-edit timestamp), so a save can be checked for "was this preceded
    // by real editing" without persisting anything per keystroke. Reset after
    // each save is evaluated by supportPrompt.onSaveAfterSession.
    const supportSessionTracker = new SessionTracker();

    // Suppress change events triggered by VS Code's own save process (e.g.
    // trimTrailingWhitespace, insertFinalNewline) which fire
    // onDidChangeTextDocument while the document is still dirty.
    let isSaving = false;
    const willSaveSubscription = vscode.workspace.onWillSaveTextDocument(e => {
      if (e.document.uri.toString() === document.uri.toString()) {
        isSaving = true;
      }
    });
    const didSaveSubscription = vscode.workspace.onDidSaveTextDocument(savedDoc => {
      if (savedDoc.uri.toString() === document.uri.toString()) {
        // Delay clearing isSaving to the next event-loop tick so that any
        // onDidChangeTextDocument events dispatched asynchronously after the
        // save completes (e.g. file-watcher detecting the disk write, or
        // deferred save-participant changes) are still suppressed.
        setTimeout(() => { isSaving = false; }, 0);
        // Tell the webview to rebaseline its pristine-detection state to the
        // newly saved content. Without this, an undo after save would be
        // treated as "pristine" relative to the pre-load content and our
        // dirty-clearing save() would overwrite the real saved state on disk.
        // v1.6.0 — Send the resolved form so it matches the editor's serialized
        // output (image URIs are in webview-resolved form inside the editor).
        void webviewPanel.webview.postMessage({
          type: 'saved',
          content: this.resolveImageUris(savedDoc.getText(), savedDoc.uri, webviewPanel.webview)
        });
        // 2.3.0 — Refresh the sidebar footer's "Modified X ago" so it reflects
        // the on-disk mtime that just changed.
        void this.sendDocMetaToWebview(webviewPanel.webview, document);
        // v1.6.0 — orphan-image cleanup: delete images that fell out of the
        // doc since last save (or were pasted this session and never linked),
        // gated to the configured imagePaste folder + a workspace-wide
        // reference check so we never delete an image still in use.
        void this.cleanupOrphanedImages(savedDoc).catch(err => {
          console.warn('MikeDown: orphan-image cleanup failed —', (err as Error).message);
        });
        // M3 — Support appeal: maybe show the "A note from Mike" card (auto
        // reason) after a save that followed a meaningful editing session.
        // Eligibility, backoff, and the 1.5s delay all live in
        // supportPrompt.onSaveAfterSession; this call is a no-op most of the
        // time. The save is always the end of a session regardless.
        this.supportPrompt.onSaveAfterSession(webviewPanel, savedDoc, supportSessionTracker);
        supportSessionTracker.reset();
      }
    });

    // Listen for document changes — either from this WYSIWYG editor or an external source.
    //
    // Real-time sync guarantee:
    //   - WYSIWYG → text editor: when the webview sends 'edit', we apply a WorkspaceEdit.
    //     VS Code then updates the TextDocument and any standard text editor showing the same
    //     file sees the change automatically — no extra subscription needed.
    //   - Text editor → WYSIWYG: onDidChangeTextDocument fires; handleExternalChange sends
    //     an 'update' message to the webview so it reflects the latest content.
    const changeSubscription = vscode.workspace.onDidChangeTextDocument(event => {
      if (event.document.uri.toString() !== document.uri.toString()) {
        return; // Not our document
      }
      if (webviewEditsInFlight > 0) {
        return; // Change was triggered by our own WorkspaceEdit — ignore to prevent reload loop
      }
      if (isSaving) {
        return; // Change was triggered by VS Code's save (e.g. trim whitespace) — not external
      }

      void this.handleExternalChange(document, webviewPanel, event);
    });

    // Clean up the listener when the panel is closed
    webviewPanel.onDidDispose(() => {
      changeSubscription.dispose();
      willSaveSubscription.dispose();
      didSaveSubscription.dispose();
      imageWatcherDeleteSub.dispose();
      imageWatcherCreateSub.dispose();
      imageWatcher.dispose();
      // Abort this panel's AI request, if one is streaming.
      MarkdownEditorProvider.aiService?.disposePanel(webviewPanel);
      // M3 — Clear active panel reference when this panel is closed.
      MarkdownEditorProvider.openPanels.delete(webviewPanel);
      MarkdownEditorProvider.lastDocTextByPanel.delete(webviewPanel);
      if (MarkdownEditorProvider.activePanel === webviewPanel) {
        MarkdownEditorProvider.activePanel = undefined;
        MarkdownEditorProvider.activeDocument = undefined;
        MarkdownEditorProvider.statusBar?.hide();
        MarkdownEditorProvider.aiStatusBar?.setEditorActive(false);
      }
      // Drop per-doc orphan-cleanup state once no panel still has the doc open.
      let stillOpen = false;
      for (const otherDoc of MarkdownEditorProvider.openPanels.values()) {
        if (otherDoc.uri.fsPath === document.uri.fsPath) { stillOpen = true; break; }
      }
      if (!stillOpen) {
        this.imagePathsBaseline.delete(document.uri.fsPath);
        this.sessionPastedAbsPaths.delete(document.uri.fsPath);
      }
      // Clean up diff tracking; if only one panel remains, restore editability
      const panels = MarkdownEditorProvider.panelsByPath.get(fsPath);
      if (panels) {
        panels.delete(entry);
        if (panels.size === 1) {
          for (const e of panels) {
            void e.webview.postMessage({ type: 'setReadOnly', readOnly: false });
          }
        }
        if (panels.size === 0) {
          MarkdownEditorProvider.panelsByPath.delete(fsPath);
        }
      }
    });

    // Handle messages from the webview
    webviewPanel.webview.onDidReceiveMessage(async (message: WebviewMessage) => {
      // AI protocol (aiComplete, aiCancel, aiListEngines...): src/ai/webviewBridge.ts.
      if (isAiWebviewMessage(message)) {
        const service = MarkdownEditorProvider.aiService;
        if (service) {
          void handleAiMessage(service, webviewPanel, message, msg => void webviewPanel.webview.postMessage(msg), {
            onServed: result => MarkdownEditorProvider.aiStatusBar?.showServed(result, getSettings().ai),
            ...(MarkdownEditorProvider.docsHost ? { docs: { host: MarkdownEditorProvider.docsHost, isEnabled: () => getSettings().ai.enabled } } : {}),
          });
        }
        return;
      }
      switch (message.type) {
        case 'edit': {
          // M3 — Support appeal engagement signals: count this edit toward
          // the current session (used by onSaveAfterSession) and toward the
          // persisted active-day streak (used by the eligibility thresholds).
          const editNow = Date.now();
          supportSessionTracker.recordEdit(editNow);
          this.supportPrompt.recordEdit(editNow);
          // M2d — Apply cleanup normalization before writing to disk.
          // Guard stays up for the entire async operation so all change
          // events fired by this WorkspaceEdit are suppressed.
          webviewEditsInFlight++;
          // v1.6.0 — Reverse the resolve step we applied on `update` so any
          // image whose src was rewritten to a webview URI for display goes
          // back to its on-disk relative path before saving.
          const incoming = this.unresolveImageUris(
            message.content ?? '',
            document.uri,
            webviewPanel.webview
          );
          // When pristine, skip applyCleanup so the TextDocument matches disk
          // exactly; when not pristine, normalize as usual.
          const cleaned = message.pristine ? incoming : this.applyCleanup(incoming);
          if (cleaned !== document.getText()) {
            await this.applyEdit(document, cleaned);
          }
          // VS Code's dirty flag is version-based, not content-based, so a
          // WorkspaceEdit that happens to make content match disk does NOT
          // clear dirty. Only save() or revert() can. When the webview
          // signals pristine (user has undone all changes), save() the doc
          // — it's a no-op write (content already matches disk) that bumps
          // the saved-version marker and clears the dot.
          if (message.pristine && document.isDirty) {
            await document.save();
          }
          // Defer decrement to the next tick — onDidChangeTextDocument events
          // from the WorkspaceEdit may be dispatched asynchronously after the
          // applyEdit promise resolves; the guard must stay up until they land.
          setTimeout(() => { webviewEditsInFlight--; }, 0);
          break;
        }
        case 'ready': {
          // Webview signals it is ready — send current content + settings
          this.updateWebview(document, webviewPanel.webview);
          this.sendThemeToWebview(webviewPanel.webview);
          this.sendSettingsToWebview(webviewPanel.webview, document);
          this.sendOutlineStateToWebview(webviewPanel.webview, document);
          MarkdownEditorProvider.sendBacklinksToWebview(webviewPanel.webview, document);
          MarkdownEditorProvider.sendTagsToWebview(webviewPanel.webview, document);
          void this.sendDocMetaToWebview(webviewPanel.webview, document);
          {
            // A chat citation opened this file: its heading, now the content is on its way.
            const slug = MarkdownEditorProvider.pendingSectionReveal.get(document.uri.fsPath);
            if (slug !== undefined) {
              MarkdownEditorProvider.pendingSectionReveal.delete(document.uri.fsPath);
              void webviewPanel.webview.postMessage({ type: 'revealSection', slug });
            }
          }
          // Send initial git diff status so the toolbar diff button can be enabled/disabled
          if (document.uri.scheme === 'file') {
            this.sendDiffStatus(document, webviewPanel.webview);
          }
          break;
        }
        case 'stats': {
          // Two pieces, sent together or independently:
          //   document: plain text → status bar shows word/char/read-time
          //   selection: { words, chars } | null → shown when non-empty
          const msg = message as {
            document?: string;
            selection?: { words: number; chars: number } | null;
          };
          if (typeof msg.document === 'string') {
            MarkdownEditorProvider.lastDocTextByPanel.set(webviewPanel, msg.document);
          }
          if (MarkdownEditorProvider.activePanel !== webviewPanel || !MarkdownEditorProvider.statusBar) {break;}
          const sb = MarkdownEditorProvider.statusBar;
          if (typeof msg.document === 'string') {
            sb.showDocument(msg.document);
          }
          if (msg.selection === null || (msg.selection && msg.selection.words === 0 && msg.selection.chars === 0)) {
            sb.hideSelection();
          } else if (msg.selection) {
            sb.showSelection(msg.selection.words, msg.selection.chars);
          }
          break;
        }
        case 'toggleSource':
          // M4 — The webview toolbar button posts this message; forward it back
          // as a 'toggleSource' message so the webview handles the toggle.
          void webviewPanel.webview.postMessage({ type: 'toggleSource' });
          break;
        case 'requestDiff': {
          // Get HEAD version of this file from git and send it to the webview
          const filePath = document.uri.fsPath;
          const cwd = vscode.workspace.getWorkspaceFolder(document.uri)?.uri.fsPath
            ?? path.dirname(filePath);
          const relativePath = path.relative(cwd, filePath);
          try {
            const headContent = cp.execSync(
              `git show HEAD:"${relativePath}"`,
              { cwd, encoding: 'utf-8', timeout: 5000 }
            );
            void webviewPanel.webview.postMessage({
              type: 'diffData',
              headContent,
              hasChanges: headContent !== document.getText(),
            });
          } catch {
            // File is untracked or no git repo
            void webviewPanel.webview.postMessage({
              type: 'diffData',
              headContent: null,
              hasChanges: false,
            });
          }
          break;
        }
        case 'showDiff':
          // Webview requests to open the text-based git diff
          await vscode.commands.executeCommand('mikedown.showDiff');
          break;
        case 'toggleTheme': {
          const toggleSettings = getSettings();
          if (toggleSettings.themeToggleScope === 'vscode') {
            await vscode.commands.executeCommand('workbench.action.toggleLightDarkThemes');
          } else {
            // Editor-only: flip the persisted editorTheme setting and broadcast
            const config = vscode.workspace.getConfiguration('mikedown');
            const current = toggleSettings.editorTheme;
            // Determine effective current appearance to know what to flip to
            let newTheme: 'light' | 'dark';
            if (current === 'auto') {
              // Detect VS Code's current theme kind
              const isDark = vscode.window.activeColorTheme.kind === vscode.ColorThemeKind.Dark
                || vscode.window.activeColorTheme.kind === vscode.ColorThemeKind.HighContrast;
              newTheme = isDark ? 'light' : 'dark';
            } else {
              newTheme = current === 'dark' ? 'light' : 'dark';
            }
            await config.update('editorTheme', newTheme, vscode.ConfigurationTarget.Global);
            // Broadcast is handled by the onDidChangeConfiguration listener
          }
          break;
        }
        case 'exportHtml': {
          const suggestedName = document.fileName;
          await writeRenderedHtml(message.html ?? '', suggestedName);
          break;
        }
        case 'viewInBrowser': {
          await openRenderedInBrowser(message.html ?? '', document.uri.fsPath);
          break;
        }
        case 'printDocument': {
          await openRenderedInBrowser(message.html ?? '', document.uri.fsPath, {
            autoPrint: true,
          });
          break;
        }
        case 'printReady':
          // Print is handled by the webview's window.print() call — no host action needed.
          break;
        case 'copyRichText':
          // Copy-as-rich-text is handled entirely in the webview via Clipboard API.
          break;
        case 'openLink': {
          // M6a — Navigate to a link from the WYSIWYG editor.
          const href = message.href as string;
          const settings = getSettings();

          if (!href) {break;}

          // Internal anchor link (#section-name)
          if (href.startsWith('#')) {
            // Post back to webview to scroll to anchor
            void webviewPanel.webview.postMessage({ type: 'scrollToAnchor', anchor: href.slice(1) });
            break;
          }

          // External URL
          if (href.startsWith('http://') || href.startsWith('https://')) {
            void vscode.env.openExternal(vscode.Uri.parse(href));
            break;
          }

          // Other URL schemes that should be handed to the OS (mail client,
          // dialer, etc.) rather than resolved as a relative file path.
          if (/^(mailto|tel|sms|ftp|ftps|news|nntp|magnet|irc|xmpp|skype|callto|geo|bitcoin):/i.test(href)) {
            void vscode.env.openExternal(vscode.Uri.parse(href));
            break;
          }

          // A chat citation: a `file:` URL under a configured documentation base.
          // Any other `file:` link falls through, as it always has.
          if (/^file:/i.test(href)) {
            let baseFile: vscode.Uri | null = null;
            try { baseFile = vscode.Uri.parse(href); } catch { /* a bad URL opens nothing here */ }
            if (baseFile && isDocsBaseFile(baseFile.fsPath, settings.ai.docBases)) {
              await MarkdownEditorProvider.openDocsBaseFile(
                baseFile,
                message.revealSection,
                (message.behavior ?? settings.linkClickBehavior) === 'navigateCurrentTab' ? vscode.ViewColumn.Active : vscode.ViewColumn.Beside,
              );
              break;
            }
          }

          // Relative file link (may include anchor: ./other.md#section).
          // The href comes through verbatim from the markdown source, so percent-
          // encoded paths (e.g. `_SQL%20Files/...%28DEV%20DRAFT%29.sql`) must be
          // decoded before being handed to the filesystem, which has the literal
          // characters on disk.
          const [filePart, anchor] = href.split('#');
          const resolvedUri = vscode.Uri.joinPath(
            vscode.Uri.file(path.dirname(document.uri.fsPath)),
            decodePathPart(filePart)
          );

          // If the webview sent an explicit behavior override (e.g. from the
          // context menu), use that; otherwise fall back to the user setting.
          const effectiveBehavior = message.behavior ?? settings.linkClickBehavior;
          const viewColumn = effectiveBehavior === 'navigateCurrentTab'
            ? vscode.ViewColumn.Active
            : vscode.ViewColumn.Beside;

          await vscode.commands.executeCommand('vscode.open', resolvedUri, { viewColumn });

          // If anchor included, post a scrollToAnchor after a brief delay
          if (anchor) {
            setTimeout(() => {
              void webviewPanel.webview.postMessage({ type: 'scrollToAnchor', anchor });
            }, 300);
          }

          // Backlink reveal — scroll the opened doc's rendered body to the
          // `<a>` that links back here. Retries until the target webview has
          // registered itself (it resolves asynchronously after vscode.open).
          if (message.revealHref) {
            const targetPath = resolvedUri.fsPath;
            const revealHref = message.revealHref;
            const occurrence = message.revealOccurrence ?? 0;
            let attempts = 0;
            const tryReveal = (): void => {
              const panels = MarkdownEditorProvider.panelsByPath.get(targetPath);
              if (panels && panels.size > 0) {
                for (const p of panels) {
                  void p.webview.postMessage({ type: 'revealLinkHref', href: revealHref, occurrence });
                }
              } else if (attempts++ < 8) {
                setTimeout(tryReveal, 150);
              }
            };
            setTimeout(tryReveal, 200);
          }
          break;
        }
        case 'openTag': {
          // Tag click (inline #tag or a Properties tag pill) — show every
          // document carrying this tag (or a nested child) in a QuickPick;
          // the chosen doc opens to the side so the user keeps their place.
          const tag = (message.tag ?? '').trim();
          if (!tag) break;
          const provider = MarkdownEditorProvider.tagProvider;
          const paths = provider ? provider.getDocsForTag(tag) : [];
          if (paths.length === 0) {
            void vscode.window.showInformationMessage(vscode.l10n.t('No documents tagged #{0}.', tag));
            break;
          }
          const picks = paths.map(fsPath => {
            const wf = vscode.workspace.getWorkspaceFolder(vscode.Uri.file(fsPath));
            const rel = wf
              ? path.relative(wf.uri.fsPath, fsPath).split(path.sep).join('/')
              : fsPath;
            return { label: path.basename(fsPath), description: rel, fsPath };
          });
          const chosen = await vscode.window.showQuickPick(picks, {
            title: vscode.l10n.t('Documents tagged #{0}', tag),
            placeHolder: picks.length === 1 ? vscode.l10n.t('1 document') : vscode.l10n.t('{0} documents', picks.length),
            matchOnDescription: true,
          });
          if (chosen) {
            await vscode.commands.executeCommand('vscode.open', vscode.Uri.file(chosen.fsPath), {
              viewColumn: vscode.ViewColumn.Beside,
            });
          }
          break;
        }
        case 'checkLinks': {
          const links: Array<{ href: string; type: 'anchor' | 'file' | 'fileAnchor' }> = message.links || [];
          const currentFile = document.uri;
          const currentDir = path.dirname(currentFile.fsPath);
          const currentText = document.getText();

          // Get anchor IDs from current document
          const headingRegex = /^#{1,6}\s+(.+)$/gm;
          const anchorIds = new Set<string>();
          let m: RegExpExecArray | null;
          while ((m = headingRegex.exec(currentText)) !== null) {
            anchorIds.add(githubAnchorId(m[1]));
          }
          for (const id of collectHtmlAnchorIds(currentText)) {anchorIds.add(id);}

          const brokenLinks: string[] = [];

          for (const link of links) {
            if (link.type === 'anchor') {
              const anchor = link.href.slice(1); // remove '#'
              if (!anchorIds.has(anchor)) {brokenLinks.push(link.href);}
            } else if (link.type === 'file' || link.type === 'fileAnchor') {
              const [filePart, anchorPart] = link.href.split('#');
              const absPath = path.resolve(currentDir, decodePathPart(filePart));
              try {
                await vscode.workspace.fs.stat(vscode.Uri.file(absPath));
                if (anchorPart && link.type === 'fileAnchor') {
                  // Check heading or HTML anchor exists in target file
                  const content = Buffer.from(await vscode.workspace.fs.readFile(vscode.Uri.file(absPath))).toString('utf8');
                  const anchors = new Set<string>();
                  const re = /^#{1,6}\s+(.+)$/gm;
                  let r: RegExpExecArray | null;
                  while ((r = re.exec(content)) !== null) {anchors.add(githubAnchorId(r[1]));}
                  for (const id of collectHtmlAnchorIds(content)) {anchors.add(id);}
                  if (!anchors.has(anchorPart)) {brokenLinks.push(link.href);}
                }
              } catch {
                brokenLinks.push(link.href);
              }
            }
          }

          void webviewPanel.webview.postMessage({ type: 'brokenLinks', hrefs: brokenLinks });
          break;
        }
        case 'getTags': {
          MarkdownEditorProvider.sendTagsToWebview(webviewPanel.webview, document);
          break;
        }
        case 'getLinkSuggestions': {
          // M6b — Scan workspace for .md/.markdown files and current document headings.
          const currentFile = document.uri;

          // Find all .md/.markdown files in workspace
          const mdFiles = await vscode.workspace.findFiles('**/*.{md,markdown}', '**/node_modules/**', 200);
          const suggestions: Array<{ label: string; href: string; type: 'file' | 'anchor'; level?: number }> = [];

          // Add file suggestions with relative paths
          for (const fileUri of mdFiles) {
            const fromDir = path.dirname(currentFile.fsPath);
            const rel = path.relative(fromDir, fileUri.fsPath).replace(/\\/g, '/');
            const href = rel.startsWith('.') ? rel : './' + rel;
            suggestions.push({ label: path.basename(fileUri.fsPath), href, type: 'file' });
          }

          // Add heading anchors for the current document with hierarchy level
          const text = document.getText();
          const headingRegex = /^(#{1,6})\s+(.+)$/gm;
          let m: RegExpExecArray | null;
          while ((m = headingRegex.exec(text)) !== null) {
            const level = m[1].length;
            const anchor = '#' + githubAnchorId(m[2]);
            suggestions.push({ label: m[2], href: anchor, type: 'anchor', level });
          }
          for (const id of collectHtmlAnchorIds(text)) {
            suggestions.push({ label: id, href: '#' + id, type: 'anchor' });
          }

          void webviewPanel.webview.postMessage({ type: 'linkSuggestions', suggestions });
          break;
        }
        case 'getFileHeadings': {
          // M6b — Read headings from a specific markdown file (resolved relative to current doc).
          const targetPath = message.filePath as string;
          const currentDir = path.dirname(document.uri.fsPath);
          const absPath = path.resolve(currentDir, targetPath);
          try {
            const content = Buffer.from(
              await vscode.workspace.fs.readFile(vscode.Uri.file(absPath))
            ).toString('utf8');
            const headingRegex = /^(#{1,6})\s+(.+)$/gm;
            const anchors: Array<{ label: string; href: string; type: 'anchor'; level?: number }> = [];
            let m: RegExpExecArray | null;
            while ((m = headingRegex.exec(content)) !== null) {
              anchors.push({ label: m[2], href: '#' + githubAnchorId(m[2]), type: 'anchor', level: m[1].length });
            }
            for (const id of collectHtmlAnchorIds(content)) {
              anchors.push({ label: id, href: '#' + id, type: 'anchor' });
            }
            void webviewPanel.webview.postMessage({ type: 'fileHeadings', filePath: targetPath, anchors });
          } catch { /* file not found — silently ignore */ }
          break;
        }
        case 'resolveWikilinks': {
          // Obsidian-style `[[Note]]` resolution. Unlike standard links these are
          // NAME-BASED: match `Note` against the basename of any markdown file in
          // the workspace (case-insensitive, extension stripped), not a fixed
          // relative path. The webview sends a batch of bare target names; we
          // reply with a relative href (from the current doc's dir) or null.
          const targets: string[] = Array.isArray((message as any).targets) ? (message as any).targets : [];
          const results: Array<{ target: string; href: string | null; count: number }> = [];
          if (targets.length > 0) {
            const mdFiles = await vscode.workspace.findFiles('**/*.{md,markdown}', '**/node_modules/**', 500);
            const fromDir = path.dirname(document.uri.fsPath);
            for (const rawTarget of targets) {
              const target = (rawTarget || '').trim();
              if (!target) { results.push({ target: rawTarget, href: null, count: 0 }); continue; }
              const want = target.toLowerCase();
              // Collect EVERY basename match, then rank by proximity so the
              // closest `Note.md` wins when several exist.
              const matches = mdFiles
                .map(uri => uri.fsPath)
                .filter(fsPath => path.basename(fsPath).replace(/\.(md|markdown)$/i, '').toLowerCase() === want);
              const best = pickBestWikilinkTarget(matches, fromDir);
              if (!best) { results.push({ target: rawTarget, href: null, count: 0 }); continue; }
              let rel = path.relative(fromDir, best).replace(/\\/g, '/');
              if (!rel.startsWith('.')) {rel = './' + rel;}
              results.push({ target: rawTarget, href: rel, count: matches.length });
            }
          }
          void webviewPanel.webview.postMessage({ type: 'wikilinksResolved', results });
          break;
        }
        case 'createWikilink': {
          // Phase 6 — Obsidian-style create-on-click. Gated behind the opt-in
          // `mikedown.wikilink.createOnClick` setting; when off we do nothing.
          if (!getSettings().wikilink.createOnClick) {break;}
          const rawTarget = ((message as any).target as string || '').trim();
          if (!rawTarget) {break;}
          // Refuse path traversal; a wikilink target is a name (optionally with
          // forward-slash subpath), never an escape out of the workspace.
          if (rawTarget.split(/[\\/]/).some(seg => seg === '..')) {
            void vscode.window.showWarningMessage(vscode.l10n.t('MikeDown: cannot create "{0}" — invalid path.', rawTarget));
            break;
          }
          const fileName = /\.(md|markdown)$/i.test(rawTarget) ? rawTarget : rawTarget + '.md';
          const dir = path.dirname(document.uri.fsPath);
          const newUri = vscode.Uri.file(path.join(dir, fileName));
          const heading = path.basename(rawTarget).replace(/\.(md|markdown)$/i, '');
          try {
            // Create only if absent; if it somehow already exists, just open it.
            let created = false;
            try {
              await vscode.workspace.fs.stat(newUri);
            } catch {
              await vscode.workspace.fs.writeFile(newUri, Buffer.from(`# ${heading}\n`, 'utf8'));
              created = true;
            }
            const behavior = getSettings().linkClickBehavior;
            const viewColumn = behavior === 'navigateCurrentTab' ? vscode.ViewColumn.Active : vscode.ViewColumn.Beside;
            await vscode.commands.executeCommand('vscode.open', newUri, { viewColumn });
            // Tell the source webview the target now resolves so the wikilink
            // flips from unresolved → resolved without a reload.
            let rel = path.relative(dir, newUri.fsPath).replace(/\\/g, '/');
            if (!rel.startsWith('.')) {rel = './' + rel;}
            void webviewPanel.webview.postMessage({ type: 'wikilinksResolved', results: [{ target: rawTarget, href: rel }] });
            if (created) {void vscode.window.showInformationMessage(vscode.l10n.t('MikeDown: created {0}', fileName));}
          } catch {
            void vscode.window.showErrorMessage(vscode.l10n.t('MikeDown: could not create "{0}".', fileName));
          }
          break;
        }
        case 'headingRenamed': {
          // 2.7.0 — A heading's anchor slug changed. The webview already fixed
          // in-doc TOC links; here we find + (per preference) fix cross-file
          // backlinks in OTHER markdown files that target this file's #oldSlug.
          const oldSlug = message.oldSlug;
          const newSlug = message.newSlug;
          if (!oldSlug || !newSlug) {break;}
          await this.fixCrossFileHeadingLinks(document, oldSlug, newSlug);
          break;
        }
        case 'headingRenameAmbiguous': {
          // The renamed heading's base slug is duplicated — anchors are
          // ambiguous, so we refuse to rewrite and warn instead (v1 scope).
          const baseName = message.baseName || vscode.l10n.t('this heading');
          void vscode.window.showWarningMessage(
            vscode.l10n.t('"#{0}" appears multiple times in this document — links may need manual review after renaming.', baseName)
          );
          break;
        }
        case 'saveSettings': {
          this.handleSaveSettings(webviewPanel, message);
          break;
        }
        case 'sidebarRequestState': {
          this.sendOutlineStateToWebview(webviewPanel.webview, document);
          break;
        }
        case 'sidebarSetPref': {
          // Pin click — persist as the global default. Other open panels are
          // NOT auto-updated; user can push via the Apply button in Settings.
          const next = (message as any).pref;
          if (next === 'always' || next === 'never') {
            await vscode.workspace.getConfiguration('mikedown').update('sidebar.visibility', next, vscode.ConfigurationTarget.Global);
          }
          break;
        }
        case 'sidebarApplyDefaults': {
          // User clicked "Apply to open documents" — reset every open panel's
          // sidebar to the current saved defaults.
          for (const [p, doc] of MarkdownEditorProvider.openPanels) {
            this.sendOutlineStateToWebview(p.webview, doc);
          }
          break;
        }
        case 'sidebarSectionCollapsed': {
          const section = String((message as any).section ?? '');
          const collapsed = (message as any).collapsed === true;
          if (section) {
            const key = 'mikedown.sidebar.collapsedSections';
            const raw = this.context.globalState.get<Record<string, unknown>>(key, {});
            const docKey = document.uri.toString();
            const prefs = readSectionPrefs(raw[docKey]);
            prefs[section] = collapsed;
            raw[docKey] = prefs;
            await this.context.globalState.update(key, raw);
          }
          break;
        }
        case 'savePastedImage': {
          await this.handleSavePastedImage(document, webviewPanel.webview, message);
          break;
        }
        case 'pickImage': {
          await this.handlePickImage(document, webviewPanel.webview, message);
          break;
        }
        case 'saveTextFile': {
          await this.handleSaveTextFile(document, webviewPanel.webview, message);
          break;
        }
        case 'resizeImage': {
          await this.handleResizeImage(document, webviewPanel.webview, message);
          break;
        }
        case 'openKeybindings': {
          // Settings modal Hotkeys tab — open VS Code's own Keyboard Shortcuts
          // UI, filtered to mikedown.* commands. We can't rewrite the user's
          // keybindings.json ourselves (no API for it), so this is the closest
          // MikeDown gets to a "remap" affordance.
          await vscode.commands.executeCommand('workbench.action.openGlobalKeybindings', 'mikedown');
          break;
        }
        case 'supportAction': {
          // "A note from Mike" card button click — review / share / feedback /
          // later / never / close — or 'open' from a persistent entry point
          // (sidebar footer link, Settings About button; M6), which replies
          // with a manual showSupportCard. All persistence, URL opening, and
          // the clipboard write live in supportPrompt.handleAction (M3).
          if (message.action) {
            this.supportPrompt.handleAction(webviewPanel, message.action);
          }
          break;
        }
        case 'supportCardShown':
          // Webview ack that the card actually rendered — the only place
          // lastPrompt is written (M5 implements the render + ack).
          this.supportPrompt.onCardShown(webviewPanel);
          break;
        case 'busy':
          // Webview declined to render showSupportCard (another card or the
          // Settings modal was already open). Not a show — lastPrompt is left
          // untouched so the same save doesn't get "used up".
          this.supportPrompt.onBusy(webviewPanel);
          break;
        default:
          console.warn(`MikeDown: unknown message type "${(message as { type: string }).type}"`);
      }
    });
  }

  /**
   * Send the current document text to the webview.
   *
   * M2d — IMPORTANT: send raw content without modification to prevent false
   * dirty flag on open. Do NOT apply any transformations (cleanup, normalization,
   * etc.) to the content before sending it to the webview. The webview uses the
   * raw text as the originalContent baseline for dirty-state detection.
   *
   * M7 — Image URIs are resolved to webview-accessible vscode-webview: URIs
   * before sending so that relative paths like ./image.png are rendered inline.
   */
  private updateWebview(document: vscode.TextDocument, webview: vscode.Webview): void {
    const resolvedContent = this.resolveImageUris(document.getText(), document.uri, webview);
    void webview.postMessage({
      type: 'update',
      content: resolvedContent
    });
  }

  /**
   * M7 — Resolve relative image paths in markdown to webview-accessible URIs.
   *
   * Scans all `![alt](src)` patterns in the markdown and converts any relative
   * or absolute local paths to `vscode-webview:` URIs using `webview.asWebviewUri`.
   * External URLs (http/https), data URIs, and already-resolved vscode-webview
   * URIs are left untouched.
   */
  private resolveImageUris(markdown: string, documentUri: vscode.Uri, webview: vscode.Webview): string {
    return markdown.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (match, alt, src) => {
      if (isExternalOrDataUri(src) || isWebviewResolvedUri(src)) {
        return match;
      }
      try {
        const docDir = vscode.Uri.joinPath(documentUri, '..');
        const imgUri = vscode.Uri.joinPath(docDir, src);
        const webviewUri = webview.asWebviewUri(imgUri);
        return `![${alt}](${webviewUri.toString()})`;
      } catch {
        return match;
      }
    });
  }

  /**
   * Reverse of `resolveImageUris`: converts webview-resolved image URIs back to
   * a path that's safe to write to disk (relative to the document directory,
   * or an absolute path if the file lives outside both the document tree and
   * any workspace folder). Applied to every `edit` payload before we hit
   * `applyCleanup` so a round-trip through the editor preserves the original
   * markdown source — without this, vscode-webview/vscode-cdn URIs leak into
   * saved files and break the next time the document is opened (the URIs are
   * session-scoped).
   */
  private unresolveImageUris(markdown: string, documentUri: vscode.Uri, webview: vscode.Webview): string {
    const { prefixes, docDirFs } = this.buildImagePathMappings(documentUri, webview);

    return markdown.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (match, alt, src) => {
      // Skip true external/data URIs, but NOT webview-resolved URIs — those
      // start with https:// (modern VS Code emits https://*.vscode-cdn.net/...
      // from asWebviewUri) and are exactly what we're trying to reverse here.
      if (isExternalOrDataUri(src) && !isWebviewResolvedUri(src)) {return match;}
      // Strip cache-bust queries / fragments (added by the resize popover so
      // the browser re-fetches an overwritten file). They're meaningless on a
      // local-disk path and would otherwise leak into the saved markdown.
      const queryStart = src.search(/[?#]/);
      const cleanSrc = queryStart >= 0 ? src.slice(0, queryStart) : src;
      for (const { prefix, fsPath } of prefixes) {
        if (cleanSrc.startsWith(prefix + '/')) {
          const tail = decodePathPart(cleanSrc.slice(prefix.length + 1));
          const absPath = path.join(fsPath, tail);
          const rel = path.relative(docDirFs, absPath).split(path.sep).join('/');
          return `![${alt}](${rel})`;
        }
        if (cleanSrc === prefix) {
          return match;
        }
      }
      return match;
    });
  }

  /**
   * Build the prefix-to-fsPath mapping the webview needs to mirror
   * `unresolveImageUris`. Returned in posix form (forward-slash separators)
   * so the webview can do straight string operations regardless of host OS,
   * sorted longest-prefix-first so the more-specific docDir match wins.
   */
  private buildImagePathMappings(
    documentUri: vscode.Uri,
    webview: vscode.Webview
  ): { prefixes: Array<{ prefix: string; fsPath: string }>; docDirFs: string } {
    const docDir = vscode.Uri.joinPath(documentUri, '..');
    const toPosix = (p: string): string => p.split(path.sep).join('/');
    const docDirFs = toPosix(docDir.fsPath);
    const prefixes: Array<{ prefix: string; fsPath: string }> = [];

    const pushPrefix = (uri: vscode.Uri): void => {
      try {
        const resolved = webview.asWebviewUri(uri).toString();
        const trimmed = resolved.endsWith('/') ? resolved.slice(0, -1) : resolved;
        prefixes.push({ prefix: trimmed, fsPath: toPosix(uri.fsPath) });
      } catch { /* ignore */ }
    };

    pushPrefix(docDir);
    for (const wf of vscode.workspace.workspaceFolders ?? []) {
      pushPrefix(wf.uri);
    }
    prefixes.sort((a, b) => b.prefix.length - a.prefix.length);

    return { prefixes, docDirFs };
  }

  /**
   * Read mikedown font settings from VS Code configuration and push them to
   * the webview as a 'theme' message.  The webview applies the values as CSS
   * custom properties on the document root so they cascade to every element.
   */
  private sendThemeToWebview(webview: vscode.Webview): void {
    const config = vscode.workspace.getConfiguration('mikedown');
    const bodyFont = config.get<string>('fontFamily', '') || "Charter, 'Bitstream Charter', Cambria, Georgia, serif";
    const headingFont = config.get<string>('headingFontFamily', '') || "'Avenir Next', Avenir, 'Segoe UI', Calibri, sans-serif";
    void webview.postMessage({
      type: 'theme',
      fontFamily: bodyFont,
      headingFontFamily: headingFont,
      fontSize: config.get<number>('fontSize', 15),
    });
  }

  /**
   * Check whether the file has uncommitted git changes and notify the webview.
   */
  private sendDiffStatus(document: vscode.TextDocument, webview: vscode.Webview): void {
    const filePath = document.uri.fsPath;
    const cwd = vscode.workspace.getWorkspaceFolder(document.uri)?.uri.fsPath
      ?? path.dirname(filePath);
    const relativePath = path.relative(cwd, filePath);
    try {
      const headContent = cp.execSync(
        `git show HEAD:"${relativePath}"`,
        { cwd, encoding: 'utf-8', timeout: 5000 }
      );
      void webview.postMessage({
        type: 'diffStatus',
        hasChanges: headContent !== document.getText(),
      });
    } catch {
      void webview.postMessage({ type: 'diffStatus', hasChanges: false });
    }
  }

  /**
   * Push user-facing settings (e.g. linkClickBehavior) to the webview so it
   * can adapt its click/context-menu behavior without round-tripping to host.
   */
  private sendSettingsToWebview(webview: vscode.Webview, document: vscode.TextDocument): void {
    const settings = getSettings();
    // Image-path mappings let the webview show on-disk relative paths (e.g.
    // `images/foo.png`) instead of session-scoped webview URIs in surfaces
    // like the image-edit popover. Trade-off: the webview only mirrors what
    // the host computes, so any new prefix added here must also update its
    // local copy via the next 'settings' broadcast.
    const { prefixes, docDirFs } = this.buildImagePathMappings(document.uri, webview);
    const extensionVersion = vscode.extensions.getExtension('interapp.mikedown-editor')?.packageJSON?.version
      ?? this.context.extension?.packageJSON?.version
      ?? '';
    void webview.postMessage({
      type: 'settings',
      extensionVersion,
      defaultEditor: settings.defaultEditor,
      ctrlWheelZoom: settings.ctrlWheelZoom,
      linkClickBehavior: settings.linkClickBehavior,
      themeToggleScope: settings.themeToggleScope,
      editorTheme: settings.editorTheme,
      autoReloadUnmodifiedFiles: settings.autoReloadUnmodifiedFiles,
      renderMermaidDiagrams: settings.renderMermaidDiagrams,
      renderMath: settings.renderMath,
      tagsEnabled: settings.tags.enabled,
      markdownNormalization: settings.markdownNormalization,
      headingRenameUpdateLinks: settings.headingRename.updateLinks,
      headingNumbering: settings.headingNumbering,
      tocStyle: settings.tocStyle,
      tablePadColumns: settings.tables.padColumns,
      normalizationStyle: settings.normalizationStyle,
      imagePaste: settings.imagePaste,
      imageResize: settings.imageResize,
      wikilinkCreateOnClick: settings.wikilink.createOnClick,
      spellCheck: settings.spellCheck,
      slashCommandsEnabled: settings.slashCommands.enabled,
      slashCommandsDateFormat: settings.slashCommands.dateFormat,
      slashCommandsTimeZone: settings.slashCommands.timeZone,
      imagePastePathMappings: prefixes,
      docDirFs,
      // Support appeal entry points (M6): sidebar footer link toggle plus the
      // approved entry point labels, so the webview hardcodes none of them.
      supportShowSidebarLink: settings.support.showSidebarLink,
      supportEntryCopy: ENTRY_COPY,
      // Parsed mikedown.ai.* (engines, routing, features); API keys never travel here.
      ai: settings.ai,
      // mikedown.toolbarLayout; null means the default layout.
      toolbarLayout: settings.toolbarLayout,
    });
  }

  private sendOutlineStateToWebview(webview: vscode.Webview, document: vscode.TextDocument): void {
    const config = vscode.workspace.getConfiguration('mikedown');
    const rawPref = config.get<string>('sidebar.visibility', 'never');
    // Legacy 'remember' value falls back to 'never' — the per-doc memory was
    // removed when visibility went binary; nothing to recover.
    const pref: 'always' | 'never' = rawPref === 'always' ? 'always' : 'never';
    const width = config.get<number>('sidebar.width', 200);
    const position = config.get<'left' | 'right'>('sidebar.position', 'right');
    const collapsedMap = this.context.globalState.get<Record<string, unknown>>('mikedown.sidebar.collapsedSections', {});
    const docKey = document.uri.toString();
    // sectionPrefs is a per-section map (section → collapsed bool). A section
    // absent from the map means "user hasn't touched this section on this doc"
    // and the webview's auto-collapse-when-empty rule applies independently
    // per section.
    const sectionPrefs = readSectionPrefs(collapsedMap[docKey]);
    void webview.postMessage({
      type: 'sidebarState',
      pref,
      width,
      position,
      sectionPrefs,
    });
  }

  /** Send modified-time + initial backlink list. Called on open and on save. */
  private async sendDocMetaToWebview(
    webview: vscode.Webview,
    document: vscode.TextDocument
  ): Promise<void> {
    let mtimeMs: number | null = null;
    if (document.uri.scheme === 'file') {
      try {
        const stat = await vscode.workspace.fs.stat(document.uri);
        mtimeMs = stat.mtime;
      } catch { /* untracked or missing — leave null */ }
    }
    void webview.postMessage({ type: 'docMeta', mtimeMs });
  }

  /**
   * 2.7.0 — Heading Rename → Fix Links (cross-file half).
   *
   * Given the just-renamed heading's document and its old/new anchor slugs,
   * find every backlink in OTHER markdown files that targets `thisFile#oldSlug`
   * and (per `mikedown.headingRename.updateLinks`) rewrite them to `#newSlug`
   * via a single WorkspaceEdit (one undo step). In-doc links are handled in the
   * webview; this only touches cross-file references.
   */
  private async fixCrossFileHeadingLinks(
    document: vscode.TextDocument,
    oldSlug: string,
    newSlug: string,
  ): Promise<void> {
    const provider = MarkdownEditorProvider.backlinkProvider;
    if (!provider) {return;}

    // The index keys hrefs by resolved target path and stores the fragment
    // verbatim. Keep only entries whose fragment is exactly `oldSlug`.
    const fragmentOf = (href: string): string => {
      const i = href.indexOf('#');
      return i >= 0 ? href.slice(i + 1) : '';
    };
    const entries = provider
      .getBacklinksFor(document.uri)
      .filter(e => fragmentOf(e.linkHref) === oldSlug);
    if (entries.length === 0) {return;}

    const fileCount = new Set(entries.map(e => e.sourceFile.fsPath)).size;
    const pref = getSettings().headingRename.updateLinks;

    if (pref === 'ask') {
      const links = entries.length;
      let question: string;
      if (links === 1) {
        question = fileCount === 1
          ? vscode.l10n.t('This heading is referenced by {0} link across {1} file. Update them to the new anchor?', links, fileCount)
          : vscode.l10n.t('This heading is referenced by {0} link across {1} files. Update them to the new anchor?', links, fileCount);
      } else {
        question = fileCount === 1
          ? vscode.l10n.t('This heading is referenced by {0} links across {1} file. Update them to the new anchor?', links, fileCount)
          : vscode.l10n.t('This heading is referenced by {0} links across {1} files. Update them to the new anchor?', links, fileCount);
      }
      const updateLinks = vscode.l10n.t('Update Links');
      const choice = await vscode.window.showInformationMessage(
        question,
        { modal: true },
        updateLinks
      );
      if (choice !== updateLinks) {return;}
    }
    // pref === 'always' falls through and applies silently; 'never' never
    // reaches here (the webview suppresses the message entirely).

    const edit = new vscode.WorkspaceEdit();
    // Group entries by source file so each file is opened once.
    const byFile = new Map<string, BacklinkEntry[]>();
    for (const e of entries) {
      const list = byFile.get(e.sourceFile.fsPath) || [];
      list.push(e);
      byFile.set(e.sourceFile.fsPath, list);
    }

    let rewritten = 0;
    for (const [, fileEntries] of byFile) {
      const srcUri = fileEntries[0].sourceFile;
      let srcDoc: vscode.TextDocument;
      try {
        srcDoc = await vscode.workspace.openTextDocument(srcUri);
      } catch {
        continue; // file vanished since indexing — skip it
      }
      for (const e of fileEntries) {
        const oldHref = e.linkHref; // e.g. ./other.md#old-slug
        const newHref = oldHref.slice(0, oldHref.indexOf('#') + 1) + newSlug;
        const lineIdx = e.lineNumber - 1;
        if (lineIdx < 0 || lineIdx >= srcDoc.lineCount) {continue;}
        const lineText = srcDoc.lineAt(lineIdx).text;
        // Replace every occurrence of this exact href on the line (duplicates
        // all point at the same anchor, so they all move together).
        let from = lineText.indexOf(oldHref);
        while (from !== -1) {
          edit.replace(
            srcUri,
            new vscode.Range(lineIdx, from, lineIdx, from + oldHref.length),
            newHref
          );
          rewritten++;
          from = lineText.indexOf(oldHref, from + oldHref.length);
        }
      }
    }

    if (rewritten > 0) {
      await vscode.workspace.applyEdit(edit);
    }
  }

  /**
   * Apply a WorkspaceEdit to update the TextDocument with new content from the webview.
   */
  private async applyEdit(document: vscode.TextDocument, newContent: string): Promise<void> {
    const edit = new vscode.WorkspaceEdit();
    edit.replace(
      document.uri,
      new vscode.Range(0, 0, document.lineCount, 0),
      newContent
    );
    await vscode.workspace.applyEdit(edit);
  }

  /**
   * M2d — Apply markdown cleanup/normalization before writing to disk.
   *
   * Always applied:
   *   • Collapse 3+ consecutive blank lines to 2.
   *   • Trim trailing whitespace from each line (spaces/tabs that are not
   *     intentional two-space line breaks).
   *
   * Applied only when `mikedown.markdownNormalization` is set to 'normalize':
   *   • Bold marker:   ** → __ (if configured)
   *   • Italic marker: * → _  (if configured)
   *   • List marker:   - → * or + (if configured)
   */
  private applyCleanup(markdown: string): string {
    const config = vscode.workspace.getConfiguration('mikedown');
    const normalization = config.get<string>('markdownNormalization', 'preserve');

    // Always: normalize blank lines between blocks and trim trailing whitespace,
    // except two-space hard breaks (text, 2+ spaces, then a non-blank line),
    // which the editor writes back when the source used them.
    let result = markdown
      .replace(/\n{3,}/g, '\n\n')   // collapse 3+ blank lines to 2
      .replace(/(\S)( {2,})(?=\r?\n[ \t]*\S)|[ \t]+$/gm, (_m, text?: string) => (text ? `${text}  ` : ''));

    if (normalization === 'normalize') {
      const boldMarker = config.get<string>('normalizationStyle.boldMarker', '**');
      const italicMarker = config.get<string>('normalizationStyle.italicMarker', '*');
      const listMarker = config.get<string>('normalizationStyle.listMarker', '-');

      if (boldMarker === '__') {
        result = result.replace(/\*\*([^*]+)\*\*/g, '__$1__');
      }
      if (italicMarker === '_') {
        result = result.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '_$1_');
      }
      if (listMarker !== '-') {
        result = result.replace(/^- /gm, `${listMarker} `);
      }
    }

    return result;
  }

  /**
   * Handle a change to the underlying TextDocument that was NOT triggered by
   * this WYSIWYG editor (i.e. external edits from another editor tab, a git
   * operation, file-system write, etc.).
   *
   * - If the document has no unsaved changes (not dirty) and the
   *   autoReloadUnmodifiedFiles setting is enabled, silently reload the webview.
   * - If the document is dirty, prompt the user to reload or keep their changes.
   */
  private async handleExternalChange(
    document: vscode.TextDocument,
    webviewPanel: vscode.WebviewPanel,
    _event: vscode.TextDocumentChangeEvent
  ): Promise<void> {
    const settings = getSettings();

    if (!document.isDirty) {
      // No unsaved changes — auto-reload if the setting allows it
      if (settings.autoReloadUnmodifiedFiles) {
        // Send fresh content to webview silently
        void webviewPanel.webview.postMessage({
          type: 'update',
          content: this.resolveImageUris(document.getText(), document.uri, webviewPanel.webview)
        });

        // Show a brief status-bar notification
        vscode.window.setStatusBarMessage(`$(refresh) ${vscode.l10n.t('Document auto-reloaded')}`, 5000);
      }
      return;
    }

    // Document has unsaved changes — prompt the user
    const reload = vscode.l10n.t('Reload');
    const choice = await vscode.window.showInformationMessage(
      vscode.l10n.t('The file has been modified externally. Do you want to reload it? Your unsaved changes will be lost.'),
      { modal: false },
      reload,
      vscode.l10n.t('Keep')
    );

    if (choice === reload) {
      // VS Code has already updated the TextDocument from disk; send new content to webview
      void webviewPanel.webview.postMessage({
        type: 'update',
        content: this.resolveImageUris(document.getText(), document.uri, webviewPanel.webview)
      });
    }
    // 'Keep' or dismissed: do nothing — leave the webview with the user's unsaved content
  }

  /**
   * Shared by `handleSavePastedImage` and `handlePickImage`: if the document
   * isn't backed by a real file yet (Untitled, or a non-`file:` scheme),
   * prompt the user to Save As before an image can be written next to it.
   * Callers still reply with their own `error` payload after this returns.
   */
  private async promptSaveDocumentFirstForImage(): Promise<void> {
    const saveAs = vscode.l10n.t('Save As…');
    const pick = await vscode.window.showWarningMessage(
      vscode.l10n.t('MikeDown: save the document before pasting an image so the file can be written next to it.'),
      saveAs,
      vscode.l10n.t('Cancel')
    );
    if (pick === saveAs) {
      await vscode.commands.executeCommand('workbench.action.files.saveAs');
    }
  }

  /**
   * Shared by `handleSavePastedImage` and `handlePickImage`: resolve alt text
   * per `mikedown.imagePaste.altText`, prompting the user when the strategy
   * is `'prompt'`.
   */
  private async resolveAltTextForImage(
    settings: ImagePasteSettings,
    filenameNoExt: string
  ): Promise<string> {
    if (settings.altText === 'prompt') {
      const prompted = await vscode.window.showInputBox({
        prompt: vscode.l10n.t('Alt text for image (leave empty for none)'),
        value: '',
        placeHolder: vscode.l10n.t('Describe the image for screen readers'),
      });
      return resolveAltText('prompt', filenameNoExt, prompted ?? '');
    }
    return resolveAltText(settings.altText, filenameNoExt, undefined);
  }

  /**
   * Shared by `handleSavePastedImage` and `handlePickImage`: write `buffer`
   * (already-decoded image bytes) into the resolved image-paste target
   * folder, handling filename collisions and hash-dedupe exactly like the
   * paste path. Returns the final absolute path and whether an identical
   * existing file was reused instead of writing a new one, or an `error`
   * message when folder creation or the write itself fails.
   */
  private async writeImageIntoTargetFolder(
    buffer: Buffer,
    ext: string,
    settings: ImagePasteSettings,
    docPath: string,
    workspaceRoot: string | undefined
  ): Promise<{ absPath: string; reused: boolean } | { error: string }> {
    const docName = path.basename(docPath, path.extname(docPath));
    const targetFolder = resolveTargetFolder(settings, docPath, workspaceRoot);

    try {
      await fs.promises.mkdir(targetFolder, { recursive: true });
    } catch (err) {
      return { error: vscode.l10n.t('Failed to create folder {0}: {1}', targetFolder, (err as Error).message) };
    }

    const data = new Uint8Array(buffer);
    const resolution = resolveFilename(
      settings.filenamePattern,
      targetFolder,
      { docName, extension: ext, data, timestamp: new Date() },
      (p: string) => fs.existsSync(p),
      (p: string) => sha1HexFile(p)
    );

    if (!resolution.reused) {
      try {
        await fs.promises.writeFile(resolution.absPath, buffer);
      } catch (err) {
        return { error: vscode.l10n.t('Failed to write {0}: {1}', resolution.absPath, (err as Error).message) };
      }
    }

    return resolution;
  }

  /**
   * Handle a 'savePastedImage' request from the webview: write the image bytes
   * to disk per `mikedown.imagePaste.*` settings and reply with the resolved
   * insert path, the webview-display URI, and the alt text.
   */
  private async handleSavePastedImage(
    document: vscode.TextDocument,
    webview: vscode.Webview,
    message: WebviewMessage
  ): Promise<void> {
    const requestId = message.requestId ?? '';
    const reply = (payload: Record<string, unknown>): void => {
      void webview.postMessage({ type: 'pastedImageResult', requestId, ...payload });
    };

    const settings = getSettings().imagePaste;
    if (!settings.enabled) {
      reply({ error: 'imagePaste.enabled is false' });
      return;
    }

    if (document.uri.scheme !== 'file') {
      await this.promptSaveDocumentFirstForImage();
      reply({ error: 'document not saved' });
      return;
    }

    const mime = (message.mime ?? '').toLowerCase();
    const ext = extensionFromMime(mime);
    if (!ext) {
      reply({ error: `unsupported MIME type: ${mime}` });
      return;
    }

    let buffer: Buffer;
    try {
      buffer = Buffer.from(message.dataBase64 ?? '', 'base64');
    } catch (err) {
      reply({ error: 'invalid image data' });
      return;
    }

    if (buffer.length === 0) {
      reply({ error: 'empty image data' });
      return;
    }

    const sizeMB = buffer.length / (1024 * 1024);
    if (sizeMB > settings.maxSizeMB) {
      const msg = vscode.l10n.t('Pasted image is {0} MB, exceeds the {1} MB limit ({2}).', sizeMB.toFixed(1), settings.maxSizeMB, 'mikedown.imagePaste.maxSizeMB');
      void vscode.window.showErrorMessage(msg);
      reply({ error: msg });
      return;
    }

    const docPath = document.uri.fsPath;
    const workspaceFolder = vscode.workspace.getWorkspaceFolder(document.uri);
    const workspaceRoot = workspaceFolder?.uri.fsPath;

    const written = await this.writeImageIntoTargetFolder(buffer, ext, settings, docPath, workspaceRoot);
    if ('error' in written) {
      void vscode.window.showErrorMessage(written.error);
      reply({ error: written.error });
      return;
    }
    const resolution = written;

    // Track this paste so orphan-cleanup can remove it on save if the user
    // deletes the image before persisting (it wouldn't be in the open-time
    // baseline otherwise).
    const pastedSet = this.sessionPastedAbsPaths.get(docPath) ?? new Set<string>();
    pastedSet.add(resolution.absPath);
    this.sessionPastedAbsPaths.set(docPath, pastedSet);

    const insertPath = formatInsertPath(resolution.absPath, docPath, workspaceRoot, settings.pathStyle);
    const filenameNoExt = path.basename(resolution.absPath, path.extname(resolution.absPath));
    const alt = await this.resolveAltTextForImage(settings, filenameNoExt);

    const webviewUri = webview.asWebviewUri(vscode.Uri.file(resolution.absPath)).toString();

    reply({
      success: true,
      insertPath,
      webviewUri,
      alt,
      reused: resolution.reused,
    });
  }

  /**
   * Handle a 'saveTextFile' request from the webview (the AI Activity panel's
   * Save buttons): show a save dialog, defaulting to the document's folder with
   * the suggested name, and write the text as UTF-8. Always replies, so the
   * webview promise settles: `saved`, `cancelled` (dialog dismissed) or `error`.
   * The webview never chooses the path; the user does.
   */
  private async handleSaveTextFile(
    document: vscode.TextDocument,
    webview: vscode.Webview,
    message: WebviewMessage
  ): Promise<void> {
    const requestId = message.requestId ?? '';
    const reply = (payload: Record<string, unknown>): void => {
      void webview.postMessage({ type: 'saveTextFileResult', requestId, ...payload });
    };
    try {
      const rawName = typeof message.name === 'string' ? message.name : '';
      // A suggested file name only: drop any folder part and reserved characters.
      const base = path.basename(rawName.replace(/\\/g, '/'));
      const name = Array.from(base, (ch) => (ch.charCodeAt(0) < 0x20 || '<>:"|?*'.includes(ch) ? '_' : ch)).join('') || 'mikedown-ai-activity.txt';
      const text = typeof message.text === 'string' ? message.text : '';
      const folder = document.uri.scheme === 'file'
        ? vscode.Uri.file(path.dirname(document.uri.fsPath))
        : vscode.workspace.workspaceFolders?.[0]?.uri;
      const target = await vscode.window.showSaveDialog({
        defaultUri: folder ? vscode.Uri.joinPath(folder, name) : undefined,
        saveLabel: vscode.l10n.t('Save'),
      });
      if (!target) {
        reply({ cancelled: true });
        return;
      }
      await vscode.workspace.fs.writeFile(target, new TextEncoder().encode(text));
      reply({ saved: true });
    } catch (err) {
      reply({ error: err instanceof Error ? err.message : String(err) });
    }
  }

  /**
   * Handle a 'pickImage' request from the webview (the `/image` slash
   * command): show a native file picker and reply with the same shape
   * `savePastedImage` uses. Files already inside the doc folder or a
   * workspace folder are referenced in place; files picked from elsewhere
   * (e.g. the user's Desktop) are copied into the image-paste target folder,
   * via the same `resolveTargetFolder` + `resolveFilename` (hash-dedupe) path
   * `handleSavePastedImage` uses, so they render and stay portable.
   */
  private async handlePickImage(
    document: vscode.TextDocument,
    webview: vscode.Webview,
    message: WebviewMessage
  ): Promise<void> {
    const requestId = message.requestId ?? '';
    const reply = (payload: Record<string, unknown>): void => {
      void webview.postMessage({ type: 'pickedImageResult', requestId, ...payload });
    };

    if (document.uri.scheme !== 'file') {
      await this.promptSaveDocumentFirstForImage();
      reply({ error: 'document not saved' });
      return;
    }

    const docPath = document.uri.fsPath;
    const docDir = path.dirname(docPath);

    let result: vscode.Uri[] | undefined;
    try {
      result = await vscode.window.showOpenDialog({
        canSelectMany: false,
        filters: {
          [vscode.l10n.t('Images')]: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'avif'],
        },
        defaultUri: vscode.Uri.file(docDir),
      });
    } catch (err) {
      const msg = vscode.l10n.t('Failed to open the file picker: {0}', (err as Error).message);
      void vscode.window.showErrorMessage(msg);
      reply({ error: msg });
      return;
    }

    if (!result || result.length === 0) {
      reply({ cancelled: true });
      return;
    }

    const sourceAbsPath = result[0].fsPath;
    const settings = getSettings().imagePaste;
    const workspaceFolder = vscode.workspace.getWorkspaceFolder(document.uri);
    const workspaceRoot = workspaceFolder?.uri.fsPath;
    const workspaceFolderPaths = (vscode.workspace.workspaceFolders ?? []).map(f => f.uri.fsPath);

    let finalAbsPath = sourceAbsPath;

    if (isOutsideResourceRoots(sourceAbsPath, [docDir, ...workspaceFolderPaths])) {
      let buffer: Buffer;
      try {
        buffer = await fs.promises.readFile(sourceAbsPath);
      } catch (err) {
        const msg = vscode.l10n.t('Failed to read {0}: {1}', sourceAbsPath, (err as Error).message);
        void vscode.window.showErrorMessage(msg);
        reply({ error: msg });
        return;
      }

      const ext = path.extname(sourceAbsPath).replace(/^\./, '').toLowerCase() || 'png';
      const written = await this.writeImageIntoTargetFolder(buffer, ext, settings, docPath, workspaceRoot);
      if ('error' in written) {
        void vscode.window.showErrorMessage(written.error);
        reply({ error: written.error });
        return;
      }
      finalAbsPath = written.absPath;

      // Same session-cleanup tracking as a paste: this file was just written
      // (or reused) into the managed folder, so an undo-before-save should
      // still be caught by orphan-cleanup.
      const pastedSet = this.sessionPastedAbsPaths.get(docPath) ?? new Set<string>();
      pastedSet.add(finalAbsPath);
      this.sessionPastedAbsPaths.set(docPath, pastedSet);
    }

    const insertPath = formatInsertPath(finalAbsPath, docPath, workspaceRoot, settings.pathStyle);
    const filenameNoExt = path.basename(finalAbsPath, path.extname(finalAbsPath));
    const alt = await this.resolveAltTextForImage(settings, filenameNoExt);
    const webviewUri = webview.asWebviewUri(vscode.Uri.file(finalAbsPath)).toString();

    reply({
      insertPath,
      webviewUri,
      alt,
    });
  }

  /**
   * Handle a 'resizeImage' request from the webview popover. The webview has
   * already downscaled the image bytes via canvas; here we just figure out
   * where on disk to write them (overwrite the original file or write a
   * sibling like `foo-50pct.png`) and reply with paths the webview can use.
   */
  private async handleResizeImage(
    document: vscode.TextDocument,
    webview: vscode.Webview,
    message: WebviewMessage
  ): Promise<void> {
    const requestId = message.requestId ?? '';
    const reply = (payload: Record<string, unknown>): void => {
      void webview.postMessage({ type: 'resizeImageResult', requestId, ...payload });
    };

    if (document.uri.scheme !== 'file') {
      reply({ error: vscode.l10n.t('document is not a saved file') });
      return;
    }

    const currentSrc = (message.currentSrc ?? '').trim();
    if (!currentSrc) {
      reply({ error: 'currentSrc missing' });
      return;
    }

    const absImagePath = this.resolveSrcToAbsPath(currentSrc, document.uri, webview);
    if (!absImagePath) {
      reply({ error: vscode.l10n.t('cannot resolve image to a workspace file (external URLs and data URIs cannot be resized in place)') });
      return;
    }

    let buffer: Buffer;
    try {
      buffer = Buffer.from(message.dataBase64 ?? '', 'base64');
    } catch {
      reply({ error: vscode.l10n.t('invalid image data') });
      return;
    }
    if (buffer.length === 0) {
      reply({ error: vscode.l10n.t('empty image data') });
      return;
    }

    const settings = getSettings().imageResize;
    const overwrite = settings.overwrite;
    const percent = Math.max(1, Math.min(200, Math.round(message.percent ?? 0)));
    const targetAbsPath = overwrite
      ? absImagePath
      : resizeSiblingPath(absImagePath, percent, (p) => fs.existsSync(p));

    let originalSize = 0;
    try {
      originalSize = (await fs.promises.stat(absImagePath)).size;
    } catch { /* original missing — still let the write proceed */ }

    try {
      await fs.promises.writeFile(targetAbsPath, buffer);
    } catch (err) {
      const msg = vscode.l10n.t('Failed to write {0}: {1}', targetAbsPath, (err as Error).message);
      void vscode.window.showErrorMessage(msg);
      reply({ error: msg });
      return;
    }

    const docPath = document.uri.fsPath;
    const workspaceFolder = vscode.workspace.getWorkspaceFolder(document.uri);
    const workspaceRoot = workspaceFolder?.uri.fsPath;
    const insertPath = formatInsertPath(targetAbsPath, docPath, workspaceRoot, 'relative');
    const webviewUri = webview.asWebviewUri(vscode.Uri.file(targetAbsPath)).toString();

    const fmt = (n: number): string => vscode.l10n.t('{0} KB', (n / 1024).toFixed(1));
    const savedKB = originalSize > 0 ? `${fmt(originalSize)} → ${fmt(buffer.length)}` : fmt(buffer.length);
    vscode.window.setStatusBarMessage(
      vscode.l10n.t('MikeDown: resized to {0}% ({1})', percent, savedKB),
      4000
    );

    reply({
      success: true,
      insertPath,
      webviewUri,
      overwritten: overwrite,
    });
  }

  /**
   * Parse a markdown string for `![alt](src)` image links and resolve each
   * local-file `src` to an absolute path on disk. External URLs and data URIs
   * are skipped. Returns the set of absolute paths the document references.
   */
  private computeReferencedImagePaths(
    documentUri: vscode.Uri,
    markdownText: string
  ): Set<string> {
    const docDir = path.dirname(documentUri.fsPath);
    const wsRoot = vscode.workspace.getWorkspaceFolder(documentUri)?.uri.fsPath;
    const refs = extractLocalImageRefs(markdownText);
    const absPaths = resolveLocalImagePaths(refs, docDir, wsRoot);
    return new Set(absPaths.map(p => path.normalize(p)));
  }

  /**
   * Orphan-image cleanup pass triggered by every save. Diff the in-doc image
   * set against the open-time baseline (plus any session pastes the user
   * removed before saving), then delete files that:
   *
   *   1. live inside the configured imagePaste folder (default `images/`
   *      next to the document, or under the workspace root depending on
   *      `folderRelativeTo`);
   *   2. are no longer referenced by any markdown file in the workspace.
   *
   * Disabled via `mikedown.imagePaste.cleanupUnreferenced = false`.
   */
  private async cleanupOrphanedImages(savedDoc: vscode.TextDocument): Promise<void> {
    const settings = getSettings().imagePaste;
    if (!settings.cleanupUnreferenced) {return;}

    const docPath = savedDoc.uri.fsPath;
    const previous = this.imagePathsBaseline.get(docPath) ?? new Set<string>();
    const current = this.computeReferencedImagePaths(savedDoc.uri, savedDoc.getText());
    // Update the baseline immediately — even if cleanup fails for some files,
    // the doc has been saved and we don't want stale entries.
    this.imagePathsBaseline.set(docPath, current);

    const removed = new Set<string>();
    for (const p of previous) {if (!current.has(p)) {removed.add(p);}}
    const sessionPasted = this.sessionPastedAbsPaths.get(docPath);
    if (sessionPasted) {
      for (const p of sessionPasted) {if (!current.has(p)) {removed.add(path.normalize(p));}}
      // Anything that survived (= still referenced) is now part of the saved
      // baseline; anything else we're about to delete. Either way, drop it.
      this.sessionPastedAbsPaths.delete(docPath);
    }
    if (removed.size === 0) {return;}

    const wsRoot = vscode.workspace.getWorkspaceFolder(savedDoc.uri)?.uri.fsPath;
    const docName = path.basename(docPath, path.extname(docPath));
    const candidates: string[] = [];
    for (const absPath of removed) {
      if (!isInsideManagedFolder(absPath, settings, docPath, wsRoot)) {continue;}
      // Only auto-delete files that came from the paste pipeline. Files this
      // session pasted are known-ours; for older files we fall back to a
      // filename-shape match against the configured paste pattern. A
      // user-curated asset like `logo.png` won't match either check and is
      // left on disk untouched.
      const wasSessionPasted = sessionPasted?.has(absPath) ?? false;
      if (!wasSessionPasted) {
        const filename = path.basename(absPath);
        if (!looksLikeAutoPastedImage(filename, settings.filenamePattern, docName)) {continue;}
      }
      try {
        if (!fs.existsSync(absPath)) {continue;}
      } catch { continue; }
      candidates.push(absPath);
    }
    if (candidates.length === 0) {return;}

    // Workspace-wide cross-reference check. Skip the saved doc itself (we
    // already know its current refs are in `current`).
    const referencedElsewhere = await this.findImagesReferencedByOtherDocs(
      candidates,
      savedDoc.uri
    );

    let deletedCount = 0;
    for (const absPath of candidates) {
      if (referencedElsewhere.has(absPath)) {continue;}
      try {
        await fs.promises.unlink(absPath);
        deletedCount += 1;
      } catch (err) {
        console.warn(`MikeDown: failed to delete unreferenced image ${absPath} —`, (err as Error).message);
      }
    }
    if (deletedCount > 0) {
      vscode.window.setStatusBarMessage(
        deletedCount === 1
          ? vscode.l10n.t('MikeDown: removed {0} unreferenced image', deletedCount)
          : vscode.l10n.t('MikeDown: removed {0} unreferenced images', deletedCount),
        4000
      );
    }
  }

  /**
   * Scan all `*.md` / `*.markdown` files in the workspace (excluding the
   * provided `excludeDoc`) and return the subset of `candidates` that are
   * still referenced somewhere.
   */
  private async findImagesReferencedByOtherDocs(
    candidates: string[],
    excludeDoc: vscode.Uri
  ): Promise<Set<string>> {
    const referenced = new Set<string>();
    if (candidates.length === 0) {return referenced;}
    if (!vscode.workspace.workspaceFolders || vscode.workspace.workspaceFolders.length === 0) {
      // No workspace — nothing else to check against.
      return referenced;
    }
    const candidateSet = new Set(candidates);
    const excludePath = path.normalize(excludeDoc.fsPath);
    // Cap at 2000 markdown files to avoid runaway scans on huge monorepos.
    const files = await vscode.workspace.findFiles(
      '**/*.{md,markdown}',
      '**/node_modules/**',
      2000
    );
    for (const fileUri of files) {
      if (path.normalize(fileUri.fsPath) === excludePath) {continue;}
      try {
        const bytes = await vscode.workspace.fs.readFile(fileUri);
        const text = Buffer.from(bytes).toString('utf8');
        const refs = extractLocalImageRefs(text);
        const fileDir = path.dirname(fileUri.fsPath);
        const wsRoot = vscode.workspace.getWorkspaceFolder(fileUri)?.uri.fsPath;
        const absRefs = resolveLocalImagePaths(refs, fileDir, wsRoot);
        for (const absRef of absRefs) {
          const norm = path.normalize(absRef);
          if (candidateSet.has(norm)) {referenced.add(norm);}
        }
        if (referenced.size === candidateSet.size) {break;} // all accounted for
      } catch {
        // Unreadable file — skip and continue. We bias toward NOT deleting
        // when in doubt, but a single read failure shouldn't block the rest
        // of the scan.
      }
    }
    return referenced;
  }

  /**
   * Reverse a webview src (typically `https://*.vscode-cdn.net/...`) back to
   * an absolute on-disk path using the same prefix table as
   * `unresolveImageUris`. Returns null when the src points outside any known
   * prefix (external URL, data URI, or just a relative path that the webview
   * forgot to resolve).
   */
  private resolveSrcToAbsPath(
    src: string,
    documentUri: vscode.Uri,
    webview: vscode.Webview
  ): string | null {
    // Strip the cache-bust query/fragment the webview appends after a resize.
    const queryStart = src.search(/[?#]/);
    const cleanSrc = queryStart >= 0 ? src.slice(0, queryStart) : src;
    const { prefixes, docDirFs } = this.buildImagePathMappings(documentUri, webview);
    if (isWebviewResolvedUri(cleanSrc)) {
      for (const { prefix, fsPath } of prefixes) {
        if (cleanSrc.startsWith(prefix + '/')) {
          const tail = decodePathPart(cleanSrc.slice(prefix.length + 1));
          return path.join(fsPath, tail);
        }
      }
      return null;
    }
    if (isExternalOrDataUri(cleanSrc)) {return null;}
    return path.resolve(docDirFs, cleanSrc);
  }

  /**
   * Build the full HTML string for the webview.
   */
  private getWebviewContent(webview: vscode.Webview): string {
    // CSS lives in the source webview directory (not compiled).
    // Each file gets its own <link> tag because CSS @import with relative
    // paths cannot resolve in the webview's vscode-webview: URI scheme.
    const cssDir = path.join(this.context.extensionPath, 'packages', 'core', 'src', 'styles');
    const cssFiles = [
      'editor.css',
      'tables.css',
      'images.css',
      'codeblocks.css',
      'mermaid.css',
      'math.css',
      'footnotes.css',
      'toc.css',
      'links.css',
      'findreplace.css',
      'contextmenu.css',
      'tablepicker.css',
      'tabledrag.css',
      'tasklist.css',
      'linkautocomplete.css',
      'toolbar-dropdown.css',
      'outline-sidebar.css',
      'emojipicker.css',
      'slashcommands.css',
      'spellcheck.css',
      'settings-modal.css',
      'ai.css',
      'ai-rewrite.css',
    ];
    const cssPaths = [
      // KaTeX ships its own stylesheet, which loads its fonts relative to itself.
      path.join(this.context.extensionPath, 'node_modules', 'katex', 'dist', 'katex.min.css'),
      ...cssFiles.map(f => path.join(cssDir, f)),
      // VS Code shell only: sets every --mikedown-* token from the matching
      // --vscode-* theme variable. Must load after the core stylesheets.
      path.join(this.context.extensionPath, 'src', 'webview', 'vscode-theme.css'),
    ];
    const cssLinks = cssPaths.map(p => {
      const uri = webview.asWebviewUri(vscode.Uri.file(p));
      return `  <link rel="stylesheet" href="${uri.toString()}">`;
    }).join('\n');

    // The TipTap webview bundle is compiled by webpack to out/webview/editor-main.js
    const scriptUri = webview.asWebviewUri(
      vscode.Uri.file(path.join(this.context.extensionPath, 'out', 'webview', 'editor-main.js'))
    );

    // Content Security Policy: fully offline, no external resources.
    // `connect-src` is scoped to the webview's own resource origin — it exists
    // so the spell checker can fetch() the bundled hunspell dictionaries. No
    // external host is reachable, so the offline guarantee is unchanged.
    const csp = [
      `default-src 'none'`,
      `img-src ${webview.cspSource} https: data:`,
      `script-src ${webview.cspSource}`,
      `style-src ${webview.cspSource} 'unsafe-inline'`,
      `font-src ${webview.cspSource}`,
      `connect-src ${webview.cspSource}`
    ].join('; ');

    // Where the webview can fetch the dictionaries from. Passed as a body data
    // attribute rather than an inline <script> because the CSP has no inline
    // script allowance.
    const dictionaryBaseUri = webview.asWebviewUri(
      vscode.Uri.file(path.join(this.context.extensionPath, 'dictionaries'))
    ).toString();

    return /* html */ `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="${csp}">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>MikeDown Editor</title>
${cssLinks}
</head>
<body data-dictionary-base="${dictionaryBaseUri}"${process.env.MIKEDOWN_TEST_HOOKS === '1' ? ' data-test-hooks="1"' : ''}>
  <!-- createMikeDownEditor builds the toolbar, sidebar, editor and source view inside #editor-root -->
  <div id="editor-root"></div>
  ${stringsAsJsonScript(editorStrings(this.context.extensionPath))}
  <script src="${scriptUri.toString()}"></script>
</body>
</html>`;
  }
}

/**
 * Message shape sent from the webview to the extension host.
 */
interface WebviewMessage {
  type: 'edit' | 'ready' | 'stats' | 'toggleSource' | 'toggleTheme' | 'openLink' | 'openTag' | 'getTags' | 'exportHtml' | 'viewInBrowser' | 'printDocument' | 'printReady' | 'copyRichText' | 'checkLinks' | 'getLinkSuggestions' | 'getFileHeadings' | 'resolveWikilinks' | 'createWikilink' | 'saveSettings' | 'sidebarRequestState' | 'sidebarSetPref' | 'sidebarApplyDefaults' | 'sidebarSectionCollapsed' | 'requestDiff' | 'showDiff' | 'savePastedImage' | 'resizeImage' | 'pickImage' | 'saveTextFile' | 'headingRenamed' | 'headingRenameAmbiguous' | 'openKeybindings' | 'supportAction' | 'supportCardShown' | 'busy';
  /** supportAction payload — which "A note from Mike" card button was clicked, or 'open' from an entry point. */
  action?: SupportAction | 'open';
  content?: string;
  pristine?: boolean;
  /** stats payload — selection word/char counts; `null` = nothing selected. */
  selection?: { words: number; chars: number } | null;
  href?: string;
  /** openLink payload — when opening a backlink, the href of the `<a>` in the
   *  opened doc to scroll to (so its rendered body lands on the link). */
  revealHref?: string;
  /** openLink payload — which occurrence of `revealHref` to scroll to (0-based)
   *  when the source doc links back more than once. */
  revealOccurrence?: number;
  /** openLink payload — a chat citation's documentation-base heading slug. */
  revealSection?: string;
  /** openTag payload — the tag (without leading #) to find documents for. */
  tag?: string;
  html?: string;
  links?: Array<{ href: string; type: 'anchor' | 'file' | 'fileAnchor' }>;
  /** resolveWikilinks payload — bare `[[target]]` names to resolve by basename. */
  targets?: string[];
  /** createWikilink payload — the single bare `[[target]]` name to create. */
  target?: string;
  filePath?: string;
  /** Optional override for link navigation behavior (from context menu actions). */
  behavior?: 'navigateCurrentTab' | 'openNewTab';
  anchor?: string;
  /** savePastedImage / resizeImage / pickImage payload — requestId, plus
   *  base64-encoded image bytes and metadata for savePastedImage/resizeImage.
   *  pickImage carries only requestId; the host shows its own file dialog. */
  requestId?: string;
  /** saveTextFile: suggested file name and the UTF-8 text to write. */
  name?: string;
  text?: string;
  mime?: string;
  dataBase64?: string;
  /** resizeImage: webview-resolved URI of the image being replaced. */
  currentSrc?: string;
  /** resizeImage: percentage of the original size, e.g. 50 means half-resolution. */
  percent?: number;
  /** headingRenamed payload — anchor slugs before/after a heading rename. */
  oldSlug?: string;
  newSlug?: string;
  /** headingRenameAmbiguous payload — the duplicated base slug to warn about. */
  baseName?: string;
  /** saveSettings payload — the settings fields being persisted (loosely typed;
   *  each field is validated individually before being written). */
  settings?: Record<string, unknown>;
  /** saveSettings payload — set to 'slashMenu' when the save came from the
   *  slash-menu footer row's "Turn off slash commands" action, so the host
   *  shows a dedicated Open Settings / Undo toast instead of the generic one. */
  source?: 'slashMenu';
}


/**
 * Coerce the per-doc entry from `mikedown.sidebar.collapsedSections` into the
 * current `Record<string, boolean>` shape. The pre-2.5.x format was a
 * `string[]` of collapsed section names — those are treated as user-touched
 * collapses; sections not listed remain "untouched" so the webview's per-
 * section auto-collapse rule applies.
 */
/** Write a global `mikedown.*` setting, surfacing a failure instead of dropping it. */
function updateSetting(config: vscode.WorkspaceConfiguration, key: string, value: unknown): void {
  config.update(key, value, vscode.ConfigurationTarget.Global).then(undefined, (err: unknown) => {
    void vscode.window.showErrorMessage(vscode.l10n.t('MikeDown: could not save setting "{0}": {1}', key, err instanceof Error ? err.message : String(err)));
  });
}

function readSectionPrefs(raw: unknown): Record<string, boolean> {
  if (Array.isArray(raw)) {
    const out: Record<string, boolean> = {};
    for (const name of raw) {if (typeof name === 'string') {out[name] = true;}}
    return out;
  }
  if (raw && typeof raw === 'object') {
    const out: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (typeof v === 'boolean') {out[k] = v;}
    }
    return out;
  }
  return {};
}

/**
 * Collect fragment IDs from inline HTML anchor targets in raw markdown,
 * e.g. `<a id="top"></a>` and `<a name="top"></a>`. Mirrors the narrow
 * raw-HTML slice the HtmlAnchor node recognises — empty `<a>` tags with
 * `id` or `name` and no `href`.
 */
function collectHtmlAnchorIds(content: string): string[] {
  const ids: string[] = [];
  const re = /<a\s+([^>]*?)\s*\/?\s*>\s*(?:<\/a\s*>)?/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(content)) !== null) {
    const attrs = m[1] || '';
    if (/\bhref\s*=/i.test(attrs)) {continue;}
    const idMatch = attrs.match(/\bid\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    const nameMatch = attrs.match(/\bname\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    const id = idMatch ? (idMatch[1] ?? idMatch[2]) : null;
    const name = nameMatch ? (nameMatch[1] ?? nameMatch[2]) : null;
    if (id) {ids.push(id);}
    else if (name) {ids.push(name);}
  }
  return ids;
}

/**
 * True for URIs that are not local filesystem references — http(s), data: URIs,
 * and other non-resolvable schemes. Used to skip image-URI rewriting.
 */
function isExternalOrDataUri(src: string): boolean {
  return src.startsWith('http://')
    || src.startsWith('https://')
    || src.startsWith('data:')
    || /^(mailto|tel|sms|ftp|ftps):/i.test(src);
}

/**
 * True for already-resolved webview URIs. Modern VS Code emits
 * `https://*.vscode-cdn.net/...` from `asWebviewUri`, but older builds use
 * `vscode-webview:` and `vscode-resource:` — accept all three.
 */
function isWebviewResolvedUri(src: string): boolean {
  return src.startsWith('vscode-webview:')
    || src.startsWith('vscode-resource:')
    || /^https:\/\/[^/]*\.vscode-(?:cdn|resource)\./i.test(src);
}

/** Decode percent-encoded path segments without choking on a malformed input. */
function decodePathPart(input: string): string {
  try { return decodeURI(input); } catch { return input; }
}

/**
 * Read an existing file from disk and return its SHA-1 hex digest.
 * Used by `resolveFilename` for the `${hash}` dedupe path. Returns an empty
 * string on read errors so the caller falls back to the collision-suffix path.
 */
function sha1HexFile(absPath: string): string {
  try {
    const data = fs.readFileSync(absPath);
    return crypto.createHash('sha1').update(data).digest('hex');
  } catch {
    return '';
  }
}
