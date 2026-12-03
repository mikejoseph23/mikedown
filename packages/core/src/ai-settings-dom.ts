/**
 * Small DOM builders shared by the AI settings tab (`ai-settings.ts`), the
 * AI Engines page (`ai-engines-page.ts`) and the Express engine form
 * (`ai-engine-form.ts`): inline icons, kind glyphs, buttons, switches, notes,
 * the status dot and locality pills, and a rebuild helper that keeps
 * keyboard focus.
 *
 * Modal UI only: nothing here touches the editor document or its DOM.
 */

import { AI_CLOUD_PRIVACY, AI_HOST_PRIVACY, aiConsentStepNote } from './ai';
import type { AiEngineConfig, AiEngineStatus, AiProviderPolicy, AiSettings } from './ai';
import { engineLocalityInfo } from './ai-settings-model';
import * as l10n from './shared/l10n';

// ── Icons (inline, currentColor) ────────────────────────────────────────────

const svg = (body: string, size = 14, extra = '') =>
  `<svg width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"${extra}>${body}</svg>`;

export const ICONS = {
  starOff: svg('<path d="M8 1.9l1.86 3.77 4.16.6-3.01 2.94.71 4.14L8 11.4l-3.72 1.95.71-4.14L1.98 6.27l4.16-.6z"/>'),
  starOn: svg('<path d="M8 1.9l1.86 3.77 4.16.6-3.01 2.94.71 4.14L8 11.4l-3.72 1.95.71-4.14L1.98 6.27l4.16-.6z" fill="currentColor"/>'),
  trash: svg('<path d="M2.5 4h11M6.5 4V2.5h3V4M4 4l.7 9.5h6.6L12 4M6.6 6.5v4.5M9.4 6.5v4.5"/>'),
  chevron: svg('<path d="M6 4l4 4-4 4"/>', 12),
  plus: svg('<path d="M8 3v10M3 8h10"/>', 12),
  local: svg('<path d="M2.5 7.5L8 3l5.5 4.5M4 6.5V13h8V6.5"/>', 11),
  cloud: svg('<path d="M4.5 12.5h7a2.75 2.75 0 0 0 .3-5.48A4 4 0 0 0 4.1 7.6 2.5 2.5 0 0 0 4.5 12.5z"/>', 11),
  warn: svg('<path d="M8 2.2l6.2 11H1.8z"/><path d="M8 6.5v3M8 11.4v.1"/>', 12),
  info: svg('<circle cx="8" cy="8" r="6"/><path d="M8 7.2v3.8M8 5v.1"/>', 12),
  check: svg('<path d="M3.5 8.5l3 3 6-7"/>', 12),
  braces: svg('<path d="M6 2.5c-1.5 0-2 .7-2 2v1.6c0 .9-.5 1.4-1.4 1.9.9.5 1.4 1 1.4 1.9v1.6c0 1.3.5 2 2 2M10 2.5c1.5 0 2 .7 2 2v1.6c0 .9.5 1.4 1.4 1.9-.9.5-1.4 1-1.4 1.9v1.6c0 1.3-.5 2-2 2"/>', 16),
  close: svg('<path d="M4 4l8 8M12 4l-8 8"/>', 10),
  refresh: svg('<path d="M13 8a5 5 0 1 1-1.5-3.55M13 2.5v3h-3"/>', 12),
  search: svg('<circle cx="7" cy="7" r="4.25"/><path d="M10.2 10.2l3.3 3.3"/>', 12),
  back: svg('<path d="M10 3.5L5.5 8l4.5 4.5"/>', 14),
  routing: svg('<path d="M3 4h4.5a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2H13M3 12h3M11 2.5L13 4l-2 1.5M11 10.5l2 1.5-2 1.5"/>', 16),
  book: svg('<path d="M3 13V4a1.5 1.5 0 0 1 1.5-1.5H13v8.5H4.5A1.5 1.5 0 0 0 3 12.5 1.5 1.5 0 0 0 4.5 14H13M6 5.5h4"/>', 16),
};

