import { afterEach, describe, expect, it } from 'vitest';
import * as l10n from '../src/shared/l10n';
import { formatRelativeTime } from '../src/relativeTime';
import { MIKEDOWN_HOTKEYS, MIKEDOWN_TABLE_HOTKEYS } from '../src/hotkeys';
import { TOOLBAR_EDIT_INSTRUCTIONS } from '../src/toolbar-customize';

describe('chrome strings go through l10n', () => {
  afterEach(() => l10n.setMikeDownStrings(null));

  it('translates relative times, singular and plural forms apart', () => {
    l10n.setMikeDownStrings({ '1 minute ago': 'il y a 1 minute', '{0} minutes ago': 'il y a {0} minutes' });
    const now = 10_000_000_000;
    expect(formatRelativeTime(now - 60_000, now)).toBe('il y a 1 minute');
    expect(formatRelativeTime(now - 5 * 60_000, now)).toBe('il y a 5 minutes');
  });

  it('keeps the hotkey tables in English and translates them on lookup', () => {
    l10n.setMikeDownStrings({ 'Toggle Bold': 'Gras', 'Leave Table': 'Quitter le tableau' });
    const bold = MIKEDOWN_HOTKEYS.find((h) => h.command === 'mikedown.toggleBold')!;
    expect(bold.label).toBe('Toggle Bold');
    expect(l10n.lookup(bold.label)).toBe('Gras');
    expect(l10n.lookup(MIKEDOWN_TABLE_HOTKEYS[MIKEDOWN_TABLE_HOTKEYS.length - 1].label)).toBe('Quitter le tableau');
  });

  it('translates the toolbar edit instructions on lookup', () => {
    l10n.setMikeDownStrings({ [TOOLBAR_EDIT_INSTRUCTIONS]: 'Personnalisation' });
    expect(l10n.lookup(TOOLBAR_EDIT_INSTRUCTIONS)).toBe('Personnalisation');
  });
});
