/**
 * Task routing: which engine and model serve a feature's request. Pure and
 * cheap, so the editor recomputes it on every request from the settings, the
 * status cache of the last `listEngines`, and the consent answers so far.
 *
 * 1. The master switch and the feature must be on.
 * 2. Route = `routing.tasks[task]`, else `routing.default`.
 * 3. A candidate is usable when the engine exists, is enabled and of a known
 *    kind (a host kind such as `vscode-lm` only when the host lists a status
 *    for it); the model exists, is enabled and not `missing`; the model has every
 *    capability the task and feature need; the engine is local, or cloud with
 *    `allowCloud` on and consent not refused; and its last probe did not fail.
 * 4. Otherwise `routing.fallback`: `none` stops, `default` tries the default
 *    route, `anyLocal` then every local engine/model in registry order, `any`
 *    then cloud engines through the same gate. Fallback never moves a local
 *    route to a cloud engine unless the mode is `any`.
 * 5. The result names the pair and whether a fallback served it.
 *
 * A task may also `prefers` capabilities (JSON output for `structure`, a big
 * context for `summarize`). That is never a rejection reason. The chosen
 * route is honoured as is; when a fallback has several usable candidates in
 * the same tier (the default route and the local engines, then the cloud
 * ones), those meeting the preference come first, in registry order.
 *
 * Consent: a cloud candidate nobody has asked about yet is usable with
 * `needsConsent: true`; the caller asks (`host.ai.requestCloudConsent`),
 * records the answer and resolves again. A refusal (`false`) makes the
 * engine unusable, which lets the fallback run.
 */

import * as l10n from '../shared/l10n';
import { resolveAiFeature } from './features';
import { engineLocality } from './locality';
import { isHostEngineKind, isKnownEngineKind } from './schema';
import { combineRequirements, getAiTask, missingCapabilities } from './tasks';
import type { AiCapabilityRequirements } from './tasks';
import type { AiCapabilityFlag, AiEngineConfig, AiEngineStatus, AiModelConfig, AiRoute, AiSettings } from './types';

/** Consent answers by engine id: true granted, false refused ("Not now"), absent never asked. */
export type AiConsentState = Readonly<Record<string, boolean | undefined>>;

export type AiUnusableCode =
  | 'aiDisabled'
  | 'featureDisabled'
  | 'noRoute'
  | 'engineMissing'
  | 'engineDisabled'
  | 'engineUnsupported'
  | 'modelMissing'
  | 'modelDisabled'
  | 'modelNotListed'
  | 'capability'
  | 'cloudBlocked'
  | 'consentDenied'
  | 'probeFailed';

export interface AiRouteOk {
  engineId: string;
  modelId: string;
  viaFallback: boolean;
  /** Why the preferred route was passed over, when `viaFallback`. */
  reason?: string;
  /** The task that was routed. */
  task: string;
  isLocal: boolean;
  /** Cloud engine with no consent answer yet: ask before sending. */
  needsConsent: boolean;
}

export interface AiRouteUnusable {
  unusable: AiUnusableCode;
  /** Tooltip copy, e.g. "oMLX (Mac Studio) failed its last connection test". */
  reason: string;
  task?: string;
  /** The engine the rejection is about (the routed one), when it is about one engine. */
  engineId?: string;
}

export type AiRouteResolution = AiRouteOk | AiRouteUnusable;

export function isRouteUsable(r: AiRouteResolution): r is AiRouteOk {
  return !('unusable' in r);
}

export interface ResolveRouteOptions {
  feature: string;
  /** Route this task instead of the feature's. */
  task?: string;
  /** Inline suggestions: reject every cloud engine (`cloudBlocked`), whatever Allow cloud and consent say. */
  localOnly?: boolean;
}

interface Rejection {
  code: AiUnusableCode;
  reason: string;
  engineId?: string;
}

interface Candidate {
  engine: AiEngineConfig;
  model: AiModelConfig;
  isLocal: boolean;
  needsConsent: boolean;
}

