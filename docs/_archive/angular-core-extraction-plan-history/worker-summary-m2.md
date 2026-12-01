# Worker Summary: M2 — Host adapter and factory

## Status

Complete. All M2 checkboxes done; compile, unit, edge, lint and the VS Code integration suite are green. Four code commits on `main` (not pushed) plus one plan-update commit.

**Start:** 2026-10-22 15:33 · **End:** 2026-10-22 16:04 (about 31 min)

## Commits

| SHA | Step |
|---|---|
| `84e7002` | Host interface + factory skeleton (`host.ts`, `types.ts`, `editor.ts` shell builder, `index.ts`) |
| `5de5148` | Outbound replacement: every `postMessage` goes through `MikeDownHost`; `VsCodeHost` added |
| `0a632af` | Inbound replacement: message switch becomes handle methods |
| `19ce228` | Shell rewrite: factory carve, DOM scoping, features, destroy, VS Code shell, provider HTML |

## Work completed per checkbox

- **host.ts.** `MikeDownHost` implements decisions section 5 exactly (only `onChange` required) plus `NoopHost`. Request/response pairs return Promises.
- **editor.ts.** The 5,700-line module body is now the body of `createMikeDownEditor(container, options)`. All editor state is per instance.
  - The factory builds the toolbar, editor, source view and sidebar inside `container`. It also builds the find bar, image popover, link tooltip, code copy/language pills and toast.
  - Structure uses classes and `data-*` attributes, not ids. Examples: `.mikedown-root`, `.mikedown-toolbar`, `.mikedown-editor-container`, `.mikedown-source-container`, `.mikedown-outline-sidebar`, `.mikedown-find-replace-bar [data-fr=…]`, `.mikedown-image-edit-popover [data-img=…]`.
  - No `getElementById` remains in `editor.ts`. CSS selectors were converted to match.
- **Outbound.** All of about 50 `vscode.postMessage` sites now call host methods.
  - `imagepaste.ts` takes `ImagePasteExtension.configure({ upload })`. `imagepick.ts` takes a picker function. `slashcommands.ts` uses `setSlashDisableHandler` and `setSlashHiddenCommands`.
  - `contextmenu.ts` takes a `ContextMenuActions` object. `linkautocomplete.ts` takes `LinkSuggestionSources`. `outlineSidebar.ts` takes `prefs`, `onOpenTag` and `onOpenBacklink`. The `window.__vscode` and `window.__mikedown*` globals are gone; the shell keeps only the test hook `window.__mikedownEditor = handle.tiptap`.
  - When a host method is absent, its UI goes away:
    - The Share dropdown entries and the Share button hide.
    - `/image` hides, and `/properties` hides when the sidebar is off.
    - The `[[` and `#` autocompletes are not registered.
    - The Tags section is disabled.
    - Image paste and drop fall through to the other paste handlers.
    - The resize menu items hide.
    - The Hotkeys "Customize in VS Code…" button and its intro text hide.
    - The Backlinks section stays hidden until the host pushes data.
- **Inbound.** The window `message` switch is replaced by handle methods.
  - The handle has `setMarkdown`, `getMarkdown`, `command`, `updateSettings`, `markSaved`, `setReadOnly`, `setTheme` and `getHtml`.
  - It also has `scrollToAnchor`, `revealLink`, `setImageStatus`, `setTags`, `setLinkSuggestions`, `setBacklinks`, `setDocMeta`, `setSidebarState`, `setSidebarFooterLink`, `setDiffAvailable`, `isModalOpen`, `focus`, `on`, `destroy` and `tiptap`.
  - `requestId` plumbing exists only in `src/webview/vsCodeHost.ts` (`handleReply`). `setReadOnly` is wired (TipTap `setEditable(…, false)` plus a CodeMirror compartment). The `theme` message folds into `updateSettings`. The dead `printReady`, `copyRichText` and `showDiff` paths and the `toggleSource` echo were not ported.
- **Features.** `toolbar`, `sidebar` (default off), `sourceMode`, `slashCommands`, `spellcheck`, `math`, `mermaid`, `supportCard` (default off), `findReplace` and `frontmatter` all gate behavior.
  - `spellcheck` needs `options.spellcheckDictionaryUrl` (decisions: a host option, not a setting). `spellcheck.ts` gained `setSpellCheckDictionaryBase` and no longer reads `<body data-dictionary-base>`; the shell reads that attribute and passes it in.
  - With `math` or `mermaid` off, the nodes still parse so markdown round-trips; only rendering is forced off.
