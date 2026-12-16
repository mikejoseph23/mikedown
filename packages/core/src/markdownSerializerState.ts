/**
 * The markdown serializer state MikeDown saves with, whatever version of
 * `prosemirror-markdown` the app resolves.
 *
 * tiptap-markdown builds its serializer state on `prosemirror-markdown`'s
 * `MarkdownSerializerState` (dependency `^1.11.1`). prosemirror-markdown
 * 1.14.1 rewrote inline rendering: inline text is buffered in an
 * `inlineContext` and written to `out` only when the block's inline content
 * ends, `atBlank()`, `last` and `atBlockStart` are gone, and an empty inline
 * block now flushes the previous block's blank line. MikeDown's serializers
 * read `atBlockStart` (markdownText.ts) and rewrite `out` while a table cell
 * renders (table-align.ts), and tiptap-markdown's own subclass records `out`
 * offsets around emphasis marks. On 1.14.1+ that gave an extra trailing blank
 * line after lists, blockquotes and code fences, lost table cell marks, and
 * broke TOC, footnote and tag round trips.
 *
 * So core serializes with this class instead: `prosemirror-markdown` 1.14.0's
 * `MarkdownSerializerState`, with tiptap-markdown 0.9.0's subclass folded in.
 * Output is byte for byte what 1.14.0 gave, on any resolved version.
 * `StableMarkdown` (tiptap-markdown's extension, used in place of `Markdown`)
 * points tiptap-markdown's serializer at it.
 *
 * Ported from prosemirror-markdown 1.14.0 `src/to_markdown.ts` (MIT,
 * Copyright (C) 2015-2017 by Marijn Haverbeke and others) and tiptap-markdown
 * 0.9.0 `src/serialize/state.js` and `src/util/markdown.js` (MIT, Copyright
 * (c) 2021, Antoine Guingand). Behaviour is kept as is, including upstream's
 * quirks (e.g. `isMarkAhead` skipping a node); change it only with tests.
 */

import type { Mark, Node as PMNode } from '@tiptap/pm/model';
import { Markdown } from 'tiptap-markdown';

export type MarkSerializerSpec = {
  open: string | ((state: StableMarkdownSerializerState, mark: Mark, parent: PMNode, index: number) => string);
  close: string | ((state: StableMarkdownSerializerState, mark: Mark, parent: PMNode, index: number) => string);
  mixable?: boolean;
  expelEnclosingWhitespace?: boolean;
  escape?: boolean;
};

export type NodeSerializer = (state: StableMarkdownSerializerState, node: PMNode, parent: PMNode, index: number) => void;

export interface SerializerOptions {
  tightLists?: boolean;
  escapeExtraCharacters?: RegExp;
  hardBreakNodeName?: string;
  strict?: boolean;
}

/** The part of markdown-it this file uses: the inline state's delimiter scan. */
export interface InlineDelimScanner {
  inline: { State: new (src: string, md: unknown, env: unknown, tokens: unknown[]) => { scanDelims(start: number, canSplitWord: boolean): { can_open: boolean; can_close: boolean } } };
}

const blankMark: MarkSerializerSpec = { open: '', close: '', mixable: true };

// ── tiptap-markdown 0.9.0 src/util/markdown.js ─────────────────────────────

function scanDelims(md: InlineDelimScanner, text: string, pos: number) {
  const state = new md.inline.State(text, null, null, []);
  return state.scanDelims(pos, true);
}

function shiftDelim(text: string, delim: string, start: number, offset: number): string {
  let res = text.substring(0, start) + text.substring(start + delim.length);
  res = res.substring(0, start + offset) + delim + res.substring(start + offset);
  return res;
}

function trimStart(md: InlineDelimScanner, text: string, delim: string, from: number, to: number) {
  let pos = from, res = text;
  while (pos < to) {
    if (scanDelims(md, res, pos).can_open) {break;}
    res = shiftDelim(res, delim, pos, 1);
    pos++;
  }
  return { text: res, from: pos, to };
}

function trimEnd(md: InlineDelimScanner, text: string, delim: string, from: number, to: number) {
  let pos = to, res = text;
  while (pos > from) {
    if (scanDelims(md, res, pos).can_close) {break;}
    res = shiftDelim(res, delim, pos, -1);
    pos--;
  }
  return { text: res, from, to: pos };
}