/** Two-letter tiles for the kinds without a glyph; the generic kind gets braces. */
const KIND_MONOGRAMS: Record<string, string> = {
  lmstudio: 'LM',
  ollama: 'Ol',
  anthropic: 'An',
  openai: 'OA',
  'vscode-lm': 'Co',
};

const KNOWN_KINDS = new Set(['openai-compatible', 'lmstudio', 'ollama', 'anthropic', 'openai', 'vscode-lm']);

/** The kind tile (a rounded square like an extension icon). */
export function kindGlyphHtml(kind: string, extra = ''): string {
  const known = KNOWN_KINDS.has(kind);
  const inner = !known ? '?' : kind === 'openai-compatible' ? ICONS.braces : KIND_MONOGRAMS[kind] ?? '?';
  return `<span class="ai-glyph ${extra}" data-kind="${known ? kind : 'unknown'}" aria-hidden="true">${inner}</span>`;
}

// ── Experimental marking ────────────────────────────────────────────────────

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** Shown on the AI tab, the AI Engines page and the toolbar's first-run panel (English; render `experimentalDisclaimerText()`). */
export const AI_EXPERIMENTAL_DISCLAIMER =
  'AI features are experimental and may change or be removed. AI output can be wrong, so review it before you keep it. ' +
  `With a cloud engine, ${lowerFirst(AI_CLOUD_PRIVACY.leaves)} ${AI_CLOUD_PRIVACY.local}`;

/** `AI_EXPERIMENTAL_DISCLAIMER` in the UI language. */
export function experimentalDisclaimerText(): string {
  return l10n.t(
    'AI features are experimental and may change or be removed. AI output can be wrong, so review it before you keep it. ' +
    'With a cloud engine, {0} {1}',
    lowerFirst(l10n.lookup(AI_CLOUD_PRIVACY.leaves)), l10n.lookup(AI_CLOUD_PRIVACY.local),
  );
}

/** The "Experimental" pill beside an AI title. */
export function experimentalBadge(): HTMLSpanElement {
  return el('span', 'ai-experimental-badge', l10n.t('Experimental'));
}

/** The disclaimer as a quiet paragraph. */
export function experimentalDisclaimer(className = ''): HTMLParagraphElement {
  return el('p', `ai-disclaimer${className ? ` ${className}` : ''}`, experimentalDisclaimerText());
}

// ── Privacy card ────────────────────────────────────────────────────────────

/** Something that may carry a provider policy: a preset, or `{ policy }`. */
export interface PrivacyPolicySource {
  policy?: AiProviderPolicy;
}

export interface PrivacyCardOptions {
  /** Open a link through the host (`host.openLink`). Absent: the link is a plain anchor (`target="_blank"`). */
  openLink?: (href: string) => void;
  /** Start as a closed disclosure with this summary ("What is sent"); `true` uses that default. */
  collapsed?: boolean | string;
  /** Start a collapsed card open (its state survives a rebuild when the caller keeps it). */
  open?: boolean;
  /** The disclosure opened or closed. */
  onToggle?(open: boolean): void;
  /** One more line under the policy links (the AI tab's consent line). */
  extra?: string;
  /**
   * An engine built into the host (VS Code's Copilot models): its own lines
   * (no API key; the text goes to GitHub's Copilot service under the user's
   * plan) instead of the cloud API ones.
   */
  hostEngine?: boolean;
  className?: string;
}

/** An external link that opens through the host (`host.openLink`) when it can, else a plain new-tab anchor. */
export function hostLink(label: string, url: string, openLink?: (href: string) => void, className = ''): HTMLAnchorElement {
  const a = el('a', `ai-link-btn${className ? ` ${className}` : ''}`, label);
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.title = url;
  if (openLink) {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      openLink(url);
    });
  }
  return a;
}

/** A policy link that opens through the host when it can. */
export function policyLink(policy: AiProviderPolicy, openLink?: (href: string) => void): HTMLAnchorElement {
  return hostLink(l10n.lookup(policy.label), policy.url, openLink, 'ai-privacy-link');
}