- **Handle lifecycle.** `destroy` unwinds a disposables list. The list covers every `window` and `document` listener (hotkeys, Cmd+A, find, cmd-held, outside clicks, scroll, wheel zoom), both MutationObservers, `initTableDrag` (now returns a disposer), the sidebar footer interval (`destroyOutlineSidebar`), timers, the settings overlay, CodeMirror and TipTap. `on('ready')` fires on a microtask so callers can subscribe first.
- **VS Code shell.** `src/webview/editor-main.ts` holds `acquireVsCodeApi()`, `VsCodeHost` (`vsCodeHost.ts`), the listener, the support card (moved from core per decisions) and `createMikeDownEditor(#editor-root, { sidebar: true, supportCard: true, … })`. `getWebviewContent` now renders one `#editor-root`; the provider changed only in the HTML shell. No message shape changed.
- **Settings modal.** The core renders Appearance, Behavior, Markdown, Spelling (only when spellcheck is available) and Hotkeys. `vsCodeSettingsSections.ts` contributes the VS Code rows through the new `extraSettingsSections` option, in the same tab order and row order as before:
  - default editor and auto-reload
  - wikilink-create, theme scope and heading-rename, placed after Link click behavior
  - sidebar defaults and the support link
  - the Images and About tabs
- **Docs.** The protocol header moved to `src/webview/editor-main.ts`. `packages/core/src/index.ts` has the API doc comment.
- **Tests.** Updated the harness (boots the shell, class selectors), the sidebar tests (new init options), the pick tests (wait one tick for the Promise), the spellcheck test (setter) and the slug-parity path. No test was skipped or weakened.

## Final signatures

```ts
export interface MikeDownHost {
  onChange(markdown: string, meta: { pristine: boolean }): void;
  onStats?(stats: { document?: string; selection?: { words: number; chars: number } | null }): void;
  openLink?(href: string, behavior?: 'navigateCurrentTab' | 'openNewTab', reveal?: { href?: string; occurrence?: number }): void;
  saveSettings?(patch: MikeDownSettingsPatch, opts?: { source?: 'slashMenu'; silent?: boolean }): void;
  toggleTheme?(): void;
  openKeybindings?(): void;
  uploadImage?(file: { mime: string; bytes: Uint8Array; name?: string }): Promise<{ src: string; alt?: string }>;
  pickImage?(): Promise<{ src: string; alt?: string } | null>;
  resizeImage?(req: { currentSrc: string; mime: string; bytes: Uint8Array; percent: number }): Promise<{ src: string; overwritten: boolean }>;
  getLinkSuggestions?(): Promise<LinkSuggestion[]>;
  getFileHeadings?(path: string): Promise<LinkSuggestion[]>;
  resolveWikilinks?(targets: string[]): Promise<WikilinkResolution[]>;
  createWikilink?(target: string): Promise<WikilinkResolution[] | void> | void;
  checkLinks?(links: Array<{ href: string; type: 'anchor' | 'file' | 'fileAnchor' }>): Promise<string[]>;
  getTags?(): Promise<Array<{ tag: string; count: number }>>;
  openTag?(tag: string): void;
  getDiffBaseline?(): Promise<{ headContent: string | null; hasChanges: boolean }>;
  onHeadingRenamed?(oldSlug: string, newSlug: string): void;
  onHeadingRenameAmbiguous?(baseName: string): void;
  exportHtml?(html: string): void;
  printDocument?(html: string): void;
  viewInBrowser?(html: string): void;
  sidebarPrefs?: { requestState(): void; setPref(p: 'always' | 'never'): void; applyDefaults(): void; sectionCollapsed(section: string, collapsed: boolean): void };
}

export interface MikeDownFeatures {
  toolbar: boolean;       // default true
  sidebar: boolean;       // default false
  sourceMode: boolean;    // default true
  slashCommands: boolean; // default true
  spellcheck: boolean;    // default true, inert without spellcheckDictionaryUrl
  math: boolean;          // default true
  mermaid: boolean;       // default true
  supportCard: boolean;   // default false
  findReplace: boolean;   // default true
  frontmatter: boolean;   // default true
}

export interface MikeDownOptions {
  host: MikeDownHost;
  initialMarkdown?: string;
  settings?: Partial<MikeDownSettings>;
  features?: Partial<MikeDownFeatures>;
  theme?: 'light' | 'dark' | 'auto';
  readOnly?: boolean;
  spellcheckDictionaryUrl?: string;
  extraSettingsSections?: MikeDownSettingsSection[];
  settingsFooterNote?: string;
}

export interface MikeDownEditorHandle {
  setMarkdown(markdown: string, opts?: { pristine?: boolean }): void; // pristine defaults to true
  getMarkdown(): string;
  focus(): void;
  setReadOnly(readOnly: boolean): void;
  setTheme(theme: 'light' | 'dark' | 'auto'): void;
  command(name: MikeDownCommand, args?: { tab?: string }): void;
  updateSettings(patch: Partial<MikeDownSettings>): void;
  markSaved(content?: string): void;
  getHtml(): string;
  scrollToAnchor(slug: string): void;
  revealLink(href: string, occurrence?: number): void;
  setImageStatus(src: string, status: 'found' | 'missing', detail?: string): void;
  setTags(tags: TagCount[]): void;
  setLinkSuggestions(suggestions: LinkSuggestion[]): void;
  setBacklinks(items: BacklinkItem[]): void;
  setDocMeta(meta: { mtimeMs?: number | null }): void;
  setSidebarState(state: SidebarStateUpdate): void;
  setSidebarFooterLink(link: SidebarFooterLink | null): void;
  setDiffAvailable(available: boolean): void;
  isModalOpen(): boolean;
  on(event: 'change' | 'focus' | 'blur' | 'ready', fn: (...args: any[]) => void): () => void;
  destroy(): void;
  readonly tiptap: Editor; // escape hatch, not stable API
}

export function createMikeDownEditor(container: HTMLElement, options: MikeDownOptions): MikeDownEditorHandle;
```

