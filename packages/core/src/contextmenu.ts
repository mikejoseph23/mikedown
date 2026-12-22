import { Editor } from '@tiptap/core';
import { hideTableToolbar } from './tablepicker';
import { setColumnAlign } from './table-align';
import { selectTable, showTablePickerAtCursor } from './table-commands';
import { copyTableAsMarkdown } from './table-clipboard';
import { canMove, moveInTable, type MoveDirection } from './table-structure';
import { getPortal } from './portal';
import * as l10n from './shared/l10n';
import type { AiRewriteVariant } from './ai/prompts/rewrite';
import type { AiRewriteMenuGroup } from './ai-rewrite';
import type { MikeDownContentFeature, MikeDownContentFeatures } from './types';

export interface ContextMenuItem {
  label: string;
  shortcut?: string;
  action: () => void;
  separator?: false;
  submenu?: false;
  disabled?: boolean;
  isActive?: () => boolean;
  /** Extra class on the row — used by the spelling menu to style suggestions. */
  className?: string;
  /** Tooltip (a disabled row says why). */
  title?: string;
}
export interface ContextMenuSeparator { separator: true; }
export interface ContextMenuSubmenu {
  submenu: true;
  label: string;
  items: ContextMenuEntry[];
}
export type ContextMenuEntry = ContextMenuItem | ContextMenuSeparator | ContextMenuSubmenu;

/** Editor-level actions the menus trigger. Supplied by the editor instance
 *  that opened the menu, so several editors on a page stay independent. */
export interface ContextMenuActions {
  showLinkDialog(): void;
  showImageDialog(): void;
  showEmojiPicker(): void;
  showLanguagePicker(): void;
  openLink(href: string, behavior: 'navigateCurrentTab' | 'openNewTab'): void;
  /**
   * The `AI` submenu: null hides it. The rewrite part (with a selection):
   * `hidden` leaves it out, `enabled: false` greys it with the reason, and
   * `groups` (from `aiRewriteMenuGroups`) become rows with a separator between
   * groups; a variant with a picker (Reading level…, Translate…) opens the
   * popover on that picker rather than a third level. After a separator,
   * Summarize document… and Suggest titles… (`summarize`, `titles`; null or
   * absent leaves one out), with or without a selection (U1).
   */
  aiRewrite?(): AiContextMenu | null;
  /** Leaves out the entries for types that are off. Absent: everything. */
  features?: MikeDownContentFeatures;
}

/** One document item in the `AI` submenu: enabled, or greyed with the router's reason. */
export interface AiContextMenuItem {
  enabled: boolean;
  reason?: string;
  run(): void;
}

export interface AiContextMenu {
  enabled: boolean;
  reason?: string;
  /** Rewrite is off (the document items may still show). */
  hidden?: boolean;
  groups: AiRewriteMenuGroup[];
  run(variant: AiRewriteVariant): void;
  summarize?: AiContextMenuItem | null;
  titles?: AiContextMenuItem | null;
}

let menuEl: HTMLElement | null = null;
let submenuEl: HTMLElement | null = null;
let submenuHoverTimer: number | null = null;
let submenuOwnerEl: HTMLElement | null = null;

function clearSubmenuTimer(): void {
  if (submenuHoverTimer !== null) {
    clearTimeout(submenuHoverTimer);
    submenuHoverTimer = null;
  }
}

function hideSubmenu(): void {
  clearSubmenuTimer();
  if (submenuEl) {
    submenuEl.remove();
    submenuEl = null;
  }
  if (submenuOwnerEl) {
    submenuOwnerEl.classList.remove('cm-submenu-open');
    submenuOwnerEl = null;
  }
}

function buildMenuItemEl(item: ContextMenuItem): HTMLElement {
  const el = document.createElement('div');
  el.className = 'cm-item'
    + (item.disabled ? ' cm-disabled' : '')
    + (item.isActive?.() ? ' cm-active' : '')
    + (item.className ? ` ${item.className}` : '');
  el.setAttribute('role', 'menuitem');
  if (item.title) {el.title = item.title;}
  if (item.disabled) {el.setAttribute('aria-disabled', 'true');}

  const indicator = document.createElement('span');
  indicator.className = 'cm-item-active-indicator';
  el.appendChild(indicator);

  const labelSpan = document.createElement('span');
  labelSpan.className = 'cm-item-label';
  labelSpan.textContent = item.label;
  el.appendChild(labelSpan);

  if (item.shortcut) {
    const shortcutSpan = document.createElement('span');
    shortcutSpan.className = 'cm-item-shortcut';
    shortcutSpan.textContent = item.shortcut;
    el.appendChild(shortcutSpan);
  }

  if (!item.disabled) {
    el.addEventListener('mousedown', (e) => {
      e.preventDefault();
      hideContextMenu();
      item.action();
    });
  }

  return el;
}

