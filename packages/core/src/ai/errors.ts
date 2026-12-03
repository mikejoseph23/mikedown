/**
 * `AiError` helpers and the user-facing copy for each `AiErrorCode`, kept in
 * one place so the rewrite popover, the AI tab and the indicator say the same
 * thing. Hosts reject with `{ code, message }`; `message` is the technical
 * detail, the copy here is what the user reads first.
 */

import * as l10n from '../shared/l10n';
import { AI_ERROR_CODES } from './types';
import type { AiError, AiErrorCode } from './types';

export interface AiErrorCopy {
  title: string;
  message: string;
  /**
   * Suggested next step, when there is one. `openEngine`: the failing
   * engine's own page. `chooseModel`: the same page, to pick another model.
   */
  action?: 'openSettings' | 'openEngine' | 'chooseModel' | 'retry' | 'shortenSelection';
}

/** Titles and messages are tagged with `l10n.mark`; `aiErrorCopy` hands them out translated. */
export const AI_ERROR_COPY: Readonly<Record<AiErrorCode, AiErrorCopy>> = {
  unreachable: {
    title: l10n.mark('Engine not reachable'),
    message: l10n.mark('The AI engine did not answer. Check that the server is running and the base URL is right.'),
    action: 'openSettings',
  },
  auth: {
    title: l10n.mark('Key rejected'),
    message: l10n.mark('The engine refused the API key. Store a new key in AI settings, or check the environment variable.'),
    action: 'openSettings',
  },
  modelNotFound: {
    title: l10n.mark('Model not found'),
    message: l10n.mark('The engine does not serve this model. Refresh models or pick another one in AI settings.'),
    action: 'openSettings',
  },
  modelLoadFailed: {
    title: l10n.mark("Model didn't load"),
    message: l10n.mark("The engine couldn't load the model. Load it in the engine's app, or choose another model."),
    action: 'chooseModel',
  },
  contextOverflow: {
    title: l10n.mark('Too much text'),
    message: l10n.mark("The text is longer than the model's context window. Try a shorter selection."),
    action: 'shortenSelection',
  },
  rateLimited: {
    title: l10n.mark('Rate limited'),
    message: l10n.mark('The engine is busy or the rate limit was reached. Wait a moment and try again.'),
    action: 'retry',
  },
  cloudBlocked: {
    title: l10n.mark('Cloud engines are off'),
    message: l10n.mark('This task is routed to a cloud engine, and Allow cloud is off in AI settings.'),
    action: 'openSettings',
  },
  consentDenied: {
    title: l10n.mark('Not allowed in this workspace'),
    message: l10n.mark('Sending text to this cloud engine was not allowed for this workspace.'),
    action: 'openSettings',
  },
  cancelled: {
    title: l10n.mark('Cancelled'),
    message: l10n.mark('The request was cancelled.'),
  },
  badOutput: {
    title: l10n.mark('No usable answer'),
    message: l10n.mark('The model did not return a usable answer. Try again or pick another model.'),
    action: 'retry',
  },
  unknown: {
    title: l10n.mark('Something went wrong'),
    message: l10n.mark('The AI request failed.'),
    action: 'retry',
  },
};

/**
 * A stream that stopped at its token limit (`finishReason: 'length'`). A
 * thinking model counts its reasoning against that limit, so with thinking
 * on the advice is to lower Thinking. `empty`: no answer text came back at
 * all (shown as the error); otherwise the answer is shown with `message` as
 * a note.
 */
export function aiLengthLimitCopy(opts: { thinking: boolean; empty: boolean }): AiErrorCopy {
  if (opts.empty) {
    return opts.thinking
      ? { title: l10n.t('No room left to answer'), message: l10n.t('The model used its whole length budget thinking and sent no answer. Lower Thinking, or Retry.'), action: 'retry' }
      : { title: l10n.t('No room left to answer'), message: l10n.t('The model reached its length limit before it sent any text. Retry.'), action: 'retry' };
  }
  return opts.thinking
    ? { title: l10n.t('Answer cut off'), message: l10n.t('The answer was cut off at the length limit. Lower Thinking, or Retry, for a full answer.'), action: 'retry' }
    : { title: l10n.t('Answer cut off'), message: l10n.t('The answer was cut off at the length limit.'), action: 'retry' };
}

export function isAiErrorCode(v: unknown): v is AiErrorCode {
  return typeof v === 'string' && (AI_ERROR_CODES as readonly string[]).includes(v);
}