function trimInline(md: InlineDelimScanner, text: string, delim: string, from: number, to: number): string {
  let state = trimStart(md, text, delim, from, to);
  state = trimEnd(md, state.text, delim, state.from, state.to);
  if (state.to - state.from < delim.length + 1) {
    state.text = state.text.substring(0, state.from) + state.text.substring(state.to + delim.length);
  }
  return state.text;
}

interface PendingInline { start?: number; end?: number; delimiter?: string }

// ── prosemirror-markdown 1.14.0 MarkdownSerializerState, plus tiptap-markdown's subclass ──

export class StableMarkdownSerializerState {
  delim = '';
  out = '';
  last = '';
  closed: PMNode | null = null;
  inAutolink: boolean | undefined = undefined;
  atBlockStart = false;
  inTightList = false;
  /** tiptap-markdown: set by its table serializer. */
  inTable = false;
  /** tiptap-markdown: open emphasis runs, as `out` offsets. */
  private inlines: PendingInline[] = [];

  constructor(
    readonly nodes: { [node: string]: NodeSerializer },
    readonly marks: { [mark: string]: MarkSerializerSpec },
    readonly options: SerializerOptions,
    private readonly md: InlineDelimScanner,
  ) {
    if (typeof this.options.tightLists === 'undefined') {this.options.tightLists = false;}
    if (typeof this.options.hardBreakNodeName === 'undefined') {this.options.hardBreakNodeName = 'hard_break';}
  }

  flushClose(size = 2): void {
    if (this.closed) {
      if (!this.atBlank()) {this.append('\n');}
      if (size > 1) {
        let delimMin = this.delim;
        const trim = /\s+$/.exec(delimMin);
        if (trim) {delimMin = delimMin.slice(0, delimMin.length - trim[0].length);}
        for (let i = 1; i < size; i++) {this.append(delimMin + '\n');}
      }
      this.closed = null;
    }
  }

  getMark(name: string): MarkSerializerSpec {
    let info = this.marks[name];
    if (!info) {
      if (this.options.strict !== false) {throw new Error(`Mark type \`${name}\` not supported by Markdown renderer`);}
      info = blankMark;
    }
    return info;
  }

  wrapBlock(delim: string, firstDelim: string | null, node: PMNode, f: () => void): void {
    const old = this.delim;
    this.write(firstDelim !== null && firstDelim !== undefined ? firstDelim : delim);
    this.delim += delim;
    f();
    this.delim = old;
    this.closeBlock(node);
  }

  atBlank(): boolean {
    return !this.out || this.last[this.last.length - 1] === '\n';
  }

  ensureNewLine(): void {
    if (!this.atBlank()) {this.append('\n');}
  }

  append(text: string): void {
    if (text) {
      this.out += text;
      this.last = text.length > 1 ? text : this.last.slice(-1) + text;
    }
  }

  write(content?: string): void {
    this.flushClose();
    if (this.delim && this.atBlank()) {this.append(this.delim);}
    if (content) {this.append(content);}
  }

  closeBlock(node: PMNode): void {
    this.closed = node;
  }

  text(text: string, escape = true): void {
    const lines = text.split('\n');
    for (let i = 0; i < lines.length; i++) {
      this.write();
      // Escape exclamation marks in front of links
      if (!escape && lines[i][0] === '[' && /!$/.test(this.last)) {
        let escaped = this.last.length > 1 && this.last[this.last.length - 2] === '\\';
        if (escaped) {
          let backslashes = 1;
          for (let j = this.out.length - 2; j > 0; j--) {
            if (this.out[j - 1] === '\\') {backslashes++;}
            else {break;}
          }
          escaped = backslashes % 2 > 0;
        }
        if (!escaped) {this.out = this.out.slice(0, this.out.length - 1) + '\\!';}
      }
      this.append(escape ? this.esc(lines[i], this.atBlockStart) : lines[i]);
      if (i !== lines.length - 1) {this.append('\n');}
    }
  }

  render(node: PMNode, parent: PMNode, index: number): void {
    this.renderBase(node, parent, index);
    // tiptap-markdown: move whitespace out of a just-closed emphasis run.
    const top = this.inlines[this.inlines.length - 1];
    if (top?.start && top?.end) {
      let start = top.start;
      while (this.out.charAt(start).match(/\s/)) {start++;}
      this.out = trimInline(this.md, this.out, top.delimiter ?? '', start, top.end);
      this.inlines.pop();
    }
  }