function buildSubmenuParentEl(entry: ContextMenuSubmenu): HTMLElement {
  const el = document.createElement('div');
  el.className = 'cm-item cm-has-submenu';
  el.setAttribute('role', 'menuitem');
  el.setAttribute('aria-haspopup', 'true');

  const indicator = document.createElement('span');
  indicator.className = 'cm-item-active-indicator';
  el.appendChild(indicator);

  const labelSpan = document.createElement('span');
  labelSpan.className = 'cm-item-label';
  labelSpan.textContent = entry.label;
  el.appendChild(labelSpan);

  const chevron = document.createElement('span');
  chevron.className = 'cm-item-chevron';
  chevron.textContent = '▸';
  el.appendChild(chevron);

  const openSubmenu = (): void => {
    if (submenuOwnerEl === el && submenuEl) {return;}
    hideSubmenu();
    submenuOwnerEl = el;
    el.classList.add('cm-submenu-open');
    submenuEl = renderMenuContainer(entry.items, true);
    getPortal().appendChild(submenuEl);
    positionSubmenu(submenuEl, el);
  };

  el.addEventListener('mouseenter', () => {
    clearSubmenuTimer();
    submenuHoverTimer = window.setTimeout(openSubmenu, 150);
  });

  el.addEventListener('mouseleave', () => {
    clearSubmenuTimer();
  });

  el.addEventListener('mousedown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    openSubmenu();
  });

  return el;
}

function renderMenuContainer(items: ContextMenuEntry[], isSubmenu: boolean): HTMLElement {
  const container = document.createElement('div');
  container.id = isSubmenu ? 'mikedown-context-submenu' : 'mikedown-context-menu';
  container.setAttribute('role', 'menu');

  if (!isSubmenu) {
    container.addEventListener('mouseover', (e) => {
      const target = e.target as HTMLElement;
      const parent = target.closest('.cm-item');
      if (parent && !parent.classList.contains('cm-has-submenu')) {
        if (submenuOwnerEl && submenuOwnerEl !== parent) {
          clearSubmenuTimer();
          submenuHoverTimer = window.setTimeout(hideSubmenu, 150);
        }
      }
    });
  }

  items.forEach(item => {
    if ('separator' in item && item.separator) {
      const sep = document.createElement('div');
      sep.className = 'cm-separator';
      container.appendChild(sep);
      return;
    }
    if ('submenu' in item && item.submenu) {
      container.appendChild(buildSubmenuParentEl(item));
      return;
    }
    container.appendChild(buildMenuItemEl(item));
  });

  return container;
}

function positionSubmenu(menu: HTMLElement, parent: HTMLElement): void {
  const parentRect = parent.getBoundingClientRect();
  const vw = window.innerWidth, vh = window.innerHeight;

  menu.style.visibility = 'hidden';
  menu.style.left = '0px';
  menu.style.top = '0px';
  const rect = menu.getBoundingClientRect();

  const gapRight = vw - parentRect.right;
  const gapLeft = parentRect.left;
  let left: number;
  if (gapRight >= rect.width + 4 || gapRight >= gapLeft) {
    left = parentRect.right - 2;
  } else {
    left = parentRect.left - rect.width + 2;
  }
  left = Math.max(4, Math.min(left, vw - rect.width - 4));

  let top = parentRect.top - 4;
  top = Math.max(4, Math.min(top, vh - rect.height - 4));

  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;
  menu.style.visibility = '';
}

