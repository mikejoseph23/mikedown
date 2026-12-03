import { afterEach, describe, expect, it } from 'vitest';
import { isRouteUsable, parseAiSettings, resolveRoute, toAiError } from '../src/ai';
import type { AiError, AiSettings } from '../src/ai';
import { classifyGhostError } from '../src/ai-ghost';
import { routeUnusableError } from '../src/ai-request';
import * as l10n from '../src/shared/l10n';

/**
 * The router's sentences are translated, so ghost text must tell the quiet
 * cases apart by the router's code, not by matching English.
 */
describe('classifyGhostError with a language set', () => {
  afterEach(() => l10n.setMikeDownStrings(null));

  const caps = { chat: true, stream: true, vision: false, json: false, tools: false, fim: false, embed: false, contextTokens: 8192 };
  const settings = (over: Record<string, unknown> = {}, ghost: Record<string, unknown> = { enabled: true }): AiSettings =>
    parseAiSettings(
      {
        enabled: true,
        engines: [
          {
            id: 'a',
            name: 'oMLX',
            kind: 'openai-compatible',
            baseUrl: 'http://127.0.0.1:8000/v1',
            models: [
              { id: 'm', enabled: true, capabilities: caps, capabilitiesSource: 'user' },
              { id: 'embedder', enabled: true, capabilities: { ...caps, chat: false }, capabilitiesSource: 'user' },
            ],
          },
        ],
        routing: { default: { engineId: 'a', modelId: 'm' }, fallback: 'none', tasks: {} },
        features: { ghostText: ghost },
        ...over,
      },
      { onWarning: () => {} },
    );

  function errorFor(s: AiSettings): AiError {
    const r = resolveRoute(s, [], {}, { feature: 'ghostText', localOnly: true });
    if (isRouteUsable(r)) {throw new Error('expected an unusable route');}
    return routeUnusableError(r);
  }

  const translated = {
    'AI is turned off.': 'L’IA est désactivée.',
    '{0} is turned off.': '{0} est désactivé.',
    'No engine and model is chosen for this task.': 'Aucun moteur ni modèle n’est choisi pour cette tâche.',
    '{0} lacks {1}.': 'Il manque à {0} : {1}.',
  };

  it('stays quiet about what is switched off or not set up', () => {
    l10n.setMikeDownStrings(translated);
    const off = errorFor(settings({}, { enabled: false }));
    expect(off.message).toContain('est désactivé');
    expect(classifyGhostError(off)).toBe('featureDisabled');
    expect(classifyGhostError(errorFor(settings({ enabled: false })))).toBe('featureDisabled');
    expect(classifyGhostError(errorFor(settings({ routing: { default: null, fallback: 'none', tasks: {} } })))).toBe('featureDisabled');
  });

  it('stays quiet about a model that lacks the capability', () => {
    l10n.setMikeDownStrings(translated);
    const e = errorFor(settings({ routing: { default: { engineId: 'a', modelId: 'embedder' }, fallback: 'none', tasks: {} } }));
    expect(e.message).toContain('Il manque');
    expect(classifyGhostError(e)).toBe('capability');
  });

  it('the code survives toAiError', () => {
    expect(toAiError(errorFor(settings({ enabled: false }))).unusable).toBe('aiDisabled');
  });
});