  private renderBase(node: PMNode, parent: PMNode, index: number): void {
    if (this.nodes[node.type.name]) {
      this.nodes[node.type.name](this, node, parent, index);
    } else if (this.options.strict !== false) {
      throw new Error('Token type `' + node.type.name + '` not supported by Markdown renderer');
    } else if (!node.type.isLeaf) {
      if (node.type.inlineContent) {this.renderInline(node);}
      else {this.renderContent(node);}
      if (node.isBlock) {this.closeBlock(node);}
    }
  }

  renderContent(parent: PMNode): void {
    parent.forEach((node, _, i) => this.render(node, parent, i));
  }

  renderInline(parent: PMNode, fromBlockStart = true): void {
    this.atBlockStart = fromBlockStart;
    const active: Mark[] = [];
    let trailing = '';
    const progress = (nodeIn: PMNode | null, _offset: number, index: number) => {
      let node = nodeIn;
      let marks: readonly Mark[] = node ? node.marks : [];

      // Remove marks from `hard_break` that are the last node inside
      // that mark to prevent parser edge cases with new lines just
      // before closing marks.
      if (node && node.type.name === this.options.hardBreakNodeName) {
        marks = marks.filter(m => {
          if (index + 1 === parent.childCount) {return false;}
          const next = parent.child(index + 1);
          return m.isInSet(next.marks) && (!next.isText || /\S/.test(next.text!));
        });
      }

      const inner = marks.length ? marks[marks.length - 1] : null;
      const noEsc = inner && this.getMark(inner.type.name).escape === false;
      const len = marks.length - (noEsc ? 1 : 0);

      // Try to reorder 'mixable' marks, such as em and strong, which
      // in Markdown may be opened and closed in different order, so
      // that order of the marks for the token matches the order in
      // active.
      outer: for (let i = 0; i < len; i++) {
        const mark = marks[i];
        if (!this.getMark(mark.type.name).mixable) {break;}
        for (let j = 0; j < active.length; j++) {
          const other = active[j];
          if (!this.getMark(other.type.name).mixable) {break;}
          if (mark.eq(other)) {
            if (i > j) {marks = marks.slice(0, j).concat(mark).concat(marks.slice(j, i)).concat(marks.slice(i + 1, len));}
            else if (j > i) {marks = marks.slice(0, i).concat(marks.slice(i + 1, j)).concat(mark).concat(marks.slice(j, len));}
            continue outer;
          }
        }
      }

      // Find the prefix of the mark set that didn't change
      let keep = 0;
      while (keep < Math.min(active.length, len) && marks[keep].eq(active[keep])) {++keep;}

      let leading = trailing;
      trailing = '';
      // If whitespace has to be expelled from the node, adjust
      // leading and trailing accordingly.
      if (node && node.isText && marks.length > keep && this.getMark(marks[marks.length - 1].type.name)?.expelEnclosingWhitespace) {
        const [, lead, rest] = /^(\s*)(.*)$/m.exec(node.text!)!;
        if (lead) {
          leading += lead;
          node = rest ? (node as unknown as { withText(t: string): PMNode }).withText(rest) : null;
          if (!node) {marks = active;}
        }
      }
      if (node && node.isText && marks.length) {
        for (let i = marks.length - 1; i >= 0; i--) {
          const mark = marks[i];
          if (!this.getMark(mark.type.name)?.expelEnclosingWhitespace) {break;}
          if (!this.isMarkAhead(parent, index + 1, mark)) {
            const [, rest, trail] = /^(.*?)(\s*)$/m.exec(node.text!)!;
            if (trail) {
              trailing = trail;
              node = rest ? (node as unknown as { withText(t: string): PMNode }).withText(rest) : null;
              if (!node) {marks = active;}
            }
            break;
          }
        }
      }

      // Close the marks that need to be closed
      if (node || index === parent.childCount) {
        while (keep < active.length) {this.text(this.markString(active.pop()!, false, parent, index), false);}
      }

      // Output any previously expelled trailing whitespace outside the marks
      if (leading) {this.text(leading);}

      // Open the marks that need to be opened
      if (node) {
        while (active.length < len) {
          const add = marks[active.length];
          active.push(add);
          this.text(this.markString(add, true, parent, index), false);
          this.atBlockStart = false;
        }

        // Render the node. Special case code marks, since their content
        // may not be escaped.
        if (noEsc && node.isText) {
          this.text(this.markString(inner!, true, parent, index) + node.text +
                    this.markString(inner!, false, parent, index + 1), false);
        } else {
          this.render(node, parent, index);
        }
        this.atBlockStart = false;
        if (node.isText && node.nodeSize > 0) {this.atBlockStart = false;}
      }
    };
    parent.forEach(progress);
    progress(null, 0, parent.childCount);
    this.atBlockStart = false;
  }