export function showContextMenu(
  editor: Editor,
  x: number,
  y: number,
  items: ContextMenuEntry[]
): void {
  hideContextMenu();
  hideTableToolbar();

  menuEl = renderMenuContainer(items, false);
  getPortal().appendChild(menuEl);

  const vw = window.innerWidth, vh = window.innerHeight;
  const rect = menuEl.getBoundingClientRect();
  // The opening animation starts scaled down; the layout size is the final one.
  const left = Math.min(x, vw - Math.max(rect.width, menuEl.offsetWidth) - 4);
  const top = Math.min(y, vh - Math.max(rect.height, menuEl.offsetHeight) - 4);
  menuEl.style.left = `${Math.max(4, left)}px`;
  menuEl.style.top = `${Math.max(4, top)}px`;
}

export function hideContextMenu(): void {
  hideSubmenu();
  if (menuEl) {
    menuEl.remove();
    menuEl = null;
  }
}

export function buildTextMenu(editor: Editor, actions?: ContextMenuActions): ContextMenuEntry[] {
  const mod = navigator.platform.includes('Mac') ? '⌘' : 'Ctrl+';
  const shift = navigator.platform.includes('Mac') ? '⇧' : 'Shift+';
  // An entry for a type the host switched off is left out, and a group with nothing left goes with it.
  const when = <T extends ContextMenuEntry>(feature: MikeDownContentFeature, ...entries: T[]): T[] =>
    (actions?.features && !actions.features[feature] ? [] : entries);
  const entries: ContextMenuEntry[] = [
    ...buildAiRewriteEntries(editor, actions),
    { label: l10n.t('Bold'), shortcut: `${mod}B`, action: () => editor.chain().focus().toggleBold().run(), isActive: () => editor.isActive('bold') },
    { label: l10n.t('Italic'), shortcut: `${mod}I`, action: () => editor.chain().focus().toggleItalic().run(), isActive: () => editor.isActive('italic') },
    ...when('strikethrough', { label: l10n.t('Strikethrough'), shortcut: `${mod}${shift}S`, action: () => editor.chain().focus().toggleStrike().run(), isActive: () => editor.isActive('strike') }),
    ...when('highlight', { label: l10n.t('Highlight'), shortcut: `${mod}${shift}H`, action: () => editor.chain().focus().toggleHighlight().run(), isActive: () => editor.isActive('highlight') }),
    { separator: true },
    ...when('headings', {
      submenu: true,
      label: l10n.t('Heading'),
      items: [
        { label: l10n.t('Paragraph'), action: () => editor.chain().focus().setParagraph().run(), isActive: () => !editor.isActive('heading') && !editor.isActive('codeBlock') && !editor.isActive('blockquote') },
        { label: l10n.t('Heading 1'), action: () => editor.chain().focus().toggleHeading({ level: 1 }).run(), isActive: () => editor.isActive('heading', { level: 1 }) },
        { label: l10n.t('Heading 2'), action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(), isActive: () => editor.isActive('heading', { level: 2 }) },
        { label: l10n.t('Heading 3'), action: () => editor.chain().focus().toggleHeading({ level: 3 }).run(), isActive: () => editor.isActive('heading', { level: 3 }) },
        { label: l10n.t('Heading 4'), action: () => editor.chain().focus().toggleHeading({ level: 4 }).run(), isActive: () => editor.isActive('heading', { level: 4 }) },
        { label: l10n.t('Heading 5'), action: () => editor.chain().focus().toggleHeading({ level: 5 }).run(), isActive: () => editor.isActive('heading', { level: 5 }) },
        { label: l10n.t('Heading 6'), action: () => editor.chain().focus().toggleHeading({ level: 6 }).run(), isActive: () => editor.isActive('heading', { level: 6 }) },
      ],
    }),
    {
      submenu: true,
      label: l10n.t('List'),
      items: [
        ...when('lists', { label: l10n.t('Bullet List'), action: () => editor.chain().focus().toggleBulletList().run(), isActive: () => editor.isActive('bulletList') }),
        ...when('lists', { label: l10n.t('Ordered List'), action: () => editor.chain().focus().toggleOrderedList().run(), isActive: () => editor.isActive('orderedList') }),
        ...when('taskLists', { label: l10n.t('Task List'), action: () => editor.chain().focus().toggleTaskList().run(), isActive: () => editor.isActive('taskList') }),
      ],
    },
    ...when('blockquotes', { label: l10n.t('Quote'), action: () => editor.chain().focus().toggleBlockquote().run(), isActive: () => editor.isActive('blockquote') }),
    ...when('callouts', {
      submenu: true,
      label: l10n.t('Callout'),
      items: [
        { label: l10n.t('Note'), action: () => editor.chain().focus().toggleCallout('note').run(), isActive: () => editor.isActive('callout', { kind: 'note' }) },
        { label: l10n.t('Tip'), action: () => editor.chain().focus().toggleCallout('tip').run(), isActive: () => editor.isActive('callout', { kind: 'tip' }) },
        { label: l10n.t('Important'), action: () => editor.chain().focus().toggleCallout('important').run(), isActive: () => editor.isActive('callout', { kind: 'important' }) },
        { label: l10n.t('Warning'), action: () => editor.chain().focus().toggleCallout('warning').run(), isActive: () => editor.isActive('callout', { kind: 'warning' }) },
        { label: l10n.t('Caution'), action: () => editor.chain().focus().toggleCallout('caution').run(), isActive: () => editor.isActive('callout', { kind: 'caution' }) },
      ],
    }),
    { separator: true },
    {
      submenu: true,
      label: l10n.t('Insert'),
      items: [
        ...when('links', { label: l10n.t('Link…'), shortcut: `${mod}K`, action: () => actions?.showLinkDialog() }),
        ...when('images', { label: l10n.t('Image…'), action: () => actions?.showImageDialog() }),
        ...when('tables', { label: l10n.t('Table…'), action: () => showTablePickerAtCursor(editor) }),
        ...when('horizontalRules', { label: l10n.t('Horizontal Rule'), action: () => editor.chain().focus().setHorizontalRule().run() }),
      ],
    },
    { separator: true },
    ...when('emoji', { label: l10n.t('Insert Emoji…'), shortcut: `${mod};`, action: () => actions?.showEmojiPicker() }),
  ];
  return actions?.features ? tidyMenu(entries) : entries;
}

