/**
 * Privacy copy for cloud engines: the four lines every surface shows (the
 * privacy card, the disclaimer, the consent dialogs), what each feature
 * sends, each provider's policy link, and the consent dialog text both hosts
 * render (VS Code's modal, Desktop's native dialog; Desktop has a Rust port
 * checked against `test/ai-fixtures/consent/`).
 *
 * No claims about any provider's training or retention: those are set by the
 * provider's terms and change. The copy says "may" and points at the policy.
 */

import * as l10n from '../shared/l10n';
import { getAiFeature } from './features';
import { hostOfUrl } from './locality';
import { isHostEngineKind } from './schema';
import { AI_ENGINE_PRESETS, type AiEnginePreset, type AiProviderPolicy } from './presets';
import type { AiConsentRecord, AiSendsScope } from './types';

/**
 * The four lines of the privacy card, in display order. Tagged with
 * `l10n.mark`: translate each line with `l10n.lookup` where it is shown.
 */
export const AI_CLOUD_PRIVACY = {
  leaves: l10n.mark('Text you ask about is sent over the internet to the provider and processed on their servers.'),
  terms: l10n.mark(
    "API traffic is covered by the provider's API terms, which differ from its consumer apps. " +
    'Whether it is retained or used for training is set by those terms and may change; read them before you decide.'),
  local: l10n.mark('A local engine keeps everything on this machine or your network.'),
  keys: l10n.mark("Your API key stays in this app's secure storage on this machine."),
} as const;

/**
 * The privacy card's lines for an engine built into the host (VS Code's
 * Copilot models, `vscode-lm`): no API key, and the text goes through the
 * host to GitHub's Copilot service under the user's Copilot plan. No claim
 * about how a plan handles it; the policy link says.
 */
export const AI_HOST_PRIVACY = {
  leaves: l10n.mark('Text you ask about goes through VS Code to GitHub’s Copilot service and is processed on GitHub’s servers, under your Copilot plan.'),
  terms: l10n.mark('Whether it is retained or used for training is set by your plan’s terms, which differ between individual and business plans and may change; read them before you decide.'),
  local: AI_CLOUD_PRIVACY.local,
  permission: l10n.mark('VS Code also asks for its own permission the first time MikeDown uses Copilot.'),
} as const;

/**
 * The sentence about the consent step, for the cloud privacy card: whether
 * the host asks before a cloud engine's first request (`hostAsks`: it has
 * `requestCloudConsent`) or sends without asking.
 */
export function aiConsentStepNote(hostAsks: boolean): string {
  return hostAsks
    ? l10n.t('MikeDown asks before a cloud engine\'s first request in each workspace or folder.')
    : l10n.t('Once allowed, this app sends requests to cloud engines without asking again.');
}

/** What a request of each scope sends, as the object of "sends …". Tagged with `l10n.mark`; `whatIsSent` translates. */
export const AI_SENDS_TEXT: Readonly<Record<AiSendsScope, string>> = {
  selection: l10n.mark('the selected text and the paragraph before and after it'),
  document: l10n.mark('the whole document, up to what fits the model'),
  documentAndTags: l10n.mark('the document, its frontmatter and the tag names used in this workspace'),
  // The base names follow in `whatIsSent`; without them this is all there is to say.
  docsBase: l10n.mark('pages from the documentation bases you turned on'),
  // What `ghostContext` sends. Names the feature because the dialog can pop up while the person is only typing.
  cursor: l10n.mark('the text around the cursor (a few paragraphs before it, the headings earlier in the document, and a short stretch after it) for Inline suggestions, again each time you pause'),
};

/** For a request whose feature is unknown. Tagged with `l10n.mark`; `whatIsSent` translates. */
export const AI_SENDS_FALLBACK = l10n.mark('the text you ask the AI about');

/** Most base names a consent sentence lists before it says "and N more". */
export const AI_SENDS_MAX_BASE_NAMES = 5;

