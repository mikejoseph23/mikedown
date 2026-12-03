/**
 * Remembered AI choices (D10): the recent translate languages, the last
 * reading level and the thinking level. `localStorage` behind try/catch,
 * like the emoji picker's recents; storage may be missing or throw in a
 * webview sandbox, so every read has a default and every write is best
 * effort. Never a `mikedown.*` setting (D3).
 *
 * The thinking level is one value, set from the AI menu's Thinking row or
 * the popover's dial, and sent with every request until changed (null is
 * "Default": MikeDown picks per task, see `resolveThinkingLevel`). A kind that cannot express
 * it gets its nearest level (`thinkingLevelFor`).
 */

import { getAiAudience, type AiAudience } from './ai/prompts/rewrite';
import { nearestThinkingLevel, type AiThinkingLevel } from './ai/thinking';
import * as l10n from './shared/l10n';

const LANGUAGES_KEY = 'mikedown.ai.recentLanguages';
const AUDIENCE_KEY = 'mikedown.ai.audience';
const THINKING_KEY = 'mikedown.ai.thinking';

/** Recent languages shown above the fixed list. */
export const MAX_RECENT_LANGUAGES = 3;

/** Longest language name kept (it is free text from "Other…"). */
const LANGUAGE_MAX_CHARS = 60;

/** The fixed translate list, in menu order (D17). */
// Tagged for translation of the menu rows only: the English name is what is
// remembered and what the prompt asks for, so translate at display (`l10n.lookup`).
export const AI_TRANSLATE_LANGUAGES: readonly string[] = [
  l10n.mark('English'), l10n.mark('Spanish'), l10n.mark('French'), l10n.mark('German'), l10n.mark('Portuguese'), l10n.mark('Italian'),
  l10n.mark('Dutch'), l10n.mark('Japanese'), l10n.mark('Chinese (Simplified)'), l10n.mark('Korean'), l10n.mark('Arabic'), l10n.mark('Hindi'),
];

const sameLanguage = (a: string, b: string): boolean => a.toLocaleLowerCase() === b.toLocaleLowerCase();

/** A typed language name, trimmed to one line; empty when there is nothing to keep. */
function cleanLanguage(language: string): string {
  return language.replace(/\s+/g, ' ').trim().slice(0, LANGUAGE_MAX_CHARS);
}

/** The recent languages, newest first, at most `MAX_RECENT_LANGUAGES`. */
export function loadRecentLanguages(): string[] {
  try {
    const raw = localStorage.getItem(LANGUAGES_KEY);
    if (!raw) {return [];}
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {return [];}
    const out: string[] = [];
    for (const item of parsed) {
      if (typeof item !== 'string') {continue;}
      const lang = cleanLanguage(item);
      if (lang && !out.some((l) => sameLanguage(l, lang))) {out.push(lang);}
      if (out.length >= MAX_RECENT_LANGUAGES) {break;}
    }
    return out;
  } catch {
    return [];
  }
}

/** Put a language at the top of the recents, stored as typed. */
export function rememberLanguage(language: string): void {
  const lang = cleanLanguage(language);
  if (!lang) {return;}
  try {
    const next = [lang, ...loadRecentLanguages().filter((l) => !sameLanguage(l, lang))].slice(0, MAX_RECENT_LANGUAGES);
    localStorage.setItem(LANGUAGES_KEY, JSON.stringify(next));
  } catch {
    // Storage refused (sandboxed webview, private mode): the choice is not remembered.
  }
}

/** The language picker's rows: recents first, then the fixed list without them. */
export function translateLanguageChoices(recents: string[] = loadRecentLanguages()): { recents: string[]; languages: string[] } {
  return {
    recents,
    languages: AI_TRANSLATE_LANGUAGES.filter((l) => !recents.some((r) => sameLanguage(r, l))),
  };
}

/** The last reading level chosen, or null. */
export function loadAudience(): AiAudience | null {
  try {
    const raw = localStorage.getItem(AUDIENCE_KEY);
    return raw && getAiAudience(raw) ? (raw as AiAudience) : null;
  } catch {
    return null;
  }
}

export function rememberAudience(audience: AiAudience): void {
  if (!getAiAudience(audience)) {return;}
  try {
    localStorage.setItem(AUDIENCE_KEY, audience);
  } catch {
    // Storage refused: the choice is not remembered.
  }
}

const THINKING_LEVELS: readonly AiThinkingLevel[] = ['off', 'low', 'medium', 'high'];

/** The remembered thinking level, or null for "Default" (MikeDown picks per task). */
export function loadThinkingLevel(): AiThinkingLevel | null {
  try {
    const raw = localStorage.getItem(THINKING_KEY);
    return raw && (THINKING_LEVELS as readonly string[]).includes(raw) ? (raw as AiThinkingLevel) : null;
  } catch {
    return null;
  }
}

/** Remember a thinking level; null goes back to "Default". */
export function rememberThinkingLevel(level: AiThinkingLevel | null): void {
  try {
    if (level) {localStorage.setItem(THINKING_KEY, level);} else {localStorage.removeItem(THINKING_KEY);}
  } catch {
    // Storage refused: the choice is not remembered.
  }
}

/**
 * The remembered level for a request to this kind: the level itself when
 * the kind has it, else the nearest one (Off on Anthropic is Low, any tier
 * on LM Studio is On). Null for "Default" or a kind with no mapping.
 */
export function thinkingLevelFor(kind: string): AiThinkingLevel | null {
  return nearestThinkingLevel(kind, loadThinkingLevel());
}