`MikeDownSettings` holds the core-owned settings from decisions section 6, flat and named like the `saveSettings` keys:

- Appearance: `fontFamily`, `headingFontFamily`, `fontSize`, `contentWidth`, `ctrlWheelZoom`, `editorTheme`, `headingNumbering`
- Behavior: `linkClickBehavior`, `slashCommands*`
- Markdown: `renderMermaidDiagrams`, `renderMath`, `tagsEnabled`, `markdownNormalization`, `normalizationStyle`
- Spelling: `spellCheck*`

It also has optional host-policy inputs the core reads but never edits: `spellCheckExternalWords`, `wikilinkCreateOnClick`, `headingRenameUpdateLinks`, `imagePathMappings` and `docDir`. `MikeDownCommand` lists the 15 existing command names plus `copyAsRichText`.

## Test status

| Gate | Before | After |
|---|---|---|
| `npm run compile` | OK | OK |
| `npm run test:unit` | 859 passed, 2 todo | 859 passed, 2 todo |
| `npm run test:edge` | 22 | 22 |
| `npm run lint` | 0 errors (1,230 warnings) | 0 errors (1,056 warnings) |
| `npx vscode-test` (integration) | not run | 38 passing |
| `tsc -p tsconfig.webview.json` | 24 existing errors (the bundle is transpile-only) | same set of error types; none new |

## Files modified

- **New:**
  - `packages/core/src/host.ts`
  - `packages/core/src/types.ts`
  - `packages/core/src/index.ts`
  - `src/webview/vsCodeHost.ts`
  - `src/webview/vsCodeSettingsSections.ts`
- **Carved:** `packages/core/src/editor-main.ts` became `packages/core/src/editor.ts`. Git records it as a delete plus a rewrite because of the re-indent.
- **Moved:** `packages/core/src/supportCard.ts` to `src/webview/supportCard.ts`.
- **Deleted:** `packages/core/src/editor.js`, the unreferenced M1-era placeholder. Vite resolved `./editor` to it ahead of `editor.ts`.
- **Core modules:**
  - `contextmenu.ts`, `imagepaste.ts`, `imagepick.ts`, `linkautocomplete.ts`
  - `outlineSidebar.ts`, `slashcommands.ts`, `slashcommands-actions.ts`, `slashcommands-registry.ts`
  - `spellcheck.ts`, `tabledrag.ts`