/** Without empty submenus, and without separators at the edges or in pairs. */
function tidyMenu(entries: ContextMenuEntry[]): ContextMenuEntry[] {
  const out: ContextMenuEntry[] = [];
  for (const entry of entries) {
    if ('items' in entry && entry.items.length === 0) {continue;}
    if ('separator' in entry && (out.length === 0 || 'separator' in out[out.length - 1])) {continue;}
    out.push(entry);
  }
  while (out.length && 'separator' in out[out.length - 1]) {out.pop();}
  return out;
}

/**
 * "AI": the rewrite groups (Length, Tone, Audience, Translate, Explain,
 * Custom prompt…) for a non-empty selection, then Summarize document… and
 * Suggest titles…. With nothing enabled it is one greyed row with the reason.
 */
function buildAiRewriteEntries(editor: Editor, actions?: ContextMenuActions): ContextMenuEntry[] {
  const ai = actions?.aiRewrite?.();
  if (!ai) {return [];}
  const rewrite = !editor.state.selection.empty && !ai.hidden;
  const docs: ContextMenuItem[] = [];
  const addDoc = (label: string, item: AiContextMenuItem | null | undefined): void => {
    if (!item) {return;}
    docs.push({ label, action: () => item.run(), ...(item.enabled ? {} : { disabled: true, title: item.reason }) });
  };
  addDoc(l10n.t('Summarize document…'), ai.summarize);
  addDoc(l10n.t('Suggest titles…'), ai.titles);
  if (!rewrite && docs.length === 0) {return [];}
  const anyEnabled = (rewrite && ai.enabled) || docs.some((d) => !d.disabled);
  if (!anyEnabled) {
    const reason = rewrite ? ai.reason : docs.find((d) => d.title)?.title;
    return [{ label: l10n.t('AI'), action: () => {}, disabled: true, title: reason }, { separator: true }];
  }
  const rewriteItems: ContextMenuEntry[] = !rewrite ? []
    : ai.enabled
      ? ai.groups.flatMap((g, i): ContextMenuEntry[] => [
        ...(i > 0 ? [{ separator: true } as ContextMenuSeparator] : []),
        ...g.variants.map((v): ContextMenuItem => ({ label: v.label, action: () => ai.run(v.id), ...(v.title ? { title: v.title } : {}) })),
      ])
      : [{ label: l10n.t('Rewrite selection'), action: () => {}, disabled: true, title: ai.reason }];
  return [
    {
      submenu: true,
      label: l10n.t('AI'),
      items: [
        ...rewriteItems,
        ...(rewriteItems.length > 0 && docs.length > 0 ? [{ separator: true } as ContextMenuSeparator] : []),
        ...docs,
      ],
    },
    { separator: true },
  ];
}

