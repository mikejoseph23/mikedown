#!/usr/bin/env node
/**
 * Copy the editor's string bundles (packages/core/l10n/bundle.l10n.json and
 * bundle.l10n.<locale>.json) to packages/core/dist/locales/ as en.json and
 * <locale>.json. A consumer imports one and passes it to `setMikeDownStrings`
 * (or the `strings` editor option):
 *
 *   import fr from '@mikedown/core/locales/fr.json';
 *
 * Locale names are VS Code's, lower case (`zh-cn`). en.json maps every string
 * to itself: the list of what can be translated.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const pkgDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(pkgDir, 'l10n');
const dest = path.join(pkgDir, 'dist', 'locales');

fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(dest, { recursive: true });

const written = [];
for (const name of fs.existsSync(src) ? fs.readdirSync(src).sort() : []) {
  const match = /^bundle\.l10n(?:\.([A-Za-z0-9-]+))?\.json$/.exec(name);
  if (!match) {continue;}
  const locale = match[1] ?? 'en';
  // The pseudo-locale is a development aid, not a language to ship.
  if (locale === 'qps-ploc') {continue;}
  const bundle = JSON.parse(fs.readFileSync(path.join(src, name), 'utf8'));
  const flat = {};
  for (const [key, value] of Object.entries(bundle)) {
    flat[key] = typeof value === 'string' ? value : value.message;
  }
  fs.writeFileSync(path.join(dest, `${locale}.json`), JSON.stringify(flat, null, 2) + '\n');
  written.push(locale);
}
if (!written.includes('en')) {
  fs.writeFileSync(path.join(dest, 'en.json'), '{}\n');
  written.unshift('en');
}
console.log(`build-l10n: ${path.relative(pkgDir, dest)} (${written.join(', ')})`);
