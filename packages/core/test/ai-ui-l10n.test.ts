// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { setMikeDownStrings } from '../src/shared/l10n';
import { aiRewriteMenuGroups, coverageNoteText, structureWarningText } from '../src/ai-rewrite';
import { chatLocalOnlyTitle, chatProgressLine } from '../src/ai-chat-panel';
import { docsRootChips } from '../src/ai-docs-page';
import { checkMarkdownStructure } from '../src/ai/prompts/structureCheck';
import type { AiDocRootStatus, MikeDownAiHost } from '../src/ai';
import { parseAiSettings } from '../src/ai';
import { aiFeatureOffNotice } from '../src/ai-request';

afterEach(() => setMikeDownStrings(null));

describe('AI feature UI strings go through l10n', () => {
  it('translates the rewrite menu group labels (a load-time table) when they are read', () => {
    setMikeDownStrings({ Length: 'Longueur' });
    expect(aiRewriteMenuGroups().find((g) => g.group === 'length')?.label).toBe('Longueur');
  });

  it('builds the structure warning and coverage note from whole sentences', () => {
    setMikeDownStrings({ 'Check: {0}': 'Vérifier : {0}', '1 link missing in the result': '1 lien manquant' });
    expect(structureWarningText(checkMarkdownStructure('See [x](https://a.b).', 'See x.'))).toBe('Vérifier : 1 lien manquant');
    setMikeDownStrings({ 'Covers the first {0}% of the document; the rest did not fit the model\'s context.': 'Couvre {0} %.' });
    expect(coverageNoteText('summary', 0.42)).toBe('Couvre 42 %.');
  });

  it('translates chat progress and the local-only title with their arguments', () => {
    setMikeDownStrings({ 'Reading {0} pages... hop {1} of {2}': 'Lecture de {0} pages, étape {1} sur {2}', 'Base {0} is local-only': 'La base {0} reste locale' });
    expect(chatProgressLine({ phase: 'navigate', hop: 2, maxHops: 3, pages: 2 }, 'bases')).toBe('Lecture de 2 pages, étape 2 sur 3');
    expect(chatLocalOnlyTitle([{ name: 'A' }])).toBe('La base A reste locale');
  });

  it('translates a marked constant where it is shown', () => {
    setMikeDownStrings({ 'Root not found': 'Racine introuvable' });
    const root = { root: '/a', found: false } as unknown as AiDocRootStatus;
    expect(docsRootChips(root)[0].text).toBe('Racine introuvable');
  });

  it('translates a feature name from the ai/ table in the off notice', () => {
    setMikeDownStrings({ Chat: 'Discussion', '{0} is turned off in the AI settings.': '{0} est désactivé.' });
    const settings = parseAiSettings({ enabled: true, features: { chat: { enabled: false } } });
    expect(aiFeatureOffNotice({} as MikeDownAiHost, settings, 'chat')).toBe('Discussion est désactivé.');
  });
});