/**
 * Right-click menu for a flagged misspelling: corrections first, then the
 * dictionary actions, then the normal text menu so nothing is lost by
 * right-clicking on a squiggled word.
 */
export function buildSpellingMenu(
  editor: Editor,
  misspelling: { from: number; to: number; word: string },
  actions: {
    suggestions: string[];
    replace: (from: number, to: number, replacement: string) => void;
    addToDictionary: (word: string) => void;
    ignore: (word: string) => void;
  },
  menuActions?: ContextMenuActions
): ContextMenuEntry[] {
  const { from, to, word } = misspelling;
  const entries: ContextMenuEntry[] = [];

  if (actions.suggestions.length === 0) {
    entries.push({ label: l10n.t('No suggestions'), action: () => {}, disabled: true });
  } else {
    for (const suggestion of actions.suggestions) {
      entries.push({
        label: suggestion,
        className: 'cm-item-spelling',
        action: () => actions.replace(from, to, suggestion),
      });
    }
  }

  entries.push({ separator: true });
  entries.push({ label: l10n.t('Add to Dictionary'), action: () => actions.addToDictionary(word) });
  entries.push({ label: l10n.t('Ignore'), action: () => actions.ignore(word) });
  entries.push({ separator: true });
  entries.push(...buildTextMenu(editor, menuActions));

  return entries;
}

export function buildCodeBlockMenu(editor: Editor, actions?: ContextMenuActions): ContextMenuEntry[] {
  return [
    {
      label: l10n.t('Set language…'),
      action: () => actions?.showLanguagePicker(),
    },
    {
      label: l10n.t('Copy code'),
      action: () => {
        const text = getCurrentCodeBlockText(editor);
        if (text !== null) {navigator.clipboard?.writeText(text).catch(() => {});}
      },
    },
    { separator: true },
    {
      label: l10n.t('Delete code block'),
      action: () => {
        const { state, dispatch } = editor.view;
        const $from = state.selection.$from;
        for (let depth = $from.depth; depth > 0; depth--) {
          const node = $from.node(depth);
          if (node.type.name === 'codeBlock') {
            const start = $from.before(depth);
            const end = $from.after(depth);
            dispatch(state.tr.delete(start, end));
            editor.view.focus();
            return;
          }
        }
      },
    },
  ];
}

function getCurrentCodeBlockText(editor: Editor): string | null {
  const $from = editor.state.selection.$from;
  for (let depth = $from.depth; depth > 0; depth--) {
    const node = $from.node(depth);
    if (node.type.name === 'codeBlock') {return node.textContent;}
  }
  return null;
}

export function buildLinkMenu(editor: Editor, href: string, actions?: ContextMenuActions): ContextMenuEntry[] {
  const mod = navigator.platform.includes('Mac') ? '⌘' : 'Ctrl+';
  const isExternal = href.startsWith('http://') || href.startsWith('https://');
  const isMailto = /^mailto:/i.test(href);
  const isTel = /^tel:/i.test(href);
  const isUriScheme = isExternal || isMailto || isTel || /^(sms|ftp|ftps|news|nntp|magnet|irc|xmpp|skype|callto|geo|bitcoin):/i.test(href);
  const openLabel = isMailto ? l10n.t('Send Email') : isTel ? l10n.t({ message: 'Call', comment: ['Context menu: phones the tel: link'] }) : l10n.t('Open Link');
  const copyLabel = isMailto ? l10n.t('Copy Email Address') : isTel ? l10n.t('Copy Phone Number') : l10n.t('Copy Link');
  const copyValue = isMailto ? href.slice(7) : isTel ? href.slice(4) : href;
  return [
    {
      label: openLabel,
      shortcut: `${mod}Click`,
      action: () => actions?.openLink(href, 'navigateCurrentTab'),
    },
    ...(isUriScheme ? [] : [{
      label: l10n.t('Open Link in New Tab'),
      action: () => actions?.openLink(href, 'openNewTab'),
    } as ContextMenuItem]),
    { separator: true } as ContextMenuSeparator,
    { label: copyLabel, action: () => { void navigator.clipboard?.writeText(copyValue).catch(() => {}); } },
    { label: l10n.t('Edit Link…'), action: () => actions?.showLinkDialog() },
    { label: l10n.t('Remove Link'), action: () => editor.chain().focus().extendMarkRange('link').unsetLink().run() },
  ];
}

