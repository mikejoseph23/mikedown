import * as vscode from 'vscode';
import * as os from 'os';
import * as fs from 'fs';
import * as path from 'path';
import { githubAnchorId } from '@mikedown/core/shared/anchoring';
import { serveExport, rewriteUrlsForServer } from './exportServer';

/**
 * Build a standalone HTML document around the given rendered body HTML.
 * Shared by "Export as HTML" and "View in Browser" so styles stay in sync.
 */
export function buildFullHtml(
  renderedHtml: string,
  title: string
): string {
  const body = fixInternalLinks(addHeadingIds(renderedHtml));
  const mathCss = /class="katex/.test(body) ? katexStylesheet() : '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(title)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; max-width: 800px; margin: 40px auto; padding: 0 20px; color: #24292e; line-height: 1.6; }
  h1, h2, h3, h4, h5, h6 { margin-top: 24px; margin-bottom: 16px; font-weight: 600; }
  h1 { font-size: 2em; border-bottom: 1px solid #eaecef; padding-bottom: 0.3em; }
  h2 { font-size: 1.5em; border-bottom: 1px solid #eaecef; padding-bottom: 0.3em; }
  code { background: #f6f8fa; padding: 0.2em 0.4em; border-radius: 3px; font-family: monospace; font-size: 85%; }
  pre { background: #f6f8fa; padding: 16px; border-radius: 6px; overflow-x: auto; }
  pre code { background: none; padding: 0; }
  blockquote { margin: 0; padding-left: 16px; border-left: 4px solid #dfe2e5; color: #6a737d; }
  table { border-collapse: collapse; width: 100%; margin-bottom: 16px; }
  th, td { border: 1px solid #dfe2e5; padding: 6px 13px; }
  th { background: #f6f8fa; font-weight: 600; }
  tr:nth-child(even) { background: #f6f8fa; }
  img { max-width: 100%; }
  a { color: #0366d6; }
  hr { border: none; border-top: 1px solid #eaecef; margin: 24px 0; }
  @media print {
    body { max-width: none; margin: 0; padding: 20px; }
  }
</style>
${mathCss ? `<style>${mathCss}</style>\n` : ''}</head>
<body>
${body}
</body>
</html>`;
}

let katexDistDir: string | undefined;
let katexCssCache: string | undefined;

/** Point the exporter at the extension's bundled KaTeX (called on activation). */
export function setExportExtensionPath(extensionPath: string): void {
  katexDistDir = path.join(extensionPath, 'node_modules', 'katex', 'dist');
  katexCssCache = undefined;
}

/**
 * KaTeX's stylesheet, self-contained for export. The live DOM the webview
 * hands us already holds KaTeX's rendered markup, but without this sheet and
 * its fonts the HTML and MathML halves both show and nothing lines up.
 *
 * Fonts are inlined as woff2 data URIs (the woff/ttf fallbacks are dropped)
 * so an exported file still renders after it leaves this machine.
 */
export function katexStylesheet(): string {
  if (katexCssCache !== undefined) {return katexCssCache;}
  if (!katexDistDir) {return '';}
  const dir = katexDistDir;
  try {
    const css = fs.readFileSync(path.join(dir, 'katex.min.css'), 'utf8');
    katexCssCache = css.replace(/src:url\(fonts\/([^)]+\.woff2)\) format\("woff2"\)[^;}]*/g, (match: string, file: string) => {
      try {
        const data = fs.readFileSync(path.join(dir, 'fonts', file)).toString('base64');
        return `src:url(data:font/woff2;base64,${data}) format("woff2")`;
      } catch {
        return match;
      }
    });
  } catch {
    katexCssCache = '';
  }
  return katexCssCache;
}

/**
 * Add `id` attributes to headings so in-document `#anchor` links resolve.
 * TipTap's HTML output has no ids; without these, tables of contents and
 * "back to top" links are dead in exported HTML and printed PDFs.
 *
 * Slugs come from the shared `githubAnchorId` so exported ids are byte-identical
 * to the anchors the editor and "Heading Rename → Fix Links" already generate.
 * Duplicates get a `-1`, `-2`, ... suffix, matching GitHub's encounter order.
 */
export function addHeadingIds(html: string): string {
  const seen = new Map<string, number>();
  return html.replace(
    /<h([1-6])([^>]*)>([\s\S]*?)<\/h\1>/gi,
    (match: string, level: string, attrs: string, inner: string) => {
      if (/\sid\s*=/i.test(attrs)) {return match;}
      const text = inner.replace(/<[^>]*>/g, '');
      const base = githubAnchorId(decodeEntities(text));
      if (!base) {return match;}
      const count = seen.get(base) ?? 0;
      seen.set(base, count + 1);
      const id = count === 0 ? base : `${base}-${count}`;
      return `<h${level}${attrs} id="${escapeHtml(id)}">${inner}</h${level}>`;
    }
  );
}

/**
 * Strip `target="_blank"` / `rel` from same-document `#anchor` links.
 * TipTap's link mark stamps those on every link, which makes an anchor
 * open a blank tab instead of scrolling to its heading.
 */
export function fixInternalLinks(html: string): string {
  return html.replace(/<a\s([^>]*)>/gi, (match: string, attrs: string) => {
    const href = /\shref\s*=\s*(["'])(.*?)\1/i.exec(` ${attrs}`);
    if (!href || !href[2].startsWith('#')) {return match;}
    const cleaned = attrs
      .replace(/\s*target\s*=\s*(["']).*?\1/gi, '')
      .replace(/\s*rel\s*=\s*(["']).*?\1/gi, '')
      .trim();
    return `<a ${cleaned}>`;
  });
}

function decodeEntities(s: string): string {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * Rewrite relative src/href attribute values in an HTML string so that
 * they resolve against `baseDir`. Absolute URLs, anchors, and data: URIs
 * are left untouched.
 */
export function rewriteRelativeUrls(html: string, baseDir: string): string {
  const isAbsolute = (v: string): boolean =>
    /^[a-z][a-z0-9+.-]*:/i.test(v) || v.startsWith('//') || v.startsWith('#') || v.startsWith('data:');
  return html.replace(/(\s(?:src|href)=)(["'])([^"']*)\2/gi, (match: string, attr: string, quote: string, value: string) => {
    if (!value || isAbsolute(value)) {return match;}
    const resolved = vscode.Uri.file(path.resolve(baseDir, value)).toString();
    return `${attr}${quote}${resolved}${quote}`;
  });
}

/**
 * Request the rendered HTML from the webview so the extension host can
 * open it in the browser with an auto-print script injected.
 *
 * window.print() cannot be called directly from inside the webview: VS Code
 * sandboxes webviews without the `allow-modals` flag, so the browser blocks
 * the call. Instead we reuse the temp-file-then-openExternal flow used by
 * "View in Browser" and inject a small auto-print script.
 */
export function exportViaPrint(panel: vscode.WebviewPanel): void {
  void panel.webview.postMessage({ type: 'requestPrint' });
}

/**
 * Write rendered HTML export to disk.
 * Called after the webview sends back rendered HTML.
 */
export async function writeRenderedHtml(
  renderedHtml: string,
  suggestedName: string
): Promise<void> {
  const uri = await vscode.window.showSaveDialog({
    defaultUri: vscode.Uri.file(suggestedName.replace(/\.md$/, '.html')),
    filters: { [vscode.l10n.t('HTML Files')]: ['html'] },
    saveLabel: vscode.l10n.t('Export as HTML'),
  });
  if (!uri) {return;}

  const title = path.basename(suggestedName, path.extname(suggestedName));
  const fullHtml = buildFullHtml(renderedHtml, title);
  await vscode.workspace.fs.writeFile(uri, Buffer.from(fullHtml, 'utf8'));
  void vscode.window.showInformationMessage(vscode.l10n.t('Exported to {0}', path.basename(uri.fsPath)));
}

/**
 * Sanitize a document title into a filesystem-safe filename fragment for
 * temp exports. Anything outside `[a-z0-9-_]` becomes `_` (non-ASCII titles
 * end up as a run of underscores, not stripped); an empty input falls back
 * to `mikedown` rather than producing a blank filename.
 */
export function sanitizeExportFilename(title: string): string {
  return title.replace(/[^a-z0-9-_]/gi, '_') || 'mikedown';
}

/** Inject the auto-print script used by "Print / Export as PDF". */
function withAutoPrint(fullHtml: string, autoPrint: boolean | undefined): string {
  if (!autoPrint) {return fullHtml;}
  // Wait for images/fonts to settle before popping the print dialog.
  const script = `<script>window.addEventListener('load', function(){setTimeout(function(){window.print();}, 400);});</script>`;
  return fullHtml.replace('</body>', `${script}\n</body>`);
}

/**
 * Best-effort sweep of temp exports left behind by earlier sessions.
 * Only touches our own `mikedown-print-*` / `mikedown-preview-*` files, and
 * only ones older than a day, so a page the user still has open is never
 * pulled out from under them.
 */
function sweepStaleTempExports(): void {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  try {
    for (const name of fs.readdirSync(os.tmpdir())) {
      if (!/^mikedown-(print|preview)-.*\.html$/.test(name)) {continue;}
      const full = path.join(os.tmpdir(), name);
      try {
        if (fs.statSync(full).mtimeMs < cutoff) {fs.unlinkSync(full);}
      } catch {
        // Ignore — another window may have removed it, or it may be locked.
      }
    }
  } catch {
    // Temp dir unreadable: nothing to clean up.
  }
}

/**
 * Last-resort path when the browser can't be opened for us: save the HTML
 * where the user chooses and tell them where it landed. Never surfaces an
 * opaque error.
 */
async function saveForLocalOpen(
  fullHtml: string,
  title: string,
  autoPrint: boolean | undefined
): Promise<void> {
  const uri = await vscode.window.showSaveDialog({
    defaultUri: vscode.Uri.file(`${title}.html`),
    filters: { [vscode.l10n.t('HTML Files')]: ['html'] },
    saveLabel: autoPrint ? vscode.l10n.t('Save for Printing') : vscode.l10n.t('Save HTML'),
  });
  if (!uri) {
    void vscode.window.showWarningMessage(
      vscode.l10n.t("MikeDown couldn't open a browser from this remote session. Use Export as HTML and open the file on your local machine.")
    );
    return;
  }
  await vscode.workspace.fs.writeFile(uri, Buffer.from(fullHtml, 'utf8'));
  const where = uri.fsPath;
  void vscode.window.showInformationMessage(
    autoPrint
      ? vscode.l10n.t('Saved to {0} — open it from your local machine and press Ctrl/Cmd+P to print.', where)
      : vscode.l10n.t('Saved to {0} — open it from your local machine.', where)
  );
}

/**
 * Open the rendered HTML in the user's system browser.
 *
 * Local sessions keep the original behavior exactly: write a temp file and
 * hand it to `vscode.env.openExternal`.
 *
 * In a remote session (Dev Containers / WSL / SSH / Codespaces) the extension
 * host runs on the remote machine, so that temp file lives on the remote
 * filesystem and `openExternal` hands the local OS a `vscode-remote://` URI it
 * has no handler for. There we serve the HTML from a loopback HTTP server and
 * convert the URL with `vscode.env.asExternalUri`, which makes VS Code forward
 * the port so the local browser can load it.
 *
 * When `autoPrint` is true, an inline script is injected that calls
 * window.print() on load — this is how "Print / Export as PDF" works,
 * since webviews themselves can't pop a print dialog. It works the same over
 * the HTTP-served page.
 */
export async function openRenderedInBrowser(
  renderedHtml: string,
  sourceDocPath: string,
  options: { autoPrint?: boolean } = {}
): Promise<void> {
  const baseDir = path.dirname(sourceDocPath);
  const title = path.basename(sourceDocPath, path.extname(sourceDocPath));

  if (vscode.env.remoteName) {
    try {
      const localUri = await serveExport(
        (token) =>
          withAutoPrint(
            buildFullHtml(rewriteUrlsForServer(renderedHtml, baseDir, token), title),
            options.autoPrint
          ),
        baseDir
      );
      const externalUri = await vscode.env.asExternalUri(localUri);
      const opened = await vscode.env.openExternal(externalUri);
      if (!opened) {throw new Error('openExternal declined');}
      return;
    } catch (err) {
      console.error('MikeDown: remote browser open failed', err);
      // Leave relative URLs alone, exactly like "Export as HTML" does: a
      // `file://` URL built from a remote path is meaningless on the machine
      // that will actually open this file.
      const fallbackHtml = buildFullHtml(renderedHtml, title);
      await saveForLocalOpen(fallbackHtml, title, options.autoPrint);
      return;
    }
  }

  const rewritten = rewriteRelativeUrls(renderedHtml, baseDir);
  const fullHtml = withAutoPrint(buildFullHtml(rewritten, title), options.autoPrint);

  const prefix = options.autoPrint ? 'mikedown-print' : 'mikedown-preview';
  const safeName = sanitizeExportFilename(title);
  const tmpPath = path.join(os.tmpdir(), `${prefix}-${safeName}-${Date.now()}.html`);
  const tmpUri = vscode.Uri.file(tmpPath);
  await vscode.workspace.fs.writeFile(tmpUri, Buffer.from(fullHtml, 'utf8'));
  sweepStaleTempExports();
  await vscode.env.openExternal(tmpUri);
}