/**
 * What happens to text sent to a cloud engine: the four `AI_CLOUD_PRIVACY`
 * lines, then the policy link of each source that has one (a preset, or the
 * presets of the cloud engines in use). A quiet note with a cloud glyph, not
 * a warning. `collapsed` makes it a "What is sent" disclosure.
 */
export function privacyCard(
  source?: PrivacyPolicySource | readonly PrivacyPolicySource[] | null,
  opts: PrivacyCardOptions = {},
): HTMLElement {
  const list: readonly PrivacyPolicySource[] = !source ? [] : Array.isArray(source) ? source : [source as PrivacyPolicySource];
  const policies: AiProviderPolicy[] = [];
  for (const s of list) {
    if (s.policy && !policies.some((p) => p.url === s.policy!.url)) {policies.push(s.policy);}
  }

  const body = el('div', 'ai-privacy-body');
  const lines = el('ul', 'ai-privacy-lines');
  const texts = opts.hostEngine
    ? [AI_HOST_PRIVACY.leaves, AI_HOST_PRIVACY.terms, AI_HOST_PRIVACY.permission, AI_HOST_PRIVACY.local]
    : [AI_CLOUD_PRIVACY.leaves, AI_CLOUD_PRIVACY.terms, AI_CLOUD_PRIVACY.local, AI_CLOUD_PRIVACY.keys];
  for (const text of texts) {
    lines.append(el('li', '', l10n.lookup(text)));
  }
  body.append(lines);
  for (const policy of policies) {
    const line = el('p', 'ai-privacy-policy');
    line.append(policyLink(policy, opts.openLink));
    // The host lines already say what the Copilot note says.
    if (policy.note && !opts.hostEngine) {line.append(el('span', 'ai-privacy-policy-note', ` ${l10n.lookup(policy.note)}`));}
    body.append(line);
  }
  if (opts.extra) {body.append(el('p', 'ai-privacy-extra', opts.extra));}

  const className = `ai-privacy-card${opts.className ? ` ${opts.className}` : ''}`;
  const glyph = el('span', 'ai-privacy-glyph');
  glyph.innerHTML = ICONS.cloud;
  if (opts.collapsed) {
    const details = el('details', className);
    details.open = !!opts.open;
    const summary = el('summary', 'ai-privacy-summary');
    summary.append(glyph, el('span', '', typeof opts.collapsed === 'string' ? opts.collapsed : l10n.t('What is sent')));
    details.append(summary, body);
    if (opts.onToggle) {details.addEventListener('toggle', () => opts.onToggle!(details.open));}
    return details;
  }
  const card = el('div', className);
  const head = el('div', 'ai-privacy-head');
  head.append(glyph, el('span', '', opts.hostEngine ? l10n.t('GitHub Copilot and your text') : l10n.t('Cloud engines and your text')));
  card.append(head, body);
  return card;
}

export interface CloudAccessOptions {
  /** Allow cloud engines, as the draft has it now. */
  allowed: boolean;
  onChange(allowed: boolean): void;
  /** The presets whose policy links the folded privacy card lists. */
  presets: readonly PrivacyPolicySource[];
  /** The host asks before a cloud engine's first request (`requestCloudConsent`). */
  hostAsks: boolean;
  /** Start the "What this means" fold open, and hear when it opens or closes (to keep it across rebuilds). */
  open?: boolean;
  onToggle?(open: boolean): void;
  openLink?: (href: string) => void;
  /** `data-fk` of the switch. */
  fk: string;
}

/**
 * **Allow cloud engines** where a cloud engine is added (F4, OQ5): the
 * switch, one line on what it means, and the privacy card folded under
 * "What this means" with the consent-step sentence (`aiConsentStepNote`).
 * The AI Engines page's cloud cards and the setup wizard share it.
 */