/** `“Handbook”, “API docs” and “Notes”`: the names a `docsBase` request lists. Blank names are skipped and whitespace (newlines included) is collapsed, so a name cannot start a paragraph of its own. */
function listBaseNames(names: readonly string[]): string {
  const quoted = names.map((n) => n.replace(/\s+/g, ' ').trim()).filter(Boolean).map((n) => `\u201c${n}\u201d`);
  if (quoted.length <= AI_SENDS_MAX_BASE_NAMES) {
    return quoted.length > 1 ? l10n.t({ message: '{0} and {1}', args: [quoted.slice(0, -1).join(', '), quoted[quoted.length - 1]], comment: ['A list of documentation base names in quotes: the first names, then the last one'] }) : quoted.join('');
  }
  const more = quoted.length - AI_SENDS_MAX_BASE_NAMES;
  return l10n.t({ message: '{0} and {1} more', args: [quoted.slice(0, AI_SENDS_MAX_BASE_NAMES).join(', '), more], comment: ['A list of documentation base names in quotes, then how many more were not named'] });
}

/**
 * What a request sends, as the object of a sentence ("MikeDown sends …").
 * `sends` wins (whole-document Translate runs as the `rewrite` feature);
 * else the feature's own scope; else a generic phrase. For `docsBase`,
 * `baseNames` (the host's names for the bases the request would read from)
 * are spelled out: "pages from the documentation bases you turned on:
 * “Handbook” and “Notes”". Without names it is the bare phrase.
 */
export function whatIsSent(feature?: string, sends?: AiSendsScope, baseNames?: readonly string[]): string {
  const scope = sends ?? (feature ? getAiFeature(feature)?.sends : undefined);
  if (!scope) {return l10n.lookup(AI_SENDS_FALLBACK);}
  const text = l10n.lookup(AI_SENDS_TEXT[scope]);
  if (scope !== 'docsBase' || !baseNames) {return text;}
  const list = listBaseNames(baseNames);
  return list ? `${text}: ${list}` : text;
}

/** The policy of the cloud preset on `host` (an engine's base URL host), if one matches. */
export function aiProviderPolicyForHost(host: string | null | undefined, presets: readonly AiEnginePreset[] = AI_ENGINE_PRESETS): AiProviderPolicy | undefined {
  const h = host?.trim().toLowerCase();
  if (!h) {return undefined;}
  return presets.find((p) => p.family === 'cloud' && p.policy && hostOfUrl(p.baseUrl) === h)?.policy;
}

/**
 * The policy for an engine, matched by its base URL's host (engines do not
 * store a preset); a host kind with no address (`vscode-lm`) by its kind.
 */
export function aiProviderPolicy(engine: { baseUrl: string; kind?: string }, presets: readonly AiEnginePreset[] = AI_ENGINE_PRESETS): AiProviderPolicy | undefined {
  if (engine.kind && isHostEngineKind(engine.kind)) {
    return presets.find((p) => p.family === 'host' && p.kind === engine.kind && p.policy)?.policy;
  }
  return aiProviderPolicyForHost(hostOfUrl(engine.baseUrl), presets);
}

/** The service a host kind sends text to, for the consent dialog's `host` (no URL to show). */
const HOST_KIND_SERVICE: Readonly<Record<string, string>> = { 'vscode-lm': 'GitHub Copilot' };

/**
 * Where an engine sends text, as the consent dialog's `host`: the base URL's
 * host ("api.anthropic.com"), the URL itself when it has none, or the
 * service's name for a host kind ("GitHub Copilot" for `vscode-lm`).
 */
export function aiConsentHost(engine: { baseUrl: string; kind?: string }): string {
  const service = engine.kind ? HOST_KIND_SERVICE[engine.kind] : undefined;
  return service ?? hostOfUrl(engine.baseUrl) ?? engine.baseUrl;
}

/** Where a consent answer is remembered: VS Code says workspace, Desktop folder (or session without one). */
export type AiConsentScopeWord = 'workspace' | 'folder' | 'session';

export interface AiConsentTextInput {
  engineName: string;
  /** The engine's kind; a host kind (`vscode-lm`) reads as a service built into VS Code, not an address. */
  kind?: string;
  /** The engine's host ("api.anthropic.com"), or its base URL when it has none. */
  host: string;
  feature?: string;
  sends?: AiSendsScope;
  /** Names of the bases a `docsBase` request reads from, as the host knows them (never from the webview). */
  baseNames?: readonly string[];
  scopeWord: AiConsentScopeWord;
  /** The provider's policy (see `aiProviderPolicyForHost`). */
  policy?: AiProviderPolicy | null;
  /**
   * Spell the policy link out in the body, for a dialog that can neither
   * link nor spare a button for it (Desktop's native dialog). VS Code's modal
   * has a "Read the provider's policy" button instead.
   */
  policyLine?: boolean;
}