- **CSS** (id to class): `codeblocks.css`, `editor.css`, `findreplace.css`, `images.css`, `links.css`, `outline-sidebar.css`, `theme.css`
- **Shell and host:** `src/webview/editor-main.ts` (rewritten); `src/markdownEditorProvider.ts` (HTML body only)
- **Tests:**
  - `test/harness/webviewHarness.ts`
  - `test/unit/sidebarBacklinks.test.ts`, `sidebarTags.test.ts`, `toggleSidebarVisible.test.ts`
  - `test/unit/slashcommandsActions.test.ts`, `slashcommandsRoundtrip.test.ts`, `slashcommandsHandsOn.test.ts`
  - `test/unit/slashCommandsSettings.test.ts`, `slugParity.test.ts`
  - `packages/core/test/spellcheck.test.ts`
  - `test/playwright-harness/spellcheck.html`

## Issues, decisions, deviations

- **Content width stays a known gap.** `contentWidth` is in `MikeDownSettings` and in the core `saveSettings` patch. VS Code still drops it: there is no `mikedown.contentWidth` key and the provider ignores it. Fixing it means touching `package.json`, `settings.ts` and the provider's save and broadcast code, which M2 was told to leave alone. I recommend a small follow-up that applies the three-place settings rule.
- **`imagePaste.enabled` stays in the VS Code Images section** instead of becoming a core setting. In the core, "image paste on" means `host.uploadImage` is present. Gating paste inside the core would change VS Code behavior: today a disabled paste is still intercepted and the host rejects it.
- **Two editors on one page.** Each instance's own DOM, state and listeners are separate. Some things are still shared:
  - Module-level singletons in other core modules: slash-menu config and handler, spellcheck config and dictionary, emoji, language, table and context-menu popups, the tag and wikilink candidate caches, and the sidebar module.
  - Theme and font CSS variables are set on `document.documentElement`, and `mikedown-force-light`, `mikedown-outline-*` and `cmd-held` are classes on `body`.
  - Fixed-position layout CSS.
  - Two editors render and edit independently, but they share these settings and popups. This needs a pass in M3 (CSS) or M4. The Settings overlay and the link and image dialogs keep their ids, because only one modal is open at a time; they are tracked per instance.
- **Small timing difference.** Replies that used to apply synchronously inside the message handler (pick, paste, resize, link suggestions, wikilinks, broken links, diff) now land one microtask later, because they settle a Promise. Two pick tests now wait a tick.
- **`ready` timing.** `ready` is posted on a microtask after construction instead of synchronously at script end.
- **`setMarkdown(md, { pristine: false })`** applies the content as an edit that reaches `onChange`. VS Code never uses it.
- **Toolbar placeholder.** The toolbar's static "MikeDown" placeholder text in the provider HTML is gone, because the toolbar is now built by the script.
- **Stale file from M1.** `packages/core/src/shared/tagExtract.ts-E` is a leftover from `sed -i -E` on macOS. I did not remove it because it is outside this milestone's scope; delete it whenever convenient.
- **Hands-on.** I did not do a hands-on `npm run dev` pass. The jsdom harness boots the real shell, and the integration suite passes. T1 owns the hands-on check.

## Notes for orchestrator

- T1 should cover these by hand:
  - toolbar Share entries
  - source toggle
  - Settings tabs and row order, including the Images and About tabs
  - the sidebar footer support link and its dismiss
  - image resize from the context menu
  - find/replace in both modes
  - the theme toggle
  - diff end with `setReadOnly(false)`
- M3 owns the remaining body and documentElement scoping and the `--vscode-*` inline styles in `editor.ts` (dialogs and CodeMirror theme).
- M4 should export `createMikeDownEditor`, `NoopHost`, `DEFAULT_FEATURES` and the types from `packages/core/src/index.ts` as they are now. `types.ts` imports only `Editor` from `@tiptap/core`, so no mermaid, katex or nspell types leak into the public types.

## Review materials

- /Users/michaeljosephwork/git/mikedown/packages/core/src/host.ts
- /Users/michaeljosephwork/git/mikedown/packages/core/src/types.ts
- /Users/michaeljosephwork/git/mikedown/packages/core/src/editor.ts
- /Users/michaeljosephwork/git/mikedown/packages/core/src/index.ts
- /Users/michaeljosephwork/git/mikedown/src/webview/editor-main.ts
- /Users/michaeljosephwork/git/mikedown/src/webview/vsCodeHost.ts
- /Users/michaeljosephwork/git/mikedown/src/webview/vsCodeSettingsSections.ts