/**
 * Move Row Up / Down and Move Column Left / Right: the keyboard and touch
 * equivalent of the drag handles. Greyed at the edges; the header row cannot
 * move, and no row moves above it.
 */
function tableMoveEntries(editor: Editor): ContextMenuItem[] {
  const entry = (label: string, dir: MoveDirection, why: string): ContextMenuItem => {
    const ok = canMove(editor, dir);
    return {
      label,
      action: () => { moveInTable(editor, dir); },
      ...(ok ? {} : { disabled: true, title: why }),
    };
  };
  return [
    entry(l10n.t('Move Row Up'), 'up', l10n.t('This row cannot move up (the header row stays first)')),
    entry(l10n.t('Move Row Down'), 'down', l10n.t('This row cannot move down')),
    entry(l10n.t('Move Column Left'), 'left', l10n.t('This column cannot move left')),
    entry(l10n.t('Move Column Right'), 'right', l10n.t('This column cannot move right')),
  ];
}

export function buildTableMenu(editor: Editor): ContextMenuEntry[] {
  return [
    { label: l10n.t('Insert Row Above'), action: () => editor.chain().focus().addRowBefore().run() },
    { label: l10n.t('Insert Row Below'), action: () => editor.chain().focus().addRowAfter().run() },
    { label: l10n.t('Remove Row'), action: () => editor.chain().focus().deleteRow().run() },
    { separator: true },
    { label: l10n.t('Insert Column Left'), action: () => editor.chain().focus().addColumnBefore().run() },
    { label: l10n.t('Insert Column Right'), action: () => editor.chain().focus().addColumnAfter().run() },
    { label: l10n.t('Remove Column'), action: () => editor.chain().focus().deleteColumn().run() },
    { separator: true },
    ...tableMoveEntries(editor),
    { separator: true },
    { label: l10n.t('Align Column Left'), action: () => setColumnAlign(editor, 'left') },
    { label: l10n.t('Align Column Center'), action: () => setColumnAlign(editor, 'center') },
    { label: l10n.t('Align Column Right'), action: () => setColumnAlign(editor, 'right') },
    { separator: true },
    { label: l10n.t('Select Table'), action: () => { selectTable(editor); } },
    { label: l10n.t('Copy Table as Markdown'), action: () => { copyTableAsMarkdown(editor); } },
    { label: l10n.t('Delete Table'), action: () => editor.chain().focus().deleteTable().run() },
  ];
}

export interface ImageMenuActions {
  resize: (img: HTMLImageElement, percent: number) => void;
}

export function buildImageMenu(
  editor: Editor,
  imgEl: HTMLImageElement,
  actions?: ImageMenuActions
): ContextMenuEntry[] {
  const entries: ContextMenuEntry[] = [
    { label: l10n.t('Edit Image…'), action: () => imgEl.click() }, // triggers M7 popover
    { label: l10n.t('Copy Image Path'), action: () => { void navigator.clipboard?.writeText(imgEl.getAttribute('src') || '').catch(() => {}); } },
  ];
  if (actions) {
    entries.push({ separator: true });
    entries.push({ label: l10n.t('Resize 75%'), action: () => actions.resize(imgEl, 75) });
    entries.push({ label: l10n.t('Resize 50%'), action: () => actions.resize(imgEl, 50) });
    entries.push({ label: l10n.t('Resize 25%'), action: () => actions.resize(imgEl, 25) });
  }
  entries.push({ separator: true });
  entries.push({
    label: l10n.t('Remove Image'),
    action: () => {
      const pos = editor.view.posAtDOM(imgEl, 0);
      editor.view.dispatch(editor.view.state.tr.delete(pos, pos + 1));
    },
  });
  return entries;
}
