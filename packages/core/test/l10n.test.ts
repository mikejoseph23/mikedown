import { afterEach, describe, expect, it } from 'vitest';
import * as l10n from '../src/shared/l10n';
import { BUNDLES, buildBundle, extractFromSource } from '../../../scripts/l10n-export.mjs';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

afterEach(() => l10n.setMikeDownStrings(null));

describe('l10n.t', () => {
  it('returns the English text when no bundle is set', () => {
    expect(l10n.t('Bold')).toBe('Bold');
    expect(l10n.t('{0} of {1}', 2, 5)).toBe('2 of 5');
    expect(l10n.t('Hello {name}', { name: 'Ada' })).toBe('Hello Ada');
    expect(l10n.t({ message: 'Open', comment: ['verb'] })).toBe('Open');
  });

  it('leaves braces alone when there are no arguments, and unknown placeholders as written', () => {
    expect(l10n.t('Use {{name}} or {0}')).toBe('Use {{name}} or {0}');
    expect(l10n.t('{0} and {1}', 'a')).toBe('a and {1}');
  });

  it('translates from the bundle and fills the placeholders in the translated order', () => {
    l10n.setMikeDownStrings({ Bold: 'Gras', '{0} of {1}': '{1} au total, {0} ici', 'Open/verb': 'Ouvrir' });
    expect(l10n.t('Bold')).toBe('Gras');
    expect(l10n.t('{0} of {1}', 2, 5)).toBe('5 au total, 2 ici');
    expect(l10n.t({ message: 'Open', comment: ['verb'] })).toBe('Ouvrir');
    expect(l10n.t('Open')).toBe('Open');
    expect(l10n.t('Not in the bundle')).toBe('Not in the bundle');
  });

  it('accepts the English bundle form { message, comment }', () => {
    l10n.setMikeDownStrings({ 'Open/verb': { message: 'Öffnen', comment: ['verb'] } });
    expect(l10n.t({ message: 'Open', comment: 'verb' })).toBe('Öffnen');
  });

  it('mark returns its text; lookup translates it later', () => {
    const label = l10n.mark('Italic');
    expect(label).toBe('Italic');
    l10n.setMikeDownStrings({ Italic: 'Italique', '{0} rows': '{0} lignes' });
    expect(l10n.lookup(label)).toBe('Italique');
    expect(l10n.lookup('{0} rows', 3)).toBe('3 lignes');
  });

  it('goes back to English with null or an empty bundle', () => {
    l10n.setMikeDownStrings({ Bold: 'Gras' });
    expect(l10n.isLocalized()).toBe(true);
    l10n.setMikeDownStrings({});
    expect(l10n.isLocalized()).toBe(false);
    expect(l10n.t('Bold')).toBe('Bold');
  });
});

describe('the string extractor (scripts/l10n-export.mjs)', () => {
  const extract = (code: string) => {
    const { entries, errors } = extractFromSource('x.ts', code);
    return { keys: [...entries.keys()], entries, errors };
  };

  it('reads l10n.t, vscode.l10n.t and l10n.mark calls with literal messages', () => {
    const { keys, errors } = extract(`
      const a = l10n.mark('Marked');
      function f(n: number) {
        return [l10n.t('Plain'), vscode.l10n.t('Host {0}', n), l10n.t('Two ' + 'parts'), l10n.t(\`Backticks\`)];
      }`);
    expect(errors).toEqual([]);
    expect(keys.sort()).toEqual(['Backticks', 'Host {0}', 'Marked', 'Plain', 'Two parts']);
  });

  it('keys a commented message as message/comment', () => {
    const { entries, errors } = extract(`const f = () => l10n.t({ message: 'Open', args: [1], comment: ['verb'] });`);
    expect(errors).toEqual([]);
    expect(entries.get('Open/verb')).toEqual({ message: 'Open', comment: ['verb'] });
  });

  it('reports a message that is not a literal', () => {
    const { errors } = extract('const f = (x: string) => l10n.t(x);');
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('must be a string literal');
  });

  it('reports l10n.t at module load, but not in a function, a method or an instance field', () => {
    expect(extract(`const top = l10n.t('Top');`).errors).toHaveLength(1);
    expect(extract(`const items = [{ label: l10n.t('In a table') }];`).errors).toHaveLength(1);
    expect(extract(`class A { static s = l10n.t('Static'); }`).errors).toHaveLength(1);
    expect(extract(`class A { field = l10n.t('Field'); m() { return l10n.t('Method'); } }`).errors).toEqual([]);
    expect(extract(`const later = () => l10n.t('Later');`).errors).toEqual([]);
  });

  it('the committed bundles match the sources (run "npm run l10n:export" after changing a string)', () => {
    const repo = resolve(__dirname, '..', '..', '..');
    for (const bundle of BUNDLES) {
      const { text, errors } = buildBundle(bundle);
      expect(errors, bundle.name).toEqual([]);
      const file = resolve(repo, bundle.out);
      expect(existsSync(file), bundle.out).toBe(true);
      expect(readFileSync(file, 'utf8'), bundle.out).toBe(text);
    }
  });
});
