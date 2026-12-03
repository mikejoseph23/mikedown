/**
 * Per-model thinking level (Off / Low / Medium / High) mapped onto each
 * engine kind's request fields, stored in the model's `requestOverrides`
 * (OPEN-6) so the adapters need no change: they merge the overrides into
 * every request body last.
 *
 * Mappings:
 * - `openai` and cloud `openai-compatible` (Gemini, Groq, OpenRouter...):
 *   `reasoning_effort` `none` / `low` / `medium` / `high`. Off is stored as
 *   `none`; `buildCompletionBody` swaps it for the lowest value an OpenAI
 *   reasoning model accepts (`openAiOffReasoningEffort`).
 * - local `openai-compatible` (oMLX, vLLM, llama.cpp): tiers through
 *   `reasoning_effort`; Off through `chat_template_kwargs.enable_thinking:
 *   false`, which the chat template honours (oMLX ignores
 *   `reasoning_effort: "none"`).
 * - `lmstudio`: on/off only, `reasoning_effort` `none` or `medium`.
 * - `ollama`: `reasoning_effort` `none` / `low` / `medium` / `high` (its
 *   OpenAI-compatible endpoint maps it onto `think`).
 * - `vscode-lm`: none (VS Code's language model API has no such field).
 * - `anthropic`: adaptive thinking with `output_config.effort` `low` /
 *   `medium` / `high`. No Off: current models reject `thinking: disabled`
 *   (Opus 5.5, Sonnet 5.5, Fable), so Low is the lightest setting.
 *
 * "Model default" (no level) removes the kind's thinking fields and leaves
 * everything else in `requestOverrides` alone.
 *
 * Per-task default (Q6): with the dial on Default and no level set on the
 * model, MikeDown picks the level for the job (`taskThinkingDefault`): Off
 * for the short edits (every rewrite variant, translate, suggest title,
 * suggest properties), none for the rest (explain, summarize), so the model
 * decides there. An explicit dial choice, or a level set on the model, wins
 * (`resolveThinkingLevel`).
 */

import * as l10n from '../shared/l10n';
import { isOpenAiReasoningModel } from './capabilityHeuristics';

export type AiThinkingLevel = 'off' | 'low' | 'medium' | 'high';

export interface AiThinkingChoice {
  level: AiThinkingLevel;
  label: string;
}

export interface AiThinkingOptions {
  /** The engine's locality is local (changes the Off mapping for `openai-compatible`). */
  local?: boolean;
}

type Json = Record<string, unknown>;

const TIERS: readonly AiThinkingLevel[] = ['low', 'medium', 'high'];
const LABELS: Record<AiThinkingLevel, string> = { off: l10n.mark('Off'), low: l10n.mark('Low'), medium: l10n.mark('Medium'), high: l10n.mark('High') };

