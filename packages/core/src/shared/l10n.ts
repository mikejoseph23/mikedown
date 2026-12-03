/**
 * Localization of the editor's own UI text.
 *
 * The English text is the key, as with `vscode.l10n.t`:
 *
 *   import * as l10n from './shared/l10n';
 *   button.title = l10n.t('Bold');
 *   status.textContent = l10n.t('{0} words', count);
 *   l10n.t({ message: 'Open', comment: ['Button that opens the linked file'] });
 *
 * Without a bundle every call returns its English text, so an unlocalized
 * host sees no change. A host turns a language on once, before it creates an
 * editor, with `setMikeDownStrings(bundle)` (or the `strings` editor option);
 * the bundles are `@mikedown/core/locales/<locale>.json`.
 *
 * Rules the extractor (`scripts/l10n-export.mjs`) relies on:
 *
 * - Always call through the namespace: `l10n.t(...)`, `l10n.mark(...)`.
 * - The message is a string literal (or literals joined with `+`). For text
 *   that is not a literal at the call site, tag the literal where it is
 *   written with `l10n.mark('...')` and translate it later with
 *   `l10n.lookup(text)`.
 * - Never call `l10n.t` while a module loads (a top-level constant, a static
 *   field): the bundle is not set yet and the English text would stick.
 *   `l10n.mark` is safe there.
 *
 * Pure: no DOM, no I/O. The bundle is one per page (module state), shared by
 * every editor on it.
 */

/** A bundle: English text (plus `/comment` when the call has one) to its translation. */
export type L10nBundle = Record<string, string | { message: string; comment?: string[] }>;

export type L10nArg = string | number | boolean | undefined | null;

export interface L10nMessage {
  message: string;
  args?: L10nArg[] | Record<string, L10nArg>;
  /** Context for the translator. Part of the key, so the same English can be translated two ways. */
  comment: string | string[];
}

let contents: L10nBundle | null = null;

/** Set the bundle (`null` or `undefined` goes back to English). */
export function config(options: { contents: L10nBundle | null | undefined }): void {
  contents = options.contents && Object.keys(options.contents).length > 0 ? options.contents : null;
}

/** Set the editor UI's language: a bundle from `@mikedown/core/locales/`, or `null` for English. */
export function setMikeDownStrings(strings: L10nBundle | null | undefined): void {
  config({ contents: strings });
}

/** True when a bundle is set. */
export function isLocalized(): boolean {
  return contents !== null;
}

function format(message: string, args: L10nArg[] | Record<string, L10nArg> | undefined): string {
  if (!args) {return message;}
  if (Array.isArray(args)) {
    if (args.length === 0) {return message;}
    return message.replace(/\{(\d+)\}/g, (match, index: string) => {
      const value = args[Number(index)];
      return value === undefined || value === null ? match : String(value);
    });
  }
  return message.replace(/\{([^{}]+)\}/g, (match, name: string) => {
    const value = args[name];
    return value === undefined || value === null ? match : String(value);
  });
}

function translate(message: string, comment?: string | string[]): string {
  if (!contents) {return message;}
  const key = comment === undefined ? message : `${message}/${Array.isArray(comment) ? comment.join('') : comment}`;
  const found = contents[key];
  if (typeof found === 'string') {return found;}
  if (found && typeof found.message === 'string') {return found.message;}
  return message;
}

/**
 * Translate a literal. `{0}`, `{1}` take the positional arguments; with one
 * object argument, `{name}` takes its properties.
 */
export function t(message: string, ...args: L10nArg[]): string;
export function t(message: string, args: Record<string, L10nArg>): string;
export function t(options: L10nMessage): string;
export function t(
  first: string | L10nMessage,
  ...rest: Array<L10nArg | Record<string, L10nArg>>
): string {
  if (typeof first !== 'string') {
    return format(translate(first.message, first.comment), first.args);
  }
  const only = rest[0];
  if (rest.length === 1 && only !== null && typeof only === 'object') {
    return format(translate(first), only);
  }
  return format(translate(first), rest as L10nArg[]);
}

/** Tag a literal for the extractor and return it unchanged. Translate it later with `lookup`. */
export function mark(message: string): string {
  return message;
}

/** Translate text that was tagged with `mark` where it was written. */
export function lookup(message: string, ...args: L10nArg[]): string {
  return format(translate(message), args);
}
