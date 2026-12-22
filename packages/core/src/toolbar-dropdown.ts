/**
 * Toolbar Dropdown — reusable popover menu anchored to toolbar buttons.
 *
 * Supports action items, separators, mini-rows (horizontal icon strips),
 * segmented rows (a labelled radio group) and status rows (a note that is not
 * an action).
 * Keyboard navigable, auto-positions, only one open at a time.
 */
import { getPortal } from './portal';
import * as l10n from './shared/l10n';

// ── Types ────────────────────────────────────────────────────────────────────

export interface ToolbarDropdownItem {
  type: 'action';
  id: string;
  label: string;
  icon?: string;       // HTML string (SVG or span)
  isActive?: () => boolean;
  /** Greyed out and inert while this returns true (read when the menu opens). */
  isDisabled?: () => boolean;
  /** A short muted note after the label (why the item is disabled, say). */
  hint?: string;
  action: () => void;
}

export interface ToolbarDropdownSeparator {
  type: 'separator';
}

export interface ToolbarDropdownMiniRow {
  type: 'mini-row';
  items: Array<{
    id: string;
    icon: string;
    title: string;
    isActive?: () => boolean;
    action: () => void;
  }>;
}

/**
 * A labelled radio group of text segments. Picking one keeps the menu open
 * and announces it ("Thinking: High").
 * It is one stop for ArrowUp/ArrowDown (on the checked segment);
 * ArrowLeft/ArrowRight move between segments, Enter or Space picks.
 */
export interface ToolbarDropdownSegmented {
  type: 'segmented';
  id: string;
  label: string;
  /** `spoken`: the value as announced after the label, when the visible label is shortened ("Med"). */
  options: Array<{ value: string; label: string; title?: string; spoken?: string }>;
  value: () => string;
  onChange: (value: string) => void;
  title?: string;
  /** Extra classes for the pill, its label and its segments (to reuse another control's look). */
  classes?: { group?: string; label?: string; segment?: string };
}

/**
 * A note that is not an action: a warning icon, the label and a muted detail
 * line. It takes no focus, ignores clicks and is skipped by the arrow keys;
 * screen readers get it as a status.
 */
export interface ToolbarDropdownStatus {
  type: 'status';
  id: string;
  label: string;
  /** A muted second line (the full error behind the label, say). */
  detail?: string;
}

export type ToolbarDropdownEntry = ToolbarDropdownItem | ToolbarDropdownSeparator | ToolbarDropdownMiniRow | ToolbarDropdownSegmented | ToolbarDropdownStatus;

// ── Module state ─────────────────────────────────────────────────────────────

let dropdownEl: HTMLElement | null = null;
let onCloseCallback: (() => void) | null = null;
let focusedIndex = -1;
/** All focusable elements (action items + mini-row buttons) in DOM order */
let focusableEls: HTMLElement[] = [];

// ── Public API ───────────────────────────────────────────────────────────────

export function showToolbarDropdown(
  anchorEl: HTMLElement,
  items: ToolbarDropdownEntry[],
  onClose?: () => void,
): void {
  // Close any existing dropdown first
  hideToolbarDropdown();

  onCloseCallback = onClose ?? null;
  focusedIndex = -1;
  focusableEls = [];

  // Build DOM
  dropdownEl = document.createElement('div');
  dropdownEl.id = 'toolbar-dropdown';
  dropdownEl.setAttribute('role', 'menu');

  for (const entry of items) {
    switch (entry.type) {
      case 'action':
        dropdownEl.appendChild(buildActionItem(entry));
        break;
      case 'separator':
        dropdownEl.appendChild(buildSeparator());
        break;
      case 'mini-row':
        dropdownEl.appendChild(buildMiniRow(entry));
        break;
      case 'segmented':
        dropdownEl.appendChild(buildSegmented(entry));
        break;
      case 'status':
        dropdownEl.appendChild(buildStatus(entry));
        break;
    }
  }

  getPortal().appendChild(dropdownEl);

  // Position relative to anchor
  positionDropdown(dropdownEl, anchorEl);

  // Trigger open animation on next frame
  requestAnimationFrame(() => {
    dropdownEl?.classList.add('toolbar-dropdown-visible');
  });

  // Attach global listeners (delayed so the current click doesn't immediately close)
  requestAnimationFrame(() => {
    document.addEventListener('mousedown', handleClickOutside, true);
    document.addEventListener('keydown', handleKeyDown, true);
  });
}