export function isAiError(v: unknown): v is AiError {
  return typeof v === 'object' && v !== null && isAiErrorCode((v as AiError).code) && typeof (v as AiError).message === 'string';
}

export function makeAiError(code: AiErrorCode, message?: string): AiError {
  return { code, message: message ?? l10n.lookup(AI_ERROR_COPY[code].message) };
}

/** Any rejection value as an `AiError`: an `AiError` as is, an `AbortError` as `cancelled`, the rest `unknown`. */
export function toAiError(err: unknown): AiError {
  if (isAiError(err)) {return { code: err.code, message: err.message, ...(typeof err.engineId === 'string' ? { engineId: err.engineId } : {}), ...(typeof err.unusable === 'string' ? { unusable: err.unusable } : {}) };}
  if (typeof err === 'object' && err !== null && (err as { name?: unknown }).name === 'AbortError') {return makeAiError('cancelled');}
  const message = err instanceof Error ? err.message : typeof err === 'string' ? err : l10n.lookup(AI_ERROR_COPY.unknown.message);
  return { code: 'unknown', message };
}

/** Copy for the codes whose fix is on one engine's page, naming the engine ("Anthropic refused the API key."). */
const ENGINE_COPY: Partial<Record<AiErrorCode, (engine: string, model: string) => string>> = {
  unreachable: (engine) => l10n.t('{0} did not answer. Check that the server is running and the base URL is right.', engine),
  auth: (engine) => l10n.t('{0} refused the API key. Store a new key, or check the environment variable.', engine),
  modelNotFound: (engine) => l10n.t('{0} does not serve this model. Refresh its models or pick another one.', engine),
  modelLoadFailed: (engine, model) => l10n.t("{0} couldn't load {1}. Load it in {0}, or choose another model.", engine, model),
};

/**
 * The copy for `code`. With `engine` (the display name of the engine the
 * request went to), an engine problem names it and its action is
 * `openEngine` (`chooseModel` for a model that did not load): the popover's
 * button opens that engine instead of the AI tab. `model` names the model
 * where the copy has room for it.
 */
export function aiErrorCopy(code: AiErrorCode, opts: { engine?: string; model?: string } = {}): AiErrorCopy {
  const marked = AI_ERROR_COPY[code] ?? AI_ERROR_COPY.unknown;
  const copy: AiErrorCopy = { ...marked, title: l10n.lookup(marked.title), message: l10n.lookup(marked.message) };
  const named = opts.engine ? ENGINE_COPY[code] : undefined;
  if (!named || !opts.engine) {return copy;}
  return { ...copy, message: named(opts.engine, opts.model || l10n.t('the model')), action: copy.action === 'chooseModel' ? 'chooseModel' : 'openEngine' };
}

/**
 * A local server that could not load the model: LM Studio's `Failed to load
 * model "x"`, llama.cpp's `error loading model`, Ollama's `llama runner
 * process has terminated` and its out-of-memory refusal.
 */
export const MODEL_LOAD_FAILED_PHRASES: readonly string[] = [
  'failed to load model',
  'error loading model',
  'unable to load model',
  'could not load model',
  "couldn't load model",
  'model failed to load',
  'llama runner process has terminated',
  'requires more system memory',
];

function isModelLoadFailure(bodyText: string): boolean {
  const lower = bodyText.toLowerCase();
  return MODEL_LOAD_FAILED_PHRASES.some((p) => lower.includes(p));
}

/**
 * Map an HTTP failure to a code (shared by both hosts): 401/403 auth, 404
 * modelNotFound, a body that says the model failed to load modelLoadFailed,
 * 413 or a 400 that mentions the context contextOverflow, 429 and 529
 * rateLimited, 502/503/504 unreachable, everything else unknown.
 */
export function aiErrorCodeFromHttp(status: number, bodyText = ''): AiErrorCode {
  if (status === 401 || status === 403) {return 'auth';}
  if (status === 404) {return 'modelNotFound';}
  if (isModelLoadFailure(bodyText)) {return 'modelLoadFailed';}
  if (status === 413) {return 'contextOverflow';}
  if (status === 429 || status === 529) {return 'rateLimited';}
  if (status === 400 && /context|too long|maximum.*tokens|token limit/i.test(bodyText)) {return 'contextOverflow';}
  if (status === 400 && /model.*(not found|does not exist|unknown)|no such model/i.test(bodyText)) {return 'modelNotFound';}
  if (status === 502 || status === 503 || status === 504) {return 'unreachable';}
  return 'unknown';
}
