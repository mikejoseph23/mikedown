/**
 * "Add engine" presets. A preset only fills the new engine's name, kind, base
 * URL, key variable and key file; everything else is the user's. Presets also
 * drive the Express engine form: which family a card sits in, the caption
 * under it, where to get a key, and which fetched models count as Popular.
 *
 * No model ids here: they go stale, and the endpoint is the source of truth.
 * Popular rules are patterns matched against whatever the endpoint lists.
 */

import * as l10n from '../shared/l10n';
import type { AiApiKeyFile, AiEngineKind } from './types';

/**
 * Where a preset runs: your own server, a cloud API you paste a key for, or
 * a model API built into the host (`host`: VS Code's GitHub Copilot models,
 * no address and no key; shown only where the host reports it).
 */
export type AiPresetFamily = 'local' | 'cloud' | 'host';

/**
 * One Popular slot: the newest fetched id that matches `match` (and not
 * `exclude`). An id `prefer` matches (an alias such as `-latest`) wins;
 * otherwise "newest" compares the version numbers in the id, then a date
 * stamp.
 */
export interface AiPopularRule {
  /** Short family name, for the picker's tooltip ("Sonnet"). */
  label: string;
  match: RegExp;
  exclude?: RegExp;
  prefer?: RegExp;
}

export interface AiEnginePreset {
  id: string;
  name: string;
  kind: AiEngineKind;
  baseUrl: string;
  apiKeyEnv?: string;
  apiKeyFile?: AiApiKeyFile;
  /** Whether the endpoint expects a key at all (LM Studio accepts any). */
  needsKey: boolean;
  family: AiPresetFamily;
  /** The quick-start card's one-line caption. */
  caption: string;
  /** Under the API key field: where to get one, or whether one is needed. A link to `keyUrl` when it has one. */
  keyHint: string;
  /** Cloud presets: the provider's page that creates API keys, opened through the host's `openLink`. */
  keyUrl?: string;
  /** Cloud presets: the Popular group, in order. The first rule that matches is the auto-picked default. */
  popular?: readonly AiPopularRule[];
  /**
   * Local presets: the path (from the server root, without `/v1`) that local
   * server detection GETs when it is not `{baseUrl}/models`. The native lists
   * answer without a key.
   */
  detectPath?: string;
  /** Cloud and host presets: the provider's own page on how API data is used (see `privacy.ts`). */
  policy?: AiProviderPolicy;
  /**
   * Cloud presets: the provider's official API pricing page, linked as
   * "Pricing" beside the key link. Only the link: prices change, so no
   * figure is stated in code. URLs checked 2026-10-29.
   */
  pricingUrl?: string;
  /**
   * Local presets: the official download or install page, for a server that
   * is not running yet ("Install", then Look again). URLs checked 2026-10-29.
   */
  installUrl?: string;
}

/**
 * A provider's official privacy or API data-use page. Only the link: what a
 * provider does with the text is set by its terms, which change, so no claim
 * about training or retention is made in code. URLs checked 2026-10-29.
 */
export interface AiProviderPolicy {
  /** Link text ("Anthropic privacy and data use"). */
  label: string;
  url: string;
  /** One extra neutral sentence, for a provider that passes requests on (OpenRouter). */
  note?: string;
}

export interface AiPresetFamilyInfo {
  family: AiPresetFamily;
  /** Group heading over the quick-start cards. */
  label: string;
  /** The "two ways to connect" line for this family. */
  explainer: string;
}

/**
 * The two quick-start groups, in display order, with the "two ways to
 * connect" copy. The `host` family is not in this list: it shows only on a
 * host whose `detectHostEngines` reports a model (`AI_HOST_PRESET_FAMILY`).
 */
export const AI_PRESET_FAMILIES: readonly AiPresetFamilyInfo[] = [
  {
    family: 'local',
    label: l10n.mark('Run on this machine'),
    explainer: l10n.mark('Your own model server, on this computer or your network. Text never leaves it.'),
  },
  {
    family: 'cloud',
    label: l10n.mark('Cloud API key'),
    explainer: l10n.mark('Paste a key from the provider. It bills your account for what you use.'),
  },
];

