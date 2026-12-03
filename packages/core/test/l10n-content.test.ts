import { afterEach, describe, expect, it } from 'vitest';
import * as l10n from '../src/shared/l10n';
import { SLASH_COMMANDS, matchCommands } from '../src/slashcommands-registry';

describe('slash command labels under a UI language', () => {
  afterEach(() => l10n.setMikeDownStrings(null));

  it('keeps the registry in English and translates at lookup', () => {
    l10n.setMikeDownStrings({ 'Bullet list': 'Liste à puces', 'Unordered list of items': 'Liste non ordonnée' });
    const bullet = SLASH_COMMANDS.find((c) => c.id === 'bullet')!;
    expect(bullet.title).toBe('Bullet list');
    expect(l10n.lookup(bullet.title)).toBe('Liste à puces');
    expect(l10n.lookup(bullet.description)).toBe('Liste non ordonnée');
  });

  it('matches a word of the translated title, after the English tiers', () => {
    l10n.setMikeDownStrings({ 'Bullet list': 'Liste à puces' });
    expect(matchCommands('puces', { hasFrontmatter: false }).map((c) => c.id)).toEqual(['bullet']);
    // Ids and aliases still match first.
    expect(matchCommands('list', { hasFrontmatter: false })[0].id).toBe('bullet');
  });

  it('does not match titles without a bundle', () => {
    expect(matchCommands('puces', { hasFrontmatter: false })).toEqual([]);
    expect(matchCommands('heading 1', { hasFrontmatter: false })).toEqual([]);
  });
});