export function hideToolbarDropdown(): void {
  if (!dropdownEl) {return;}

  document.removeEventListener('mousedown', handleClickOutside, true);
  document.removeEventListener('keydown', handleKeyDown, true);

  dropdownEl.remove();
  dropdownEl = null;
  focusableEls = [];
  focusedIndex = -1;

  if (onCloseCallback) {
    const cb = onCloseCallback;
    onCloseCallback = null;
    cb();
  }
}

export function isToolbarDropdownOpen(): boolean {
  return dropdownEl !== null;
}

export function updateDropdownActiveStates(): void {
  if (!dropdownEl) {return;}

  // Update action items
  const actionItems = dropdownEl.querySelectorAll<HTMLElement>('.tdd-item[data-tdd-id]');
  actionItems.forEach((el) => {
    const getter = activeGetters.get(el);
    if (getter) {
      el.classList.toggle('tdd-active', getter());
    }
  });

  // Update mini-row buttons
  const miniButtons = dropdownEl.querySelectorAll<HTMLElement>('.tdd-mini-btn[data-tdd-id]');
  miniButtons.forEach((el) => {
    const getter = activeGetters.get(el);
    if (getter) {
      el.classList.toggle('tdd-active', getter());
    }
  });
}

// ── Active-state registry ────────────────────────────────────────────────────

/** Map from DOM element to its isActive() getter */
const activeGetters = new WeakMap<HTMLElement, () => boolean>();

// ── DOM builders ─────────────────────────────────────────────────────────────

function buildActionItem(item: ToolbarDropdownItem): HTMLElement {
  const el = document.createElement('div');
  el.className = 'tdd-item';
  el.setAttribute('role', 'menuitem');
  el.setAttribute('tabindex', '-1');
  el.dataset.tddId = item.id;

  // Active indicator dot
  const dot = document.createElement('span');
  dot.className = 'tdd-item-active-indicator';
  el.appendChild(dot);

  // Icon (optional)
  if (item.icon) {
    const iconWrap = document.createElement('span');
    iconWrap.className = 'tdd-item-icon';
    // Use a template element to safely parse the HTML string
    const tmpl = document.createElement('template');
    tmpl.innerHTML = item.icon.trim();
    iconWrap.appendChild(tmpl.content);
    el.appendChild(iconWrap);
  }

  // Label
  const label = document.createElement('span');
  label.className = 'tdd-item-label';
  label.textContent = item.label;
  el.appendChild(label);

  if (item.hint) {
    const hint = document.createElement('span');
    hint.className = 'tdd-item-hint';
    hint.textContent = item.hint;
    el.appendChild(hint);
    el.title = item.hint;
  }

  // Active state
  if (item.isActive) {
    activeGetters.set(el, item.isActive);
    if (item.isActive()) {
      el.classList.add('tdd-active');
    }
  }

  const disabled = item.isDisabled?.() ?? false;
  if (disabled) {
    el.classList.add('tdd-disabled');
    el.setAttribute('aria-disabled', 'true');
  }

  // Click handler
  el.addEventListener('mousedown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) {return;}
    hideToolbarDropdown();
    item.action();
  });

  // Hover moves focus indicator
  el.addEventListener('mouseenter', () => {
    setFocusedIndex(focusableEls.indexOf(el));
  });

  focusableEls.push(el);
  return el;
}

const STATUS_ICON = '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M8 2 1.5 13.5h13z"/><path d="M8 6.5v3.5"/><path d="M8 12v.01"/></svg>';

function buildStatus(entry: ToolbarDropdownStatus): HTMLElement {
  const el = document.createElement('div');
  el.className = 'tdd-status';
  el.setAttribute('role', 'status');
  el.dataset.tddId = entry.id;
  const icon = document.createElement('span');
  icon.className = 'tdd-status-icon';
  const tmpl = document.createElement('template');
  tmpl.innerHTML = STATUS_ICON;
  icon.appendChild(tmpl.content);
  el.appendChild(icon);
  const label = document.createElement('span');
  label.className = 'tdd-status-label';
  label.textContent = entry.label;
  el.appendChild(label);
  if (entry.detail) {
    const detail = document.createElement('span');
    detail.className = 'tdd-status-detail';
    detail.textContent = entry.detail;
    el.appendChild(detail);
    el.title = entry.detail;
  }
  // Not in focusableEls: no focus, and a click on it does nothing (and keeps the menu open).
  el.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); });
  return el;
}