/** The `host` group (VS Code's built-in models), for the hosts that report one through `detectHostEngines`. */
export const AI_HOST_PRESET_FAMILY: AiPresetFamilyInfo = {
  family: 'host',
  label: l10n.mark('Built into VS Code'),
  explainer: l10n.mark('A model VS Code already offers through your GitHub Copilot plan. No key to paste; text goes to GitHub’s Copilot service.'),
};

/** Version numbers come before a dated suffix, so `-20250514` never outranks `-4-5`. */
const anthropicFamily = (word: string, label: string): AiPopularRule => ({ label, match: new RegExp(`^claude-${word}-\\d`) });

export const AI_ENGINE_PRESETS: readonly AiEnginePreset[] = [
  {
    id: 'omlx',
    name: 'oMLX',
    kind: 'openai-compatible',
    baseUrl: 'http://127.0.0.1:8000/v1',
    apiKeyEnv: 'OMLX_API_KEY',
    apiKeyFile: { path: '~/.omlx/settings.json', jsonPath: 'auth.api_key' },
    needsKey: true,
    family: 'local',
    caption: l10n.mark('MLX models on Apple silicon'),
    keyHint: l10n.mark('oMLX keeps its key in ~/.omlx/settings.json, which is read automatically.'),
    installUrl: 'https://omlx.ai',
  },
  {
    id: 'lmstudio',
    name: 'LM Studio',
    kind: 'lmstudio',
    baseUrl: 'http://127.0.0.1:1234/v1',
    needsKey: false,
    family: 'local',
    caption: l10n.mark('The LM Studio app’s local server'),
    keyHint: l10n.mark('Only needed if you turned on authentication in LM Studio.'),
    installUrl: 'https://lmstudio.ai/download',
    detectPath: '/api/v0/models',
  },
  {
    id: 'ollama',
    name: 'Ollama',
    kind: 'ollama',
    baseUrl: 'http://127.0.0.1:11434/v1',
    needsKey: false,
    family: 'local',
    caption: l10n.mark('Models pulled with ollama'),
    keyHint: l10n.mark('Ollama needs no key.'),
    installUrl: 'https://ollama.com/download',
    detectPath: '/api/tags',
  },
  {
    id: 'llamacpp',
    name: 'llama.cpp server',
    kind: 'openai-compatible',
    baseUrl: 'http://127.0.0.1:8080/v1',
    needsKey: false,
    family: 'local',
    caption: l10n.mark('llama-server with a GGUF model'),
    keyHint: l10n.mark('Only needed if you started llama-server with --api-key.'),
    installUrl: 'https://github.com/ggml-org/llama.cpp/blob/master/docs/install.md',
  },
  {
    id: 'vllm',
    name: 'vLLM',
    kind: 'openai-compatible',
    baseUrl: 'http://127.0.0.1:8000/v1',
    apiKeyEnv: 'VLLM_API_KEY',
    needsKey: false,
    family: 'local',
    caption: l10n.mark('vllm serve on a GPU box'),
    keyHint: l10n.mark('Only needed if you started vLLM with --api-key.'),
    installUrl: 'https://docs.vllm.ai/en/latest/getting_started/installation/',
  },
  {
    id: 'custom',
    name: 'Custom OpenAI-compatible',
    kind: 'openai-compatible',
    baseUrl: 'http://127.0.0.1:8000/v1',
    needsKey: false,
    family: 'local',
    caption: l10n.mark('Any server that speaks the OpenAI API'),
    keyHint: l10n.mark('Leave blank if the server has no auth.'),
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    kind: 'anthropic',
    baseUrl: 'https://api.anthropic.com',
    apiKeyEnv: 'ANTHROPIC_API_KEY',
    needsKey: true,
    family: 'cloud',
    caption: l10n.mark('Claude models, API key from Anthropic'),
    keyHint: l10n.mark('Get an API key in the Claude Console'),
    keyUrl: 'https://platform.claude.com/settings/keys',
    pricingUrl: 'https://platform.claude.com/docs/en/about-claude/pricing',
    policy: { label: l10n.mark('Anthropic privacy and data use'), url: 'https://privacy.claude.com/en/collections/10663361-commercial-customers' },
    popular: [anthropicFamily('sonnet', 'Sonnet'), anthropicFamily('opus', 'Opus'), anthropicFamily('haiku', 'Haiku')],
  },
  {
    id: 'openai',
    name: 'OpenAI',
    kind: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    apiKeyEnv: 'OPENAI_API_KEY',
    needsKey: true,
    family: 'cloud',
    caption: l10n.mark('GPT models, API key from OpenAI'),
    keyHint: l10n.mark('Get an API key on the OpenAI platform'),
    keyUrl: 'https://platform.openai.com/api-keys',
    pricingUrl: 'https://developers.openai.com/api/docs/pricing',
    policy: { label: l10n.mark('OpenAI API data controls'), url: 'https://developers.openai.com/api/docs/guides/your-data' },
    popular: [
      { label: 'Flagship', match: /^gpt-\d+(\.\d+)?$/ },
      { label: 'Mini', match: /^gpt-\d+(\.\d+)?-mini$/ },
    ],
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    kind: 'openai-compatible',
    baseUrl: 'https://openrouter.ai/api/v1',
    apiKeyEnv: 'OPENROUTER_API_KEY',
    needsKey: true,
    family: 'cloud',
    caption: l10n.mark('Models from many providers with one key'),
    keyHint: l10n.mark('Get an API key on OpenRouter'),
    keyUrl: 'https://openrouter.ai/keys',
    pricingUrl: 'https://openrouter.ai/pricing',
    policy: {
      label: l10n.mark('OpenRouter privacy policy'),
      url: 'https://openrouter.ai/privacy',
      note: l10n.mark('OpenRouter passes each request on to the provider that serves the model, whose own terms apply as well.'),
    },
    popular: [
      { label: 'Claude Sonnet', match: /^anthropic\/claude-sonnet-\d/ },
      { label: 'GPT', match: /^openai\/gpt-\d+(\.\d+)?$/ },
      { label: 'Gemini Pro', match: /^google\/gemini-\d+(\.\d+)?-pro$/ },
      { label: 'Gemini Flash', match: /^google\/gemini-\d+(\.\d+)?-flash$/ },
    ],
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    kind: 'openai-compatible',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    apiKeyEnv: 'GEMINI_API_KEY',
    needsKey: true,
    family: 'cloud',
    caption: l10n.mark('Gemini models, API key from Google AI Studio'),
    keyHint: l10n.mark('Get an API key in Google AI Studio'),
    keyUrl: 'https://aistudio.google.com/apikey',
    pricingUrl: 'https://ai.google.dev/gemini-api/docs/pricing',
    policy: { label: l10n.mark('Gemini API terms and data use'), url: 'https://ai.google.dev/gemini-api/terms' },
    popular: [
      { label: 'Flash', match: /(^|\/)gemini-\d+(\.\d+)?-flash$/ },
      { label: 'Pro', match: /(^|\/)gemini-\d+(\.\d+)?-pro$/ },
      { label: 'Flash-Lite', match: /(^|\/)gemini-\d+(\.\d+)?-flash-lite$/ },
    ],
  },
  {
    id: 'groq',
    name: 'Groq',
    kind: 'openai-compatible',
    baseUrl: 'https://api.groq.com/openai/v1',
    apiKeyEnv: 'GROQ_API_KEY',
    needsKey: true,
    family: 'cloud',
    caption: l10n.mark('Fast open models such as Llama and Qwen'),
    keyHint: l10n.mark('Get an API key in the Groq console'),
    keyUrl: 'https://console.groq.com/keys',
    pricingUrl: 'https://console.groq.com/docs/models',
    policy: { label: l10n.mark('Groq: your data in GroqCloud'), url: 'https://console.groq.com/docs/your-data' },
    popular: [
      { label: 'GPT-OSS', match: /^openai\/gpt-oss-\d+b$/ },
      { label: 'Llama', match: /^(meta-llama\/)?llama-\d/, exclude: /guard|prompt/ },
      { label: 'Qwen', match: /^qwen\/qwen\d/ },
    ],
  },
  {
    id: 'mistral',
    name: 'Mistral',
    kind: 'openai-compatible',
    baseUrl: 'https://api.mistral.ai/v1',
    apiKeyEnv: 'MISTRAL_API_KEY',
    needsKey: true,
    family: 'cloud',
    caption: l10n.mark('Mistral models, API key from Mistral'),
    keyHint: l10n.mark('Get an API key in the Mistral console'),
    keyUrl: 'https://console.mistral.ai/api-keys',
    pricingUrl: 'https://mistral.ai/pricing',
    policy: { label: l10n.mark('Mistral AI privacy policy'), url: 'https://legal.mistral.ai/terms/privacy-policy/' },
    popular: [
      { label: 'Medium', match: /^mistral-medium-/, prefer: /-latest$/ },
      { label: 'Large', match: /^mistral-large-/, prefer: /-latest$/ },
      { label: 'Small', match: /^mistral-small-/, prefer: /-latest$/ },
    ],
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    kind: 'openai-compatible',
    baseUrl: 'https://api.deepseek.com/v1',
    apiKeyEnv: 'DEEPSEEK_API_KEY',
    needsKey: true,
    family: 'cloud',
    caption: l10n.mark('DeepSeek chat and reasoning models'),
    keyHint: l10n.mark('Get an API key on the DeepSeek platform'),
    keyUrl: 'https://platform.deepseek.com/api_keys',
    pricingUrl: 'https://api-docs.deepseek.com/quick_start/pricing',
    policy: { label: l10n.mark('DeepSeek privacy policy'), url: 'https://cdn.deepseek.com/policies/en-US/deepseek-privacy-policy.html' },
    popular: [
      { label: 'Chat', match: /^deepseek-chat/ },
      { label: 'Reasoner', match: /^deepseek-reasoner/ },
    ],
  },
  {
    id: 'vscodelm',
    name: 'GitHub Copilot',
    kind: 'vscode-lm',
    baseUrl: '',
    needsKey: false,
    family: 'host',
    caption: l10n.mark('Copilot’s models in VS Code, no key needed'),
    keyHint: l10n.mark('No key: VS Code signs in to GitHub Copilot for you. Needs a Copilot plan and the GitHub Copilot Chat extension.'),
    pricingUrl: 'https://github.com/features/copilot/plans',
    policy: {
      label: l10n.mark('GitHub Copilot Trust Center'),
      url: 'https://copilot.github.trust.page/',
      note: l10n.mark('Text goes to GitHub’s Copilot service under your Copilot plan; individual and business plans handle data differently.'),
    },
  },
];