export interface AiConsentText {
  title: string;
  /** Paragraphs separated by a blank line. */
  body: string;
  /** Remembered for the workspace or folder (for the session without one). */
  allow: string;
  /** This request only; nothing is remembered and the next request asks again. */
  allowOnce: string;
  /** Declines; the host does not ask about this engine again until it restarts. */
  deny: string;
  /** The policy button's label, when there is a policy and the body does not spell it out. */
  readPolicy?: string;
}

/** The consent dialog's words, the single source for both hosts. */
export function aiConsentText(input: AiConsentTextInput): AiConsentText {
  const { engineName: name, host, scopeWord, policy } = input;
  const sends = whatIsSent(input.feature, input.sends, input.baseNames);
  // A host kind has no address: "GitHub Copilot is a cloud engine at GitHub Copilot" would read oddly.
  const terms = l10n.lookup(AI_CLOUD_PRIVACY.terms);
  const paragraphs = input.kind && isHostEngineKind(input.kind)
    ? [
      l10n.t(
        '{0} is a cloud service built into VS Code. If you allow it, this request sends {1}. ' +
          'It goes through VS Code over the internet and is processed on the service\'s servers.',
        name === host ? name : `${name} (${host})`, sends,
      ) + ` ${l10n.lookup(AI_HOST_PRIVACY.permission)}`,
      l10n.lookup(AI_HOST_PRIVACY.terms),
    ]
    : [
      l10n.t(
        '{0} is a cloud engine at {1}. If you allow it, this request sends {2}. ' +
          'It goes over the internet and is processed on the provider\'s servers.',
        name, host, sends,
      ),
      policy?.note ? `${terms} ${l10n.lookup(policy.note)}` : terms,
    ];
  if (policy && input.policyLine) {paragraphs.push(`${l10n.lookup(policy.label)}: ${policy.url}`);}
  const allow = scopeWord === 'session'
    ? l10n.t('Allow for this session')
    : scopeWord === 'folder' ? l10n.t('Allow for this folder') : l10n.t('Allow for this workspace');
  paragraphs.push(scopeWord === 'session'
    ? l10n.t('You can use a local engine instead. {0} lasts until you quit MikeDown.', allow)
    : l10n.t('You can use a local engine instead. {0} is remembered; you can change it in AI settings \u2192 Cloud consents.', allow));
  return {
    title: l10n.t('Send text to {0}?', name),
    body: paragraphs.join('\n\n'),
    allow,
    allowOnce: l10n.t('Allow once'),
    deny: l10n.t('Don\'t allow'),
    ...(policy && !input.policyLine ? { readPolicy: l10n.t('Read the provider\'s policy') } : {}),
  };
}

/** Shown in the Cloud consents list when there is nothing stored. Tagged with `l10n.mark`: show it with `l10n.lookup`. */
export const AI_NO_CONSENTS_TEXT = l10n.mark('No cloud engine has been allowed here.');

/** How each answer reads in the Cloud consents list. */
const CONSENT_ANSWER_TEXT: Readonly<Record<AiConsentRecord['answer'], string>> = {
  allow: l10n.mark('Allowed'),
  never: l10n.mark('Not allowed'),
  deny: l10n.mark('Not allowed until restart'),
};

/**
 * One line of the Cloud consents list, without the Forget button:
 * "Anthropic · this workspace · Allowed". A stored "never" (older versions)
 * reads "Not allowed"; this session's "Don't allow", "Not allowed until restart".
 */
export function aiConsentSummary(record: Pick<AiConsentRecord, 'answer' | 'scope'>, engineName: string): string {
  const where = record.scope === 'folder' ? l10n.t('this folder') : l10n.t('this workspace');
  const answer = CONSENT_ANSWER_TEXT[record.answer];
  return `${engineName} \u00b7 ${where} \u00b7 ${answer ? l10n.lookup(answer) : l10n.t('Not allowed')}`;
}
