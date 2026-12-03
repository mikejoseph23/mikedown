/**
 * Approved user-facing copy for the "A note from Mike" support appeal
 * (review-appeal-planning.md M1, approved by Mike 2026-09-26 — see
 * `review-appeal-copy.md` for rationale and the sign-off note). This is the
 * single source of that copy: `src/supportPrompt.ts` sends `CARD_COPY`
 * verbatim inside every `showSupportCard` message so the webview never
 * hardcodes a support-appeal string, and reuses `SHARE_MESSAGE` /
 * `FALLBACK_NOTICE_TEXT` for the clipboard write and the `mikedown.support`
 * fallback notice respectively.
 *
 * Host-only: the webview gets this copy through the message payload, never
 * by import. Every string goes through `vscode.l10n.t` when it is read (the
 * objects use getters, the single strings are functions), never while the
 * module loads, so the copy follows VS Code's display language.
 */
import * as vscode from 'vscode';

/** Card button labels, keyed by the `supportAction` they post. */
export const BUTTON_LABELS: {
  readonly review: string;
  readonly share: string;
  readonly feedback: string;
  readonly later: string;
  readonly never: string;
} = {
  get review() { return vscode.l10n.t('Leave a review'); },
  get share() { return vscode.l10n.t('Tell a colleague'); },
  get feedback() { return vscode.l10n.t('Open an issue'); },
  get later() { return vscode.l10n.t('Maybe later'); },
  get never() { return vscode.l10n.t("Don't ask again"); },
};

/** Shape of the `copy` payload sent inside `{ type: 'showSupportCard', reason, copy }`. */
export interface SupportCardCopy {
  title: string;
  body: string;
  avatar: { kind: 'initial'; text: string };
  buttons: typeof BUTTON_LABELS;
  copiedConfirmation: string;
  /** Accessible name and tooltip of the card's corner × button. */
  closeLabel: string;
}

export const CARD_COPY: SupportCardCopy = {
  get title() { return vscode.l10n.t('A note from Mike'); },
  get body() {
    return vscode.l10n.t("Hi there! Thanks for downloading my markdown editor. I built MikeDown for myself because I wanted more of a word processor inside VS Code, instead of the split pane preview I'd used for years. Version 1 was half-decent. Since then I've kept adding features and fixing bugs, and I find it more useful than ever. Thanks too to everyone who has sent in feature requests.") +
      '\n\n' +
      vscode.l10n.t("Problem is, the marketplace is crowded and it's hard to get noticed. I have a few hundred installs and only a handful of reviews, and reviews are what get an extension noticed. If you've found this extension useful, please help others find me by leaving me a review. If you have any ideas for new features or find any issues, feel free to contact me via GitHub!") +
      '\n\n' +
      '- Mike';
  },
  avatar: { kind: 'initial', text: 'M' },
  buttons: BUTTON_LABELS,
  get copiedConfirmation() { return vscode.l10n.t('Copied. Paste it anywhere.'); },
  get closeLabel() { return vscode.l10n.t('Close'); },
};

/** Written to the clipboard by the `share` ("Tell a colleague") action — a neutral line, not Mike's voice (Q7). */
export function shareMessage(): string {
  return vscode.l10n.t(
    'Check out MikeDown, a WYSIWYG markdown editor for VS Code: {0}',
    'https://marketplace.visualstudio.com/items?itemName=interapp.mikedown-editor',
  );
}

/** `mikedown.support` fallback notice text when no MikeDown editor is open — the only native notice left (Q2). */
export function fallbackNoticeText(): string {
  return vscode.l10n.t('Open a markdown file in MikeDown to see how you can support the project.');
}

/**
 * Persistent entry point labels (review-appeal-copy.md section 6, M6). Sent
 * to the webview as `supportEntryCopy` inside every `settings` broadcast, so
 * the sidebar footer link, its dismiss button, the Appearance checkbox and
 * the About tab section never hardcode these strings.
 */
export interface SupportEntryCopy {
  /** Sidebar footer link label. */
  sidebarLink: string;
  /** Sidebar footer × button `aria-label` and tooltip. */
  dismissLabel: string;
  /** Brief `role="status"` text shown in the footer after dismissing. */
  dismissConfirmation: string;
  /** Settings Appearance checkbox label for `mikedown.support.showSidebarLink`. */
  settingsCheckbox: string;
  /** Settings About tab section heading. */
  aboutHeading: string;
  /** Settings About tab one line lead in. */
  aboutLeadIn: string;
  /** Settings About tab button label (opens the card). */
  aboutButton: string;
}

export const ENTRY_COPY: SupportEntryCopy = {
  get sidebarLink() { return '♥ ' + vscode.l10n.t('Support MikeDown'); },
  get dismissLabel() { return vscode.l10n.t('Hide this link'); },
  get dismissConfirmation() { return vscode.l10n.t('Hidden. You can bring it back in Settings, Appearance.'); },
  get settingsCheckbox() { return vscode.l10n.t('Show Support MikeDown link in sidebar'); },
  get aboutHeading() { return vscode.l10n.t('Support MikeDown'); },
  get aboutLeadIn() { return vscode.l10n.t('MikeDown is made by one person. A review or a word to a colleague goes a long way.'); },
  get aboutButton() { return '♥ ' + vscode.l10n.t('Support MikeDown'); },
};