function urlKey(url: string): string {
  return url.trim().toLowerCase().replace(/\/+$/, '');
}

/**
 * The preset a saved engine most likely came from (engines do not store
 * one): same kind and address, then the same key variable as a tiebreak
 * (oMLX and vLLM share port 8000); else, for a cloud address, the preset on
 * the same host; else the one preset of a dedicated kind. Undefined when
 * nothing fits (a hand-made OpenAI-compatible engine).
 */
export function presetForEngine(
  engine: { kind: string; baseUrl: string; apiKeyEnv?: string },
  presets: readonly AiEnginePreset[] = AI_ENGINE_PRESETS,
): AiEnginePreset | undefined {
  const sameKind = presets.filter((p) => p.kind === engine.kind);
  const exact = sameKind.filter((p) => urlKey(p.baseUrl) === urlKey(engine.baseUrl));
  if (exact.length > 0) {
    return exact.find((p) => p.apiKeyEnv && p.apiKeyEnv === engine.apiKeyEnv)
      ?? exact.find((p) => !p.apiKeyEnv && !engine.apiKeyEnv)
      ?? exact[0];
  }
  let host = '';
  try { host = new URL(engine.baseUrl.trim()).hostname.toLowerCase(); } catch { /* not a URL yet */ }
  if (host) {
    const sameHost = sameKind.find((p) => p.family === 'cloud' && new URL(p.baseUrl).hostname.toLowerCase() === host);
    if (sameHost) {return sameHost;}
  }
  return engine.kind !== 'openai-compatible' && sameKind.length === 1 ? sameKind[0] : undefined;
}

/** Local server detection waits this long for each address. */
export const AI_LOCAL_DETECT_TIMEOUT_MS = 1500;

/** What `detectLocalServers` is asked about: every local preset but Custom, at its default address. */
export function localDetectCandidates(presets: readonly AiEnginePreset[] = AI_ENGINE_PRESETS): { presetId: string; baseUrl: string }[] {
  return presets.filter((p) => p.family === 'local' && p.id !== 'custom').map((p) => ({ presetId: p.id, baseUrl: p.baseUrl }));
}