function isObject(v: unknown): v is Json {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** The levels a kind can express, in order, with translated labels. Empty means no known mapping: hide the control. */
export function thinkingChoices(kind: string): AiThinkingChoice[] {
  switch (kind) {
    case 'openai':
    case 'openai-compatible':
    case 'ollama':
      return (['off', ...TIERS] as AiThinkingLevel[]).map((level) => ({ level, label: l10n.lookup(LABELS[level]) }));
    case 'lmstudio':
      return [{ level: 'off', label: l10n.lookup(LABELS.off) }, { level: 'medium', label: l10n.t('On') }];
    case 'anthropic':
      return TIERS.map((level) => ({ level, label: l10n.lookup(LABELS[level]) }));
    // `vscode.lm` takes no thinking fields, so the dial hides.
    case 'vscode-lm':
    default:
      return [];
  }
}

/**
 * The level a kind uses for `level`: the level itself when the kind has it,
 * else the nearest one (Off on Anthropic is Low, any tier on LM Studio is
 * On). Null for no level or a kind with no mapping.
 */
export function nearestThinkingLevel(kind: string, level: AiThinkingLevel | null): AiThinkingLevel | null {
  const choices = thinkingChoices(kind);
  if (!level || choices.length === 0) {return null;}
  if (choices.some((c) => c.level === level)) {return level;}
  return level === 'off' ? choices[0].level : (choices.find((c) => c.level !== 'off') ?? choices[0]).level;
}

/**
 * What a request is for, as far as its default thinking level goes: a
 * feature id (`rewrite`, `title`, `frontmatter`, `summary`) or a job that
 * shares one (`explain` and `translate` run under `rewrite`).
 */
export type AiThinkingJob = string;

/**
 * Short edits: thinking spends the budget and adds little, so "Default" sends Off.
 * `navigate` is the docs chat's page-picking call (a small JSON answer); the
 * `answer` call is not here, so the model thinks as it would.
 */
const SHORT_EDIT_JOBS: ReadonlySet<string> = new Set(['rewrite', 'translate', 'title', 'frontmatter', 'navigate', 'ghostText']);

/**
 * The level MikeDown picks for a job when the dial is on Default (Q6): Off
 * for the short edits and the docs chat's `navigate` hops, null (the model's
 * own) for everything else, the docs chat's `answer` call included.
 */
export function taskThinkingDefault(job: string | undefined): AiThinkingLevel | null {
  return job && SHORT_EDIT_JOBS.has(job) ? 'off' : null;
}

export interface ResolvedThinkingLevel {
  /** The level to send (already the kind's nearest), or null to send none. */
  level: AiThinkingLevel | null;
  /** True when `level` is the job's default rather than the user's choice. */
  auto: boolean;
}

/**
 * The level a request sends: the user's explicit choice (the dial) first,
 * then nothing when the model has its own level set (`configured`), then the
 * job's default (mapped to the kind's nearest: Off on Anthropic is Low).
 * The explicit level is sent as given (`thinkingLevelFor` already maps a
 * remembered one); one the kind cannot express sends nothing.
 */
export function resolveThinkingLevel(
  kind: string,
  explicit: AiThinkingLevel | null,
  configured: AiThinkingLevel | null,
  job: string | undefined,
  opts: { modelId?: string } = {},
): ResolvedThinkingLevel {
  if (explicit) {return { level: explicit, auto: false };}
  if (configured) {return { level: null, auto: false };}
  // An OpenAI model that does not reason rejects `reasoning_effort`: nothing to turn off.
  if (kind === 'openai' && opts.modelId !== undefined && !isOpenAiReasoningModel(opts.modelId, 'openai')) {return { level: null, auto: false };}
  const level = nearestThinkingLevel(kind, taskThinkingDefault(job));
  return { level, auto: level !== null };
}

/** The request fields for one level, or `{}` when the kind cannot express it. */
export function thinkingOverrides(kind: string, level: AiThinkingLevel, opts: AiThinkingOptions = {}): Json {
  if (!thinkingChoices(kind).some((c) => c.level === level)) {return {};}
  switch (kind) {
    case 'anthropic':
      return { thinking: { type: 'adaptive' }, output_config: { effort: level } };
    case 'openai-compatible':
      if (level === 'off' && opts.local) {return { chat_template_kwargs: { enable_thinking: false } };}
      return { reasoning_effort: level === 'off' ? 'none' : level };
    default:
      return { reasoning_effort: level === 'off' ? 'none' : level };
  }
}

/** The level `overrides` express for this kind, or null for "model default" (or a value the menu has no entry for). */
export function thinkingLevelFrom(kind: string, overrides: Json | undefined): AiThinkingLevel | null {
  if (!overrides || thinkingChoices(kind).length === 0) {return null;}
  if (kind === 'anthropic') {
    const effort = isObject(overrides.output_config) ? overrides.output_config.effort : undefined;
    return typeof effort === 'string' && (TIERS as readonly string[]).includes(effort) ? (effort as AiThinkingLevel) : null;
  }
  const kwargs = isObject(overrides.chat_template_kwargs) ? overrides.chat_template_kwargs : undefined;
  if (kwargs?.enable_thinking === false) {return 'off';}
  const effort = overrides.reasoning_effort;
  if (effort === 'none') {return 'off';}
  if (typeof effort !== 'string' || !(TIERS as readonly string[]).includes(effort)) {return null;}
  // LM Studio is on/off: any tier reads as On.
  return kind === 'lmstudio' ? 'medium' : (effort as AiThinkingLevel);
}

/** `overrides` without this kind's thinking fields; empty containers are dropped. */
function stripThinking(kind: string, overrides: Json): Json {
  const out: Json = { ...overrides };
  const dropNested = (key: string, inner: string) => {
    const current = out[key];
    if (!isObject(current)) {return;}
    const rest = { ...current };
    delete rest[inner];
    if (Object.keys(rest).length === 0) {delete out[key];} else {out[key] = rest;}
  };
  if (kind === 'anthropic') {
    delete out.thinking;
    dropNested('output_config', 'effort');
  } else {
    delete out.reasoning_effort;
    dropNested('chat_template_kwargs', 'enable_thinking');
  }
  return out;
}

function deepMerge(base: Json, patch: Json): Json {
  const out: Json = { ...base };
  for (const [key, value] of Object.entries(patch)) {
    const current = out[key];
    out[key] = isObject(current) && isObject(value) ? deepMerge(current, value) : value;
  }
  return out;
}

/**
 * `requestOverrides` with the thinking level set (null: model default).
 * Other keys, nested ones included, are kept. Undefined when nothing is left.
 */
export function withThinkingLevel(
  kind: string,
  overrides: Json | undefined,
  level: AiThinkingLevel | null,
  opts: AiThinkingOptions = {},
): Json | undefined {
  const base = stripThinking(kind, overrides ?? {});
  const next = level ? deepMerge(base, thinkingOverrides(kind, level, opts)) : base;
  return Object.keys(next).length > 0 ? next : undefined;
}

/**
 * Output tokens a thinking model may spend reasoning before it answers, by
 * level. A thinking model counts its reasoning against `max_tokens`, so an
 * answer budget alone can be used up before the first visible word. Sized
 * for local reasoning models (Qwen3 class), which often think 2,000 to
 * 4,000 tokens even on a one-paragraph edit. It is a ceiling, not a spend.
 */
export const THINKING_HEADROOM_TOKENS: Readonly<Record<AiThinkingLevel, number>> = { off: 0, low: 2048, medium: 4096, high: 8192 };

/** "Model default" (no level set): the model may think, at a level we cannot see. */
export const THINKING_DEFAULT_HEADROOM_TOKENS = THINKING_HEADROOM_TOKENS.medium;

/** The most `thinkingMaxTokens` raises a request to (a larger answer budget is kept as is). */
export const THINKING_MAX_TOKENS_CAP = 12288;

export interface ThinkingBudgetOptions {
  /** The model's context window, when known. */
  contextTokens?: number | null;
  /** Estimated prompt tokens; with `contextTokens`, the headroom never pushes past the window. */
  promptTokens?: number;
}

/**
 * The `max_tokens` to send for an answer budget of `answerTokens` on a model
 * that can think: the answer plus reasoning headroom for the effective level
 * (null: model default, counted as thinking). Off adds nothing. The raise is
 * capped at `THINKING_MAX_TOKENS_CAP` and at what is left of the context
 * window, and never goes below the answer budget.
 */
export function thinkingMaxTokens(answerTokens: number, level: AiThinkingLevel | null, opts: ThinkingBudgetOptions = {}): number {
  const headroom = level ? THINKING_HEADROOM_TOKENS[level] : THINKING_DEFAULT_HEADROOM_TOKENS;
  if (headroom <= 0) {return answerTokens;}
  let limit = THINKING_MAX_TOKENS_CAP;
  if (opts.contextTokens && opts.contextTokens > 0) {
    limit = Math.min(limit, opts.contextTokens - Math.ceil(opts.promptTokens ?? 0) - 256);
  }
  return Math.max(answerTokens, Math.min(answerTokens + headroom, limit));
}