  renderList(node: PMNode, delim: string, firstDelim: (index: number) => string): void {
    if (this.closed && this.closed.type === node.type) {this.flushClose(3);}
    else if (this.inTightList) {this.flushClose(1);}

    const isTight = typeof node.attrs.tight !== 'undefined' ? node.attrs.tight : this.options.tightLists;
    const prevTight = this.inTightList;
    this.inTightList = isTight;
    node.forEach((child, _, i) => {
      if (i && isTight) {this.flushClose(1);}
      this.wrapBlock(delim, firstDelim(i), node, () => this.render(child, node, i));
    });
    this.inTightList = prevTight;
  }

  esc(str: string, startOfLine = false): string {
    str = str.replace(
      /[`*\\~[\]_]/g,
      (m, i) => m === '_' && i > 0 && i + 1 < str.length && str[i - 1].match(/\w/) && str[i + 1].match(/\w/) ? m : '\\' + m
    );
    if (startOfLine) {str = str.replace(/^(\+[ ]|[-*>])/, '\\$&').replace(/^(\s*)(#{1,6})(\s|$)/, '$1\\$2$3').replace(/^(\s*\d+)\.\s/, '$1\\. ');}
    if (this.options.escapeExtraCharacters) {str = str.replace(this.options.escapeExtraCharacters, '\\$&');}
    return str;
  }

  quote(str: string): string {
    const wrap = str.indexOf('"') === -1 ? '""' : str.indexOf("'") === -1 ? "''" : '()';
    return wrap[0] + str + wrap[1];
  }

  repeat(str: string, n: number): string {
    let out = '';
    for (let i = 0; i < n; i++) {out += str;}
    return out;
  }

  markString(mark: Mark, open: boolean, parent: PMNode, index: number): string {
    // tiptap-markdown: record where an emphasis run opens and closes in `out`.
    const tracked = this.marks[mark.type.name];
    if (tracked?.expelEnclosingWhitespace) {
      if (open) {
        this.inlines.push({ start: this.out.length, delimiter: tracked.open as string });
      } else {
        const top = this.inlines.pop();
        this.inlines.push({ ...top, end: this.out.length });
      }
    }
    const info = this.getMark(mark.type.name);
    const value = open ? info.open : info.close;
    return typeof value === 'string' ? value : value(this, mark, parent, index);
  }

  getEnclosingWhitespace(text: string): { leading?: string; trailing?: string } {
    return {
      leading: (text.match(/^(\s+)/) || [undefined])[0],
      trailing: (text.match(/(\s+)$/) || [undefined])[0],
    };
  }

  isMarkAhead(parent: PMNode, index: number, mark: Mark): boolean {
    for (;; index++) {
      if (index >= parent.childCount) {return false;}
      const next = parent.child(index);
      if (next.type.name !== this.options.hardBreakNodeName && (!next.text || /\S/.test(next.text))) {
        for (let i = next.marks.length - 1; i >= 0; i--) {
          const m = next.marks[i];
          if (m.eq(mark)) {return true;}
          if (!this.getMark(m.type.name)?.mixable) {break;}
        }
        return false;
      }
      index++;
    }
  }
}

interface TiptapMarkdownStorage {
  serializer: { nodes: { [node: string]: NodeSerializer }; marks: { [mark: string]: MarkSerializerSpec }; serialize(content: PMNode): string };
  parser: { md: InlineDelimScanner };
}

/**
 * Make tiptap-markdown's serializer (`storage.markdown.serializer`, used by
 * `getMarkdown()` and every direct `serialize` call) render with
 * `StableMarkdownSerializerState`. Call from the Markdown extension's
 * `onBeforeCreate`, after tiptap-markdown has set up its storage.
 */
export function useStableMarkdownSerializer(storage: TiptapMarkdownStorage): void {
  const serializer = storage.serializer;
  serializer.serialize = (content: PMNode): string => {
    const state = new StableMarkdownSerializerState(serializer.nodes, serializer.marks, { hardBreakNodeName: 'hardBreak' }, storage.parser.md);
    state.renderContent(content);
    return state.out;
  };
}

/** tiptap-markdown's `Markdown` extension, serializing with `StableMarkdownSerializerState`. */
export const StableMarkdown = Markdown.extend({
  onBeforeCreate(event) {
    this.parent?.(event);
    useStableMarkdownSerializer((this.editor.storage as unknown as { markdown: TiptapMarkdownStorage }).markdown);
  },
});
