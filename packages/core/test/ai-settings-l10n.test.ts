import { afterEach, describe, expect, it } from 'vitest';
import { setMikeDownStrings } from '../src/shared/l10n';
import { engineKindLabel, modelCountLine } from '../src/ai-settings-model';
import { aiDetectFoundText, aiMenuStatusLine, aiToolbarMenuEntries } from '../src/ai-toolbar';
import type { AiEngineConfig } from '../src/ai';

const engine = (models: number, picked: number): AiEngineConfig => ({
  id: 'e', name: 'E', kind: 'openai-compatible', baseUrl: 'http://127.0.0.1:8000/v1', enabled: true, locality: 'auto', discovery: 'auto',
  models: Array.from({ length: models }, (_, i) => ({ id: `m${i}`, enabled: i < picked, capabilities: { chat: true }, capabilitiesSource: 'heuristic' as const })),
}) as AiEngineConfig;

describe('AI settings UI through l10n', () => {
  afterEach(() => setMikeDownStrings(null));

  it('reads the same English with no bundle', () => {
    expect(engineKindLabel('openai-compatible')).toBe('OpenAI-compatible');
    expect(modelCountLine(engine(1, 1))).toBe('1 model, 1 picked');
    expect(modelCountLine(engine(3, 2))).toBe('3 models, 2 picked');
    expect(aiDetectFoundText('LM Studio', 1)).toBe('LM Studio is running on this computer, 1 model.');
  });

  it('translates tagged table labels and sentences with placeholders', () => {
    setMikeDownStrings({
      'OpenAI-compatible': 'Compatible OpenAI',
      '{0} models, {1} picked': '{0} modèles, {1} choisis',
      '{0} isn\'t reachable': '{0} est injoignable',
      'Rewrite selection': 'Réécrire la sélection',
    });
    expect(engineKindLabel('openai-compatible')).toBe('Compatible OpenAI');
    expect(modelCountLine(engine(3, 2))).toBe('3 modèles, 2 choisis');
    expect(aiMenuStatusLine('oMLX failed its last connection test: could not reach it').label).toBe('oMLX est injoignable');
    const entries = aiToolbarMenuEntries({
      rewrite: { enabled: true }, canManageEngines: true, icons: { rewrite: '', manage: '' },
      onRewrite: () => {}, onManage: () => {},
    });
    expect(entries.find((e) => 'id' in e && e.id === 'ai-rewrite')).toMatchObject({ label: 'Réécrire la sélection' });
  });
});