function buildSeparator(): HTMLElement {
  const sep = document.createElement('div');
  sep.className = 'tdd-separator';
  sep.setAttribute('role', 'separator');
  return sep;
}

function buildMiniRow(entry: ToolbarDropdownMiniRow): HTMLElement {
  const row = document.createElement('div');
  row.className = 'tdd-mini-row';
  row.setAttribute('role', 'group');

  for (const btn of entry.items) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'tdd-mini-btn';
    el.setAttribute('role', 'menuitem');
    el.setAttribute('tabindex', '-1');
    el.title = btn.title;
    el.dataset.tddId = btn.id;

    // Icon via template
    const tmpl = document.createElement('template');
    tmpl.innerHTML = btn.icon.trim();
    el.appendChild(tmpl.content);

    // Active state
    if (btn.isActive) {
      activeGetters.set(el, btn.isActive);
      if (btn.isActive()) {
        el.classList.add('tdd-active');
      }
    }

    el.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hideToolbarDropdown();
      btn.action();
    });

    el.addEventListener('mouseenter', () => {
      setFocusedIndex(focusableEls.indexOf(el));
    });

    focusableEls.push(el);
    row.appendChild(el);
  }

  return row;
}

function buildSegmented(entry: ToolbarDropdownSegmented): HTMLElement {
  const row = document.createElement('div');
  row.className = 'tdd-seg-row';
  row.setAttribute('role', 'none');
  const group = document.createElement('div');
  group.className = `tdd-seg${entry.classes?.group ? ` ${entry.classes.group}` : ''}`;
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', entry.label);
  group.dataset.tddId = entry.id;
  if (entry.title) {group.title = entry.title;}
  const label = document.createElement('span');
  label.className = `tdd-seg-label${entry.classes?.label ? ` ${entry.classes.label}` : ''}`;
  label.setAttribute('aria-hidden', 'true');
  label.textContent = entry.label;
  group.appendChild(label);

  const segs: HTMLElement[] = [];
  const sync = (): void => {
    const current = entry.value();
    for (const s of segs) {s.setAttribute('aria-checked', s.dataset.value === current ? 'true' : 'false');}
  };
  // Picks are read out; focus alone already reads the segment.
  const live = document.createElement('span');
  live.className = 'tdd-sr';
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  for (const opt of entry.options) {
    const seg = document.createElement('button');
    seg.type = 'button';
    seg.className = `tdd-seg-btn${entry.classes?.segment ? ` ${entry.classes.segment}` : ''}`;
    seg.setAttribute('role', 'menuitemradio');
    seg.setAttribute('tabindex', '-1');
    seg.dataset.value = opt.value;
    seg.textContent = opt.label;
    if (opt.title) {seg.title = opt.title;}
    seg.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (opt.value !== entry.value()) {
        entry.onChange(opt.value);
        live.textContent = l10n.t('{0}: {1}', entry.label, opt.spoken ?? opt.label);
      }
      sync();
      takeFocus(seg);
    });
    seg.addEventListener('mouseenter', () => takeFocus(seg));
    segs.push(seg);
    group.appendChild(seg);
  }
  sync();
  segmentSiblings.set(group, segs);

  // One stop in the up/down order: the checked segment.
  const stop = segs.find((s) => s.getAttribute('aria-checked') === 'true') ?? segs[0];
  const index = focusableEls.length;
  if (stop) {focusableEls.push(stop);}
  /** Make `seg` the row's stop and focus it. */
  function takeFocus(seg: HTMLElement): void {
    focusableEls[index]?.classList.remove('tdd-focused');
    focusableEls[index] = seg;
    setFocusedIndex(index);
  }

  row.append(group, live);
  return row;
}

/** A segmented row's segments, by group element (ArrowLeft/ArrowRight). */
const segmentSiblings = new WeakMap<HTMLElement, HTMLElement[]>();

