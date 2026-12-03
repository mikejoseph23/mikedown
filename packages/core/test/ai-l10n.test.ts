import { afterEach, describe, expect, it } from 'vitest';
import { setMikeDownStrings } from '../src/shared/l10n';
import { aiConsentText, aiErrorCopy, thinkingChoices, whatIsSent } from '../src/ai';

describe('the AI layer through a bundle', () => {
  afterEach(() => setMikeDownStrings(null));

  it('translates tagged table entries where they are handed out', () => {
    setMikeDownStrings({
      'Key rejected': 'Clé refusée',
      Medium: 'Moyen',
      'the whole document, up to what fits the model': 'tout le document',
    });
    expect(aiErrorCopy('auth').title).toBe('Clé refusée');
    expect(thinkingChoices('openai').map((c) => c.label)).toContain('Moyen');
    expect(whatIsSent('summary')).toBe('tout le document');
  });

  it('builds the consent sentence from a translated template', () => {
    setMikeDownStrings({ 'Send text to {0}?': 'Envoyer le texte à {0} ?' });
    const text = aiConsentText({ engineName: 'Anthropic', host: 'api.anthropic.com', scopeWord: 'workspace' });
    expect(text.title).toBe('Envoyer le texte à Anthropic ?');
  });
});
