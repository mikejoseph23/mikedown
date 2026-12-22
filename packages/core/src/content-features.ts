/**
 * Switching block and inline types off (`features.headings: false`, ...).
 *
 * "Off" means there is no way to add one: no button, menu entry, shortcut,
 * typing rule or paste. The schema always keeps every type, so a document that
 * already has one loads, shows and saves unchanged, and it can still be taken
 * off again (toggling it inside one works).
 *
 * The editor registers the extensions below only when something is off, so
 * VS Code and Desktop, which switch nothing off, run exactly as before.
 *
 * Not covered, on purpose: text the host or the AI features insert, and what
 * the user writes in source mode. A host that wants none of it leaves those
 * features off too (BASIC_FEATURES does for source mode).
 */
import { Extension, type Editor } from '@tiptap/core';
import { Fragment, Slice, type Mark, type Node as PmNode, type Schema } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import emojiData from 'markdown-it-emoji/lib/data/full.mjs';
import { insertPlainText } from './plainpaste';
import type { MikeDownContentFeature, MikeDownFeatures } from './types';

/** Every content switch, all on by default. */
export const CONTENT_FEATURES: readonly MikeDownContentFeature[] = [
  'headings', 'lists', 'taskLists', 'blockquotes', 'callouts', 'codeBlocks', 'tables', 'images', 'footnotes',
  'horizontalRules', 'tableOfContents', 'strikethrough', 'highlight', 'inlineCode', 'links', 'wikilinks', 'emoji',
];

/** The nodes and marks behind each switch. `math` is an older switch that belongs here too. */
const TYPES: Record<MikeDownContentFeature | 'math', readonly string[]> = {
  headings: ['heading'],
  lists: ['bulletList', 'orderedList'],
  taskLists: ['taskList', 'taskItem'],
  blockquotes: ['blockquote'],
  callouts: ['callout'],
  codeBlocks: ['codeBlock'],
  tables: ['table'],
  images: ['image'],
  footnotes: ['footnoteRef', 'footnoteDef'],
  horizontalRules: ['horizontalRule'],
  tableOfContents: ['tableOfContents'],
  strikethrough: ['strike'],
  highlight: ['highlight'],
  inlineCode: ['code'],
  links: ['link'],
  wikilinks: ['wikilink'],
  emoji: ['emoji'],
  math: ['mathInline', 'mathBlock'],
};

const SLASH_IDS: Partial<Record<keyof MikeDownFeatures, readonly string[]>> = {
  headings: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
  lists: ['bullet', 'numbered'],
  taskLists: ['todo'],
  blockquotes: ['quote'],
  callouts: ['note', 'tip', 'important', 'warning', 'caution'],
  codeBlocks: ['code', 'mermaid'],
  mermaid: ['mermaid'],
  math: ['math', 'inline-math'],
  tables: ['table'],
  images: ['image'],
  footnotes: ['footnote'],
  horizontalRules: ['divider'],
  tableOfContents: ['toc'],
  links: ['link'],
  wikilinks: ['wikilink'],
  emoji: ['emoji'],
};

/** The switch a host command (`handle.command`, the Hotkeys tab) depends on. */
const COMMANDS: Record<string, MikeDownContentFeature> = {
  toggleStrike: 'strikethrough',
  toggleHighlight: 'highlight',
  toggleCode: 'inlineCode',
  toggleBulletList: 'lists',
  toggleOrderedList: 'lists',
  toggleTaskList: 'taskLists',
  openEmojiPicker: 'emoji',
  insertTable: 'tables',
  insertImage: 'images',
};

/** Slash command ids to leave out of the menu. */
export function slashIdsOff(features: MikeDownFeatures): string[] {
  return (Object.keys(SLASH_IDS) as Array<keyof MikeDownFeatures>).filter((f) => !features[f]).flatMap((f) => [...SLASH_IDS[f]!]);
}

/** False when `command` would add a type that is off. */
export function commandIsOn(command: string, features: MikeDownFeatures): boolean {
  const feature = COMMANDS[command];
  return !feature || features[feature];
}

/** Schema names of the nodes and marks that are off. */
export function typesOff(features: MikeDownFeatures): Set<string> {
  return new Set((Object.keys(TYPES) as Array<keyof typeof TYPES>).filter((f) => !features[f]).flatMap((f) => [...TYPES[f]]));
}

// ── Pasting ──────────────────────────────────────────────────────────────────

/**
 * A pasted slice without the types that are off. The text stays: a heading
 * becomes a paragraph, a quote or list its contents, a table one line per row,
 * code its lines, an image its alt text.
 */