/** Move focus within the focused segmented row; false when the focus is not on one. */
function moveSegment(delta: number): boolean {
  const current = focusableEls[focusedIndex];
  const group = current?.parentElement;
  const segs = group ? segmentSiblings.get(group) : undefined;
  if (!segs) {return false;}
  const at = segs.indexOf(current);
  const next = segs[(at + delta + segs.length) % segs.length];
  current.classList.remove('tdd-focused');
  focusableEls[focusedIndex] = next;
  setFocusedIndex(focusedIndex);
  return true;
}

// ── Positioning ──────────────────────────────────────────────────────────────

function positionDropdown(menu: HTMLElement, anchor: HTMLElement): void {
  const anchorRect = anchor.getBoundingClientRect();
  const vh = window.innerHeight;
  const vw = window.innerWidth;

  // We need a layout pass to measure the menu
  menu.style.visibility = 'hidden';
  menu.style.display = 'block';
  const menuRect = menu.getBoundingClientRect();
  menu.style.visibility = '';

  // Center horizontally relative to anchor, clamped to the editor's own box
  // (an embedded editor need not start at the viewport's left edge) and to
  // the viewport. In the full-page VS Code webview the two are the same.
  const bounds = anchor.closest('.mikedown-root')?.getBoundingClientRect();
  const minLeft = Math.max(4, (bounds?.left ?? 0) + 4);
  const maxLeft = Math.min(vw, bounds?.right ?? vw) - menuRect.width - 4;
  let left = anchorRect.left + anchorRect.width / 2 - menuRect.width / 2;
  left = Math.max(minLeft, Math.min(left, maxLeft));

  // Prefer below the anchor, flip above if not enough room
  const gapBelow = vh - anchorRect.bottom;
  const gapAbove = anchorRect.top;
  let top: number;

  if (gapBelow >= menuRect.height + 4 || gapBelow >= gapAbove) {
    // Place below
    top = anchorRect.bottom + 4;
  } else {
    // Place above
    top = anchorRect.top - menuRect.height - 4;
  }

  top = Math.max(4, Math.min(top, vh - menuRect.height - 4));

  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;
}

// ── Keyboard navigation ──────────────────────────────────────────────────────

function setFocusedIndex(index: number): void {
  // Clear previous
  if (focusedIndex >= 0 && focusedIndex < focusableEls.length) {
    focusableEls[focusedIndex].classList.remove('tdd-focused');
  }

  focusedIndex = index;

  if (focusedIndex >= 0 && focusedIndex < focusableEls.length) {
    focusableEls[focusedIndex].classList.add('tdd-focused');
    focusableEls[focusedIndex].focus();
  }
}

function handleKeyDown(e: KeyboardEvent): void {
  if (!dropdownEl) {return;}

  switch (e.key) {
    case 'Escape':
    case 'Tab':
      e.preventDefault();
      e.stopPropagation();
      hideToolbarDropdown();
      break;

    case 'ArrowDown': {
      e.preventDefault();
      e.stopPropagation();
      const next = focusedIndex < focusableEls.length - 1 ? focusedIndex + 1 : 0;
      setFocusedIndex(next);
      break;
    }

    case 'ArrowUp': {
      e.preventDefault();
      e.stopPropagation();
      const prev = focusedIndex > 0 ? focusedIndex - 1 : focusableEls.length - 1;
      setFocusedIndex(prev);
      break;
    }

    case 'ArrowLeft':
    case 'ArrowRight':
      if (moveSegment(e.key === 'ArrowRight' ? 1 : -1)) {
        e.preventDefault();
        e.stopPropagation();
      }
      break;

    case 'Enter':
    case ' ': {
      e.preventDefault();
      e.stopPropagation();
      if (focusedIndex >= 0 && focusedIndex < focusableEls.length) {
        const el = focusableEls[focusedIndex];
        el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      }
      break;
    }
  }
}

// ── Click-outside ────────────────────────────────────────────────────────────

function handleClickOutside(e: MouseEvent): void {
  if (!dropdownEl) {return;}
  const target = e.target as Node;
  if (!dropdownEl.contains(target)) {
    hideToolbarDropdown();
  }
}