export function cloudAccessBox(o: CloudAccessOptions): HTMLElement {
  const box = el('div', 'ai-cloud-access');
  const row = el('div', 'ai-cloud-access-row');
  const toggle = switchInput(o.allowed, l10n.t('Allow cloud engines'), o.fk);
  toggle.id = nextId('ai-allow-cloud');
  const label = el('label', 'ai-cloud-access-label', l10n.t('Allow cloud engines'));
  label.htmlFor = toggle.id;
  const line = el('span', 'ai-cloud-access-line', l10n.t('Text you ask about is sent to the provider over the internet.'));
  line.id = nextId('ai-allow-cloud-line');
  toggle.setAttribute('aria-describedby', line.id);
  toggle.addEventListener('change', () => o.onChange(toggle.checked));
  const text = el('div', 'ai-cloud-access-text');
  text.append(label, line);
  row.append(toggle, text);
  box.append(row, privacyCard(o.presets, {
    collapsed: l10n.t('What this means'),
    open: o.open,
    onToggle: (open) => o.onToggle?.(open),
    openLink: o.openLink,
    extra: aiConsentStepNote(o.hostAsks),
    className: 'ai-cloud-access-privacy',
  }));
  return box;
}

/**
 * One privacy line plus "Learn more", for the first-run panel's "Set up
 * another way…" path; `onLearnMore` opens the page with the full card.
 */
export function privacyLine(onLearnMore: () => void): HTMLParagraphElement {
  const line = el('p', 'ai-privacy-line');
  const glyph = el('span', 'ai-privacy-glyph');
  glyph.innerHTML = ICONS.cloud;
  const more = button('ai-link-btn', l10n.t('Learn more'), { fk: 'ai-privacy:learn-more' });
  more.addEventListener('click', () => onLearnMore());
  line.append(glyph, el('span', '', `${l10n.t('A cloud engine sends text to the provider. {0}', l10n.lookup(AI_CLOUD_PRIVACY.local))} `), more);
  return line;
}

// ── Small DOM helpers ───────────────────────────────────────────────────────

let uid = 0;
export const nextId = (prefix: string) => `${prefix}-${++uid}`;

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) {node.className = className;}
  if (text !== undefined) {node.textContent = text;}
  return node;
}

export function button(className: string, label: string, opts: { html?: string; ariaLabel?: string; title?: string; fk?: string } = {}): HTMLButtonElement {
  const b = el('button', className);
  b.type = 'button';
  if (opts.html !== undefined) {
    b.innerHTML = opts.html;
    if (label) {b.append(el('span', 'ai-btn-text', label));}
  } else {
    b.textContent = label;
  }
  if (opts.ariaLabel) {b.setAttribute('aria-label', opts.ariaLabel);}
  if (opts.title) {b.title = opts.title;}
  if (opts.fk) {b.dataset.fk = opts.fk;}
  return b;
}

/** A switch-styled checkbox (role="switch"), labelled for screen readers. */
export function switchInput(checked: boolean, ariaLabel: string, fk?: string): HTMLInputElement {
  const input = el('input', 'ai-switch');
  input.type = 'checkbox';
  input.setAttribute('role', 'switch');
  input.checked = checked;
  input.setAttribute('aria-label', ariaLabel);
  if (fk) {input.dataset.fk = fk;}
  return input;
}

export function note(level: 'warning' | 'info' | 'error' | 'ok', text: string, className = ''): HTMLDivElement {
  const n = el('div', `ai-note ai-note--${level}${className ? ` ${className}` : ''}`);
  const icon = el('span', 'ai-note-icon');
  icon.innerHTML = level === 'ok' ? ICONS.check : level === 'info' ? ICONS.info : ICONS.warn;
  n.append(icon, el('span', 'ai-note-text', text));
  return n;
}

/**
 * Rebuild `scope` and put focus (and the caret) back on the control with the
 * same `data-fk`, so re-rendering a list never throws the keyboard user out.
 */
