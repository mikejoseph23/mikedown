import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** A fresh module (it caches the bundle per language) over a fresh `vscode` stub set to this language. */
async function load(language = 'en', bundle?: Record<string, string>) {
  vi.resetModules();
  const vscode = await import('vscode');
  (vscode.env as { language: string }).language = language;
  (vscode.l10n as { bundle: Record<string, string> | undefined }).bundle = bundle;
  return import('../../src/l10nStrings');
}

describe('editorStrings', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'mikedown-l10n-'));
    mkdirSync(join(dir, 'packages', 'core', 'l10n'), { recursive: true });
    writeFileSync(join(dir, 'packages', 'core', 'l10n', 'bundle.l10n.fr.json'), JSON.stringify({ Bold: 'Gras', Shared: 'du cœur' }));
    writeFileSync(join(dir, 'packages', 'core', 'l10n', 'bundle.l10n.zh-cn.json'), JSON.stringify({ Bold: '粗体' }));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('is null for English, and nothing is injected', async () => {
    const { editorStrings, stringsAsJsonScript } = await load();
    expect(editorStrings(dir)).toBeNull();
    expect(stringsAsJsonScript(null)).toBe('');
  });

  it("reads the core bundle for VS Code's language and puts the extension's strings over it", async () => {
    const { editorStrings } = await load('fr', { Shared: "de l'extension", 'Saved {0}': '{0} enregistré' });
    expect(editorStrings(dir)).toEqual({ Bold: 'Gras', Shared: "de l'extension", 'Saved {0}': '{0} enregistré' });
  });

  it('matches a regional language exactly (zh-cn), then by its base language (fr-ca)', async () => {
    expect((await load('zh-cn')).editorStrings(dir)).toEqual({ Bold: '粗体' });
    expect((await load('fr-ca')).editorStrings(dir)?.Bold).toBe('Gras');
  });

  it('is null for a language with no bundle', async () => {
    expect((await load('pt-br')).editorStrings(dir)).toBeNull();
  });

  it('escapes < so a string cannot close the data block', async () => {
    const { stringsAsJsonScript } = await load();
    const html = stringsAsJsonScript({ a: '</script><b>' });
    expect(html.startsWith('<script type="application/json" id="mikedown-l10n">')).toBe(true);
    expect(html.slice(html.indexOf('>') + 1, html.lastIndexOf('</script>'))).not.toContain('<');
    expect(JSON.parse(html.slice(html.indexOf('>') + 1, html.lastIndexOf('</script>')))).toEqual({ a: '</script><b>' });
  });
});