export function simplifySlice(slice: Slice, off: ReadonlySet<string>): Slice {
  if (!off.size) {return slice;}
  const first = firstChildSchema(slice);
  if (!first || !containsOff(slice.content, off)) {return slice;}
  const content = Fragment.from(slice.content.firstChild!.isInline ? inline(slice.content, first, off) : blocks(slice.content, first, off));
  // Unwrapping can leave less open than the original was.
  const max = Slice.maxOpen(content);
  return new Slice(content, Math.min(slice.openStart, max.openStart), Math.min(slice.openEnd, max.openEnd));
}

function firstChildSchema(slice: Slice): Schema | null {
  return slice.content.firstChild?.type.schema ?? null;
}

function containsOff(content: Fragment, off: ReadonlySet<string>): boolean {
  let found = false;
  content.descendants((node) => {
    if (off.has(node.type.name) || node.marks.some((m) => off.has(m.type.name))) {found = true;}
    return !found;
  });
  return found;
}

const keep = (marks: readonly Mark[], off: ReadonlySet<string>): Mark[] => marks.filter((m) => !off.has(m.type.name));

/** What an inline node that is off leaves behind. */
function inlineText(node: PmNode): string {
  const a = node.attrs as Record<string, string | null | undefined>;
  switch (node.type.name) {
    case 'image': return a.alt || (/^https?:/i.test(a.src ?? '') ? a.src! : '');
    case 'emoji': return (emojiData as Record<string, string>)[a.shortcode ?? ''] ?? `:${a.shortcode}:`;
    case 'wikilink': return a.alias || a.target || '';
    case 'footnoteRef': return `[${a.label}]`;
    case 'mathInline': return `$${a.latex}$`;
    default: return node.textContent;
  }
}

function inline(content: Fragment, schema: Schema, off: ReadonlySet<string>): PmNode[] {
  const out: PmNode[] = [];
  content.forEach((node) => {
    const marks = keep(node.marks, off);
    if (!off.has(node.type.name)) {
      out.push(node.mark(marks));
      return;
    }
    const text = inlineText(node);
    if (text) {out.push(schema.text(text, marks));}
  });
  return out;
}

/** Lines of plain text as paragraphs, split at blank lines, with line breaks inside. */
function textBlocks(text: string, schema: Schema): PmNode[] {
  return text.split(/\n[ \t]*\n/).filter((part) => part.trim()).map((part) => {
    const line: PmNode[] = [];
    part.split('\n').forEach((s, i) => {
      if (i) {line.push(schema.nodes.hardBreak.create());}
      if (s) {line.push(schema.text(s));}
    });
    return schema.nodes.paragraph.create(null, line);
  });
}

/** A table row as one paragraph, its cells separated by ` | `. */
function rowBlock(row: PmNode, schema: Schema, off: ReadonlySet<string>): PmNode[] {
  const line: PmNode[] = [];
  row.forEach((cell, _pos, i) => {
    if (i) {line.push(schema.text(' | '));}
    blocks(cell.content, schema, off).forEach((block, b) => {
      if (b) {line.push(schema.text(' '));}
      if (block.isTextblock) {block.content.forEach((n) => { line.push(n); });}
      else if (block.textContent) {line.push(schema.text(block.textContent));}
    });
  });
  return line.length ? [schema.nodes.paragraph.create(null, line)] : [];
}

function children(node: PmNode): PmNode[] {
  const out: PmNode[] = [];
  node.forEach((child) => { out.push(child); });
  return out;
}

function blocks(content: Fragment, schema: Schema, off: ReadonlySet<string>): PmNode[] {
  const out: PmNode[] = [];
  content.forEach((node) => {
    const { paragraph, bulletList, listItem } = schema.nodes;
    const name = node.type.name;
    if (!off.has(name)) {
      if (node.isTextblock) {
        out.push(node.type.spec.code ? node : node.copy(Fragment.from(inline(node.content, schema, off))));
      } else if (node.isLeaf || node.isInline) {
        out.push(node);
      } else {
        const inner = Fragment.from(blocks(node.content, schema, off));
        // Something inside may have left a gap (a list item that held only a rule).
        const filled = node.type.validContent(inner) ? node.copy(inner) : node.type.createAndFill(node.attrs, inner, node.marks);
        if (filled) {out.push(filled);}
        else {out.push(...textBlocks(node.textBetween(0, node.content.size, '\n', ''), schema));}
      }
      return;
    }
    switch (name) {
      case 'heading':
        out.push(paragraph.create(null, inline(node.content, schema, off)));
        break;
      case 'codeBlock':
        out.push(...textBlocks(node.textContent, schema));
        break;
      case 'mathBlock':
        out.push(...textBlocks(String(node.attrs.latex ?? ''), schema));
        break;
      case 'table':
        node.forEach((row) => { out.push(...rowBlock(row, schema, off)); });
        break;
      case 'horizontalRule':
      case 'tableOfContents':
        break;
      case 'taskList':
        // A plain list is the nearest thing, when those are on.
        if (!off.has('bulletList')) {
          const items = children(node).map((item) => listItem.createAndFill(null, blocks(item.content, schema, off))).filter((n): n is PmNode => !!n);
          out.push(bulletList.create(null, items));
          break;
        }
        node.forEach((item) => { out.push(...blocks(item.content, schema, off)); });
        break;
      case 'bulletList':
      case 'orderedList':
        node.forEach((item) => { out.push(...blocks(item.content, schema, off)); });
        break;
      default:
        // Quote, callout, footnote definition, a loose task item: just the contents.
        out.push(...blocks(node.content, schema, off));
    }
  });
  return out;
}