/** What a model lacks, as the object of "lacks …". Tagged with `l10n.mark`; translated where the reason is built. */
const CAPABILITY_LABELS: Record<string, string> = {
  chat: l10n.mark('chat'),
  stream: l10n.mark('streaming'),
  vision: l10n.mark('vision'),
  json: l10n.mark('JSON output'),
  tools: l10n.mark('tools'),
  fim: l10n.mark('fill-in-the-middle'),
  embed: l10n.mark('embeddings'),
  contextTokens: l10n.mark('a large enough context window'),
};

function engineLabel(engine: AiEngineConfig): string {
  return engine.name || engine.id;
}

function modelLabel(model: AiModelConfig): string {
  return model.label || model.id;
}

export function resolveRoute(
  settings: AiSettings,
  statuses: readonly AiEngineStatus[],
  consent: AiConsentState,
  opts: ResolveRouteOptions,
): AiRouteResolution {
  // Step 1.
  if (!settings.enabled) {return { unusable: 'aiDisabled', reason: l10n.t('AI is turned off.') };}
  const feature = resolveAiFeature(settings.features, opts.feature);
  const task = opts.task ?? feature.task;
  if (!feature.enabled) {return { unusable: 'featureDisabled', reason: l10n.t('{0} is turned off.', feature.definition ? l10n.lookup(feature.definition.label) : opts.feature), task };}

  const taskDef = getAiTask(task);
  const requires: AiCapabilityRequirements = combineRequirements(taskDef?.requires ?? {}, feature.requires);
  const requiresAny = taskDef?.requiresAny;
  const prefers = taskDef?.prefers;
  const statusById = new Map(statuses.map((s) => [s.engineId, s]));

  const check = (route: AiRoute): Candidate | Rejection => checkCandidate(settings, statusById, consent, route, requires, requiresAny, opts.localOnly === true);

  // Step 2.
  const preferred = settings.routing.tasks[task] ?? settings.routing.default;
  if (!preferred) {
    return fallbackFrom(null, { code: 'noRoute', reason: l10n.t('No engine and model is chosen for this task.') });
  }
  const first = check(preferred);
  if (!('code' in first)) {return ok(first, false);}
  return fallbackFrom(preferred, first);

  function ok(c: Candidate, viaFallback: boolean, reason?: string): AiRouteOk {
    const result: AiRouteOk = { engineId: c.engine.id, modelId: c.model.id, viaFallback, task, isLocal: c.isLocal, needsConsent: c.needsConsent };
    if (reason) {result.reason = reason;}
    return result;
  }

  // Step 4.
  function fallbackFrom(primary: AiRoute | null, rejection: Rejection): AiRouteResolution {
    const mode = settings.routing.fallback;
    if (mode === 'none') {return unusableFrom(rejection);}

    // A primary that is not a configured engine counts as local: no silent hop to cloud.
    const primaryEngine = primary ? settings.engines.find((e) => e.id === primary.engineId) : undefined;
    const primaryIsLocal = primaryEngine ? engineLocality(primaryEngine, settings.localNetworks) === 'local' : true;
    const allowsCloud = (c: Candidate): boolean => c.isLocal || !primaryIsLocal || mode === 'any';
    const tried = new Set<string>();
    if (primary) {tried.add(routeKey(primary));}

    // Tier one is the default route plus the local engines; the cloud ones come after.
    const tier: Candidate[] = [];
    const def = settings.routing.default;
    if (def && !tried.has(routeKey(def))) {
      tried.add(routeKey(def));
      const c = check(def);
      if (!('code' in c) && allowsCloud(c)) {tier.push(c);}
    }
    if (mode === 'default') {
      const only = preferFirst(tier, prefers);
      return only ? ok(only, true, rejection.reason) : unusableFrom(rejection);
    }

    const scan = (wantLocal: boolean): Candidate[] => {
      const found: Candidate[] = [];
      for (const engine of settings.engines) {
        for (const model of engine.models) {
          const route = { engineId: engine.id, modelId: model.id };
          if (tried.has(routeKey(route))) {continue;}
          const c = check(route);
          if ('code' in c || c.isLocal !== wantLocal) {continue;}
          found.push(c);
        }
      }
      return found;
    };

    const pick = preferFirst([...tier, ...scan(true)], prefers);
    if (pick) {return ok(pick, true, rejection.reason);}
    if (mode === 'any') {
      const cloud = preferFirst(scan(false), prefers);
      if (cloud) {return ok(cloud, true, rejection.reason);}
    }
    return unusableFrom(rejection);
  }

  function unusableFrom(rejection: Rejection): AiRouteUnusable {
    return { unusable: rejection.code, reason: rejection.reason, task, ...(rejection.engineId ? { engineId: rejection.engineId } : {}) };
  }
}

