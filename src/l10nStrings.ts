/**
 * The strings the webview and the editor core show in VS Code's display
 * language.
 *
 * VS Code loads `l10n/bundle.l10n.<language>.json` for `vscode.l10n.t` by
 * itself. The editor (packages/core) keeps its own bundle beside its sources,
 * `packages/core/l10n/bundle.l10n.<language>.json`; this module reads the one
 * for `vscode.env.language` and merges it over the extension's bundle (the
 * webview shell in src/webview/ takes its strings from the extension's; where
 * both have the same English, the editor's own translation is the one shown).
 * English, or a language with no bundle, gives `null` and the UI stays as
 * written.
 */
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import { config as configureCoreL10n, type L10nBundle } from '@mikedown/core/shared/l10n';

let cached: { language: string; strings: L10nBundle | null } | undefined;

/** `zh-cn` then `zh`; nothing for English. */
function candidates(language: string): string[] {
  const lower = language.toLowerCase();
  if (lower === 'en' || lower.startsWith('en-')) {return [];}
  const base = lower.split('-')[0];
  return base === lower ? [lower] : [lower, base];
}

function readCoreBundle(extensionPath: string, language: string): L10nBundle | null {
  for (const name of candidates(language)) {
    const file = path.join(extensionPath, 'packages', 'core', 'l10n', `bundle.l10n.${name}.json`);
    try {
      return JSON.parse(fs.readFileSync(file, 'utf8')) as L10nBundle;
    } catch {
      // No bundle for this name: try the next, then fall back to English.
    }
  }
  return null;
}

/**
 * The merged bundle for the webview, or `null` for English. Also sets it on
 * the host's own copy of the core modules (`@mikedown/core/ai`, `shared`), so
 * text they build on the host side is in the same language.
 */
export function editorStrings(extensionPath: string): L10nBundle | null {
  const language = vscode.env.language || 'en';
  if (cached && cached.language === language) {return cached.strings;}
  const core = readCoreBundle(extensionPath, language);
  const extension = vscode.l10n.bundle as L10nBundle | undefined;
  const strings = core || extension ? { ...(extension ?? {}), ...(core ?? {}) } : null;
  configureCoreL10n({ contents: core });
  cached = { language, strings };
  return strings;
}

/** The bundle as the body of a `<script type="application/json">` element. */
export function stringsAsJsonScript(strings: L10nBundle | null): string {
  if (!strings) {return '';}
  // `<` is escaped so no text can close the element or open a comment.
  const json = JSON.stringify(strings).replace(/</g, '\\u003c');
  return `<script type="application/json" id="mikedown-l10n">${json}</script>`;
}