// ── Extensions ───────────────────────────────────────────────────────────────

/**
 * Pasting and dropping. First in line, so it sees a paste before the code
 * block extension does (that one turns code copied from VS Code into a block).
 */
function pasteGuard(off: ReadonlySet<string>): Extension {
  return Extension.create({
    name: 'contentFeaturesPaste',
    priority: 900,
    addProseMirrorPlugins() {
      return [new Plugin({
        key: new PluginKey('contentFeaturesPaste'),
        props: {
          // Moving a piece of this document by dragging leaves it as it is.
          transformPasted: (slice, view) => (view.dragging ? slice : simplifySlice(slice, off)),
          handlePaste: (view, event) => {
            if (!off.has('codeBlock') || !event.clipboardData?.getData('vscode-editor-data')) {return false;}
            const text = event.clipboardData.getData('text/plain');
            if (!text) {return false;}
            insertPlainText(view, text);
            return true;
          },
        },
      })];
    },
  });
}

/**
 * The commands that add a type which is off do nothing, wherever they are
 * called from (keyboard shortcuts, menus, the host). A toggle still takes the
 * type off again. Last in line: TipTap lets the last definition of a command
 * win.
 */
function commandGuard(off: ReadonlySet<string>): Extension {
  type Run = (props: { editor: Editor; commands: Editor['commands'] }) => boolean;
  const no = (): Run => () => false;
  const markOff = (name: string) => (): Run => ({ editor, commands }) =>
    editor.isActive(name) && commands.unsetMark(name, { extendEmptyMarkRange: true });
  const listOff = (name: string, item: string) => (): Run => ({ editor, commands }) => editor.isActive(name) && commands.liftListItem(item);

  const byType: Record<string, Record<string, (...args: any[]) => Run>> = {
    heading: {
      setHeading: no,
      toggleHeading: (attrs: { level: number }) => ({ editor, commands }) => editor.isActive('heading', attrs) && commands.setNode('paragraph'),
    },
    bulletList: { toggleBulletList: listOff('bulletList', 'listItem') },
    orderedList: { toggleOrderedList: listOff('orderedList', 'listItem') },
    taskList: { toggleTaskList: listOff('taskList', 'taskItem') },
    blockquote: { setBlockquote: no, toggleBlockquote: () => ({ editor, commands }) => editor.isActive('blockquote') && commands.lift('blockquote') },
    callout: { setCallout: no, toggleCallout: () => ({ editor, commands }) => editor.isActive('callout') && commands.lift('callout') },
    codeBlock: { setCodeBlock: no, toggleCodeBlock: () => ({ editor, commands }) => editor.isActive('codeBlock') && commands.setNode('paragraph') },
    table: { insertTable: no },
    image: { setImage: no },
    footnoteRef: { insertFootnote: no },
    horizontalRule: { setHorizontalRule: no },
    tableOfContents: { insertTableOfContents: no },
    strike: { setStrike: no, toggleStrike: markOff('strike') },
    highlight: { setHighlight: no, toggleHighlight: markOff('highlight') },
    code: { setCode: no, toggleCode: markOff('code') },
    link: {
      // Editing a link that is already there still works.
      setLink: (attrs: Record<string, unknown>) => ({ editor, commands }) => editor.isActive('link') && commands.setMark('link', attrs),
      toggleLink: () => ({ editor, commands }) => editor.isActive('link') && commands.unsetMark('link', { extendEmptyMarkRange: true }),
    },
  };
  const commands = Object.assign({}, ...Object.keys(byType).filter((name) => off.has(name)).map((name) => byType[name]));
  return Extension.create({
    name: 'contentFeatures',
    priority: 1,
    addCommands: () => commands,
  });
}

/** The extensions that enforce the switches; none when everything is on. */
export function contentFeatureExtensions(off: ReadonlySet<string>): Extension[] {
  return off.size ? [pasteGuard(off), commandGuard(off)] : [];
}