/** The first candidate that meets `prefers`, else the first one; null when there are none. */
function preferFirst(candidates: readonly Candidate[], prefers: AiCapabilityRequirements | undefined): Candidate | null {
  if (candidates.length === 0) {return null;}
  if (prefers) {
    const match = candidates.find((c) => missingCapabilities(c.model.capabilities, prefers).length === 0);
    if (match) {return match;}
  }
  return candidates[0];
}

function routeKey(r: AiRoute): string {
  return `${r.engineId}\u0000${r.modelId}`;
}

function checkCandidate(
  settings: AiSettings,
  statusById: ReadonlyMap<string, AiEngineStatus>,
  consent: AiConsentState,
  route: AiRoute,
  requires: AiCapabilityRequirements,
  requiresAny: readonly AiCapabilityFlag[] | undefined,
  localOnly: boolean,
): Candidate | Rejection {
  const engine = settings.engines.find((e) => e.id === route.engineId);
  if (!engine) {return { code: 'engineMissing', reason: l10n.t('The routed engine no longer exists.') };}
  const name = engineLabel(engine);
  const engineId = engine.id;
  if (!engine.enabled) {return { code: 'engineDisabled', reason: l10n.t('{0} is turned off.', name), engineId };}
  if (!isKnownEngineKind(engine.kind)) {return { code: 'engineUnsupported', reason: l10n.t('{0} uses an engine kind this version does not support.', name) };}
  // A host kind (`vscode-lm`) runs only where the host reports the engine; elsewhere it is unsupported.
  const status = statusById.get(engine.id);
  if (isHostEngineKind(engine.kind) && !status) {return { code: 'engineUnsupported', reason: l10n.t('{0} uses an engine kind this app does not support.', name) };}

  const model = engine.models.find((m) => m.id === route.modelId);
  if (!model) {return { code: 'modelMissing', reason: l10n.t('{0} has no model "{1}".', name, route.modelId), engineId };}
  if (!model.enabled) {return { code: 'modelDisabled', reason: l10n.t('{0} is turned off.', modelLabel(model)) };}
  if (model.missing || status?.models.find((m) => m.id === model.id)?.missing) {
    return { code: 'modelNotListed', reason: l10n.t('{0} no longer lists {1}.', name, modelLabel(model)), engineId };
  }

  const lacking = missingCapabilities(model.capabilities, requires, requiresAny);
  if (lacking.length > 0) {
    return { code: 'capability', reason: l10n.t('{0} lacks {1}.', modelLabel(model), lacking.map((c) => (CAPABILITY_LABELS[c] ? l10n.lookup(CAPABILITY_LABELS[c]) : c)).join(', ')) };
  }

  const isLocal = engineLocality(engine, settings.localNetworks) === 'local';
  let needsConsent = false;
  if (!isLocal) {
    if (localOnly) {return { code: 'cloudBlocked', reason: l10n.t('Inline suggestions use local engines only.') };}
    if (!settings.allowCloud) {return { code: 'cloudBlocked', reason: l10n.t('{0} is a cloud engine and Allow cloud is off.', name) };}
    const answer = consent[engine.id];
    if (answer === false) {return { code: 'consentDenied', reason: l10n.t('{0} was not allowed in this workspace.', name) };}
    needsConsent = answer !== true;
  }

  if (status?.ok === false) {
    return { code: 'probeFailed', reason: status.error ? l10n.t('{0} failed its last connection test: {1}', name, status.error) : l10n.t('{0} failed its last connection test.', name), engineId };
  }
  return { engine, model, isLocal, needsConsent };
}