export function keepFocus(scope: HTMLElement, rebuild: () => HTMLElement | void): void {
  const active = document.activeElement as HTMLElement | null;
  const key = active && scope.contains(active) ? active.dataset.fk : undefined;
  let sel: [number | null, number | null] | null = null;
  if (key && (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement)) {
    try { sel = [active.selectionStart, active.selectionEnd]; } catch { sel = null; }
  }
  // A rebuild that swaps `scope` for a new node returns the new one.
  const target = rebuild() ?? scope;
  if (!key) {return;}
  const next = Array.from(target.querySelectorAll<HTMLElement>('[data-fk]')).find((n) => n.dataset.fk === key);
  if (!next) {return;}
  next.focus({ preventScroll: true });
  if (sel && (next instanceof HTMLInputElement || next instanceof HTMLTextAreaElement)) {
    try { next.setSelectionRange(sel[0], sel[1]); } catch { /* number inputs have no selection */ }
  }
}

// ── Engine status and locality ──────────────────────────────────────────────

/**
 * The status dot with a terse label ("42 ms", "Failed"); the tooltip and the
 * accessible name say more. `compact` keeps only the dot on screen.
 */
export function statusBadge(status: AiEngineStatus | undefined, busy: 'test' | 'discover' | undefined, opts: { compact?: boolean } = {}): HTMLElement {
  const badge = el('span', `ai-status${opts.compact ? ' ai-status--compact' : ''}`);
  const dot = el('span', 'ai-status-dot');
  dot.setAttribute('aria-hidden', 'true');
  const text = el('span', 'ai-status-text');
  let state: string;
  let label: string;
  let title: string;
  if (busy) {
    state = 'busy';
    label = busy === 'test' ? l10n.t('Testing…') : l10n.t('Fetching…');
    title = busy === 'test' ? l10n.t('Testing the connection…') : l10n.t('Fetching models…');
  } else if (!status || status.ok === null) {
    // Neither a test nor a model fetch has reached the engine yet; either one sets the status (F8).
    state = 'unknown';
    label = l10n.t('Not tested');
    title = l10n.t('Not reached yet. Open the engine and fetch its models, or choose Test connection.');
  } else if (status.ok) {
    state = 'ok';
    label = status.latencyMs !== undefined ? l10n.t('{0} ms', Math.round(status.latencyMs)) : l10n.t('OK');
    title = status.latencyMs !== undefined
      ? l10n.t('Connected in {0} ms on the last test or model fetch.', Math.round(status.latencyMs))
      : l10n.t('Connected on the last test or model fetch.');
  } else {
    state = 'error';
    label = l10n.t('Failed');
    title = status.error ? l10n.t('Last test failed: {0}', status.error) : l10n.t('The last test failed.');
  }
  badge.dataset.state = state;
  badge.title = title;
  text.textContent = label;
  badge.append(dot, text);
  // The visible text is terse; screen readers get the tooltip.
  badge.setAttribute('aria-label', l10n.t('Status: {0}', title));
  badge.setAttribute('role', 'img');
  return badge;
}

/**
 * The local/cloud pill, plus "blocked by Allow cloud" for a cloud engine while
 * cloud is off. `blocked: false` leaves that pill out (the Engines page head
 * says it with a button instead).
 */
export function localityPills(engine: AiEngineConfig, settings: AiSettings, opts: { blocked?: boolean } = {}): HTMLElement[] {
  const info = engineLocalityInfo(engine, settings.localNetworks);
  const pill = el('span', `ai-pill ai-pill--${info.locality}`);
  pill.innerHTML = info.locality === 'local' ? ICONS.local : ICONS.cloud;
  pill.append(el('span', '', info.locality === 'local' ? l10n.t('local') : l10n.t('cloud')));
  if (info.mismatch) {
    pill.classList.add('ai-pill--mismatch');
    pill.title = info.locality === 'cloud' ? l10n.t('Pinned to cloud, but the address looks local.') : l10n.t('Pinned to local, but the address looks like a cloud server.');
  }
  const pills = [pill];
  if (info.locality === 'cloud' && !settings.allowCloud && opts.blocked !== false) {
    const blocked = el('span', 'ai-pill ai-pill--blocked', l10n.t('blocked by Allow cloud'));
    blocked.title = l10n.t('Turn on Allow cloud engines to route tasks here.');
    pills.push(blocked);
  }
  return pills;
}
