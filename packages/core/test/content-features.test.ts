/**
 * `features` switches for block and inline types: a type that is off is gone
 * from the toolbar, the slash, context and keyboard routes, typing and pasting,
 * and a document that already has it still loads, shows and saves unchanged.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BASIC_FEATURES, DEFAULT_FEATURES, createMikeDownEditor, NoopHost,
  type MikeDownEditorHandle, type MikeDownFeatures, type MikeDownHost,
} from '../src/index';
import { buildTextMenu } from '../src/contextmenu';
import { CONTENT_FEATURES } from '../src/content-features';
import { closeSlashMenu } from '../src/slashcommands';
import { hideToolbarDropdown } from '../src/toolbar-dropdown';
import { stubLayoutMeasurement } from '../../../test/harness/webviewHarness';

stubLayoutMeasurement();
Element.prototype.scrollIntoView ??= () => undefined;

const mounted: Array<{ handle: MikeDownEditorHandle; el: HTMLElement }> = [];

function mount(features: Partial<MikeDownFeatures> = {}, markdown = '', host: Partial<MikeDownHost> = {}) {
  const el = document.createElement('div');
  document.body.appendChild(el);
  const handle = createMikeDownEditor(el, { host: Object.assign(new NoopHost(), host), features, initialMarkdown: markdown });
  mounted.push({ handle, el });
  return { el, handle, editor: handle.tiptap };
}

afterEach(() => {
  closeSlashMenu();
  hideToolbarDropdown();
  document.querySelectorAll('#mikedown-context-menu, #mikedown-settings-overlay, #mikedown-table-picker, #mikedown-link-dialog-overlay, #mikedown-image-dialog-overlay, #mikedown-emoji-picker').forEach((n) => n.remove());
  while (mounted.length) {
    const { handle, el } = mounted.pop()!;
    handle.destroy();
    el.remove();
  }
  vi.restoreAllMocks();
});

const ALL_OFF = Object.fromEntries(CONTENT_FEATURES.map((f) => [f, false])) as Partial<MikeDownFeatures>;

/** One of everything. */
const EVERYTHING = `# Title

## Section **two**

A [link](https://example.com), ~~old~~, ==new==, \`code\`, :heart:, [[Note]], $x^2$ and a note[^1].

> A quote

> [!TIP]
> A callout

- one
- two

1. first
2. second

- [ ] open
- [x] done

\`\`\`js
let a = 1;
\`\`\`

\`\`\`mermaid
graph TD
\`\`\`

$$
y = x
$$

| a | b |
| --- | --- |
| 1 | 2 |

---

![pic](./pic.png)

[^1]: The note.`;

/** Type like a user: every character through the input rules. */
function type(handle: MikeDownEditorHandle, text: string): void {
  const { view } = handle.tiptap;
  for (const ch of text) {
    const { from, to } = view.state.selection;
    if (!view.someProp('handleTextInput', (f) => f(view, from, to, ch, () => view.state.tr.insertText(ch, from, to)))) {
      view.dispatch(view.state.tr.insertText(ch, from, to));
    }
  }
}

function press(handle: MikeDownEditorHandle, key: string, mods: KeyboardEventInit = {}): KeyboardEvent {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...mods });
  handle.tiptap.view.dom.dispatchEvent(e);
  return e;
}

function paste(handle: MikeDownEditorHandle, data: Record<string, string>): void {
  const clipboardData = { files: [], items: [], types: Object.keys(data), getData: (t: string) => data[t] ?? '' };
  const event = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'clipboardData', { value: clipboardData });
  handle.tiptap.view.dom.dispatchEvent(event);
}

function types(handle: MikeDownEditorHandle): Set<string> {
  const out = new Set<string>();
  handle.tiptap.state.doc.descendants((n) => { out.add(n.type.name); n.marks.forEach((m) => out.add(m.type.name)); });
  return out;
}

const toolbarIds = (el: HTMLElement) => Array.from(el.querySelectorAll<HTMLElement>('.mikedown-toolbar button')).map((b) => b.dataset.action);

function dropdownLabels(el: HTMLElement, id: string): string[] {
  el.querySelector<HTMLElement>(`.mikedown-toolbar [data-action="${id}"]`)!.click();
  const items = document.querySelectorAll<HTMLElement>('#toolbar-dropdown [role^="menuitem"], #toolbar-dropdown button');
  const labels = Array.from(items).map((b) => (b.getAttribute('aria-label') || b.dataset.tip || b.title || b.textContent || '').trim());
  hideToolbarDropdown();
  return labels;
}

function slashIds(handle: MikeDownEditorHandle): string[] {
  handle.tiptap.commands.setContent('');
  handle.tiptap.emit('focus', { editor: handle.tiptap, event: new FocusEvent('focus'), transaction: handle.tiptap.state.tr });
  type(handle, '/');
  const ids = Array.from(document.querySelectorAll<HTMLElement>('.mikedown-portal [data-id], .mikedown-portal [data-command-id]')).map((n) => n.dataset.id ?? n.dataset.commandId ?? '');
  const labels = Array.from(document.querySelectorAll<HTMLElement>('.mikedown-portal [role="option"]')).map((n) => n.textContent ?? '');
  closeSlashMenu();
  return ids.length ? ids : labels;
}

describe('defaults', () => {
  it('every content type is on', () => {
    for (const f of CONTENT_FEATURES) {expect(DEFAULT_FEATURES[f], f).toBe(true);}
    expect(DEFAULT_FEATURES.settingsButton).toBe(true);
  });

  it('the plain editor is not restricted', () => {
    const { editor } = mount();
    expect(editor.options.enableInputRules).toBe(true);
    expect(editor.options.enablePasteRules).toBe(true);
    expect(editor.extensionManager.extensions.some((e) => e.name === 'contentFeatures')).toBe(false);
  });
});

describe('existing content', () => {
  it.each([['everything on', {}], ['everything off', ALL_OFF], ['basic', BASIC_FEATURES]] as Array<[string, Partial<MikeDownFeatures>]>)(
    'loads and saves unchanged after an edit: %s', (_n, features) => {
      const { editor, handle } = mount(features, EVERYTHING);
      const names = ['heading', 'blockquote', 'callout', 'bulletList', 'orderedList', 'taskList', 'codeBlock', 'table', 'horizontalRule', 'image', 'footnoteDef', 'footnoteRef', 'link', 'strike', 'highlight', 'code', 'emoji', 'wikilink'];
      for (const n of names) {expect(types(handle), n).toContain(n);}
      editor.commands.insertContentAt(editor.state.doc.content.size, { type: 'paragraph', content: [{ type: 'text', text: 'END' }] });
      expect(handle.getMarkdown()).toBe(`${EVERYTHING}\n\nEND`);
    });

  it('can be edited in place, and taken off again', () => {
    const { editor, handle } = mount({ headings: false, strikethrough: false, blockquotes: false }, '# Title\n\n~~old~~\n\n> quote');
    editor.commands.setTextSelection(3);
    type(handle, 'x');
    expect(handle.getMarkdown()).toContain('# Tixtle');
    editor.commands.toggleHeading({ level: 1 });
    editor.commands.setTextSelection(11);
    editor.commands.toggleStrike();
    expect(handle.getMarkdown()).not.toContain('# ');
    editor.commands.setTextSelection(editor.state.doc.content.size - 4);
    expect(editor.isActive('blockquote')).toBe(true);
    editor.commands.toggleBlockquote();
    expect(handle.getMarkdown()).not.toContain('>');
  });
});

describe('typing', () => {
  const CASES: Array<[string, keyof MikeDownFeatures, string, string]> = [
    ['heading', 'headings', '# x', 'heading'], ['bullet', 'lists', '- x', 'bulletList'], ['numbered', 'lists', '1. x', 'orderedList'],
    ['quote', 'blockquotes', '> x', 'blockquote'], ['code block', 'codeBlocks', '``` ', 'codeBlock'],
    ['rule', 'horizontalRules', '---', 'horizontalRule'], ['image', 'images', '![a](b.png)', 'image'],
    ['strike', 'strikethrough', '~~x~~', 'strike'], ['highlight', 'highlight', '==x==', 'highlight'], ['inline code', 'inlineCode', '`x`', 'code'],
    ['emoji', 'emoji', ':heart:', 'emoji'], ['wikilink', 'wikilinks', '[[Note]]', 'wikilink'], ['math', 'math', '$x$ ', 'mathInline'],
    ['footnote', 'footnotes', 'a[^1]', 'footnoteRef'],
  ];
  it.each(CASES)('%s: works when on, stays text when off', (_n, feature, text, node) => {
    const on = mount();
    type(on.handle, text);
    expect(types(on.handle), 'on').toContain(node);
    const off = mount({ [feature]: false });
    type(off.handle, text);
    expect(types(off.handle), 'off').not.toContain(node);
    expect(off.editor.getText()).toBe(text);
    // The rest still works.
    off.editor.commands.setContent('');
    type(off.handle, '**b**');
    expect(types(off.handle)).toContain('bold');
  });

  it('task lists: `[ ] ` stays text, and `- [ ] ` is a plain bullet', () => {
    const { handle } = mount({ taskLists: false });
    type(handle, '- [ ] x');
    expect(types(handle)).toContain('bulletList');
    expect(types(handle)).not.toContain('taskList');
  });

  it('[toc] and Enter', () => {
    const on = mount();
    type(on.handle, '[toc]');
    press(on.handle, 'Enter');
    expect(types(on.handle)).toContain('tableOfContents');
    const off = mount({ tableOfContents: false });
    type(off.handle, '[toc]');
    press(off.handle, 'Enter');
    expect(types(off.handle)).not.toContain('tableOfContents');
  });
});

describe('commands and keys', () => {
  it('no command creates a type that is off', () => {
    const { editor, handle } = mount(ALL_OFF, 'word');
    editor.commands.selectAll();
    const c = editor.commands;
    const results = [
      c.toggleHeading({ level: 1 }), c.setHeading({ level: 2 }), c.toggleBulletList(), c.toggleOrderedList(), c.toggleTaskList(),
      c.toggleBlockquote(), c.setBlockquote(), c.toggleCallout('note'), c.setCallout('note'), c.toggleCodeBlock(), c.setCodeBlock(),
      c.insertTable({ rows: 2, cols: 2 }), c.setImage({ src: 'x' }), c.insertFootnote(), c.setHorizontalRule(), c.insertTableOfContents(),
      c.toggleStrike(), c.setStrike(), c.toggleHighlight(), c.setHighlight(), c.toggleCode(), c.setCode(), c.setLink({ href: 'x' }), c.toggleLink({ href: 'x' }),
    ];
    expect(results.every((r) => r === false)).toBe(true);
    expect(handle.getMarkdown()).toBe('word');
    c.toggleBold();
    expect(handle.getMarkdown()).toBe('**word**');
  });

  it('host commands do nothing for a type that is off', () => {
    const { handle } = mount(ALL_OFF, 'word');
    for (const cmd of ['heading1', 'toggleBulletList', 'toggleTaskList', 'toggleStrike', 'toggleHighlight', 'toggleCode', 'insertTable', 'insertLink', 'insertImage', 'openEmojiPicker'] as const) {
      handle.command(cmd);
    }
    expect(handle.getMarkdown()).toBe('word');
    expect(document.querySelector('#mikedown-table-picker, #mikedown-link-dialog-overlay, #mikedown-image-dialog-overlay, #mikedown-emoji-picker')).toBeNull();
  });

  it('Mod-Alt-1 and Mod-K', () => {
    const off = mount({ headings: false, links: false }, 'word');
    press(off.handle, '1', { ctrlKey: true, altKey: true });
    expect(off.handle.getMarkdown()).toBe('word');
    press(off.handle, 'k', { ctrlKey: true });
    expect(document.querySelector('#mikedown-link-dialog-overlay')).toBeNull();
    const on = mount({}, 'word');
    press(on.handle, 'k', { ctrlKey: true });
    expect(document.querySelector('#mikedown-link-dialog-overlay')).not.toBeNull();
  });
});

describe('toolbar', () => {
  it('drops a button when everything behind it is off', () => {
    const ids = toolbarIds(mount(ALL_OFF).el);
    for (const id of ['listBlock', 'link', 'insert', 'emoji']) {expect(ids).not.toContain(id);}
    expect(ids).toContain('textFormat');
  });

  it('drops only the entries that are off', () => {
    const { el } = mount({ headings: false, taskLists: false, callouts: false, tables: false, highlight: false });
    const text = dropdownLabels(el, 'textFormat').join('|');
    expect(text).toContain('Bold');
    expect(text).not.toMatch(/Heading|Highlight/);
    const list = dropdownLabels(el, 'listBlock').join('|');
    expect(list).toContain('Bullet List');
    expect(list).not.toMatch(/Task|Callout|Note/);
    expect(dropdownLabels(el, 'insert').join('|')).not.toContain('Table|');
  });

  it('settingsButton: false hides the button; the host can still open the dialog', () => {
    const { el, handle } = mount({ settingsButton: false });
    expect(toolbarIds(el)).not.toContain('settings');
    handle.command('openSettings');
    expect(document.querySelector('.settings-modal')).not.toBeNull();
    expect(toolbarIds(mount().el)).toContain('settings');
  });
});

describe('slash menu', () => {
  it('leaves out what is off, per editor', () => {
    const off = mount({ headings: false, tables: false, callouts: false, math: false, mermaid: false });
    const labels = slashIds(off.handle).join('|');
    expect(labels).toMatch(/Bullet|bullet/);
    expect(labels).not.toMatch(/Heading|Table\b(?! of)|callout|Math|Mermaid|h1/);
    expect(slashIds(mount().handle).join('|')).toMatch(/Heading|h1/);
    expect(slashIds(off.handle).join('|')).not.toMatch(/Heading|h1/);
  });

  it('off in one editor leaves it on in another', () => {
    const on = mount();
    const off = mount({ slashCommands: false });
    expect(slashIds(on.handle).length).toBeGreaterThan(5);
    expect(slashIds(off.handle)).toEqual([]);
    expect(slashIds(on.handle).length).toBeGreaterThan(5);
  });
});

describe('context menu', () => {
  const labels = (features?: MikeDownFeatures) => {
    const { editor } = mount();
    const flat = (list: any[]): string[] => list.flatMap((e) => (e.separator ? ['-'] : [e.label, ...(e.submenu ? flat(e.items) : [])]));
    return flat(buildTextMenu(editor, features ? { features } as any : undefined));
  };
  it('has everything by default', () => {
    expect(labels({ ...DEFAULT_FEATURES })).toEqual(labels());
  });
  it('drops what is off, and empty groups with it', () => {
    const got = labels({ ...DEFAULT_FEATURES, ...ALL_OFF } as MikeDownFeatures);
    expect(got).toEqual(['Bold', 'Italic']);
  });
});

describe('pasting', () => {
  const HTML = '<h2>Head</h2><p>See <a href="https://a.b">site</a> <s>gone</s> <mark>hi</mark> <code>c()</code></p><blockquote><p>quoted</p></blockquote>'
    + '<ul><li>one<ul><li>deep</li></ul></li></ul><pre><code>x = 1\ny = 2</code></pre><table><tr><th>a</th><th>b</th></tr><tr><td>1</td><td>2</td></tr></table><hr><p><img src="https://a.b/p.png" alt="pic"></p>';

  it('keeps the text and drops the types that are off', () => {
    const { handle, editor } = mount(ALL_OFF);
    paste(handle, { 'text/html': HTML, 'text/plain': 'x' });
    expect([...types(handle)].filter((t) => !['paragraph', 'text', 'hardBreak'].includes(t))).toEqual([]);
    const text = editor.state.doc.textBetween(0, editor.state.doc.content.size, '\n', '\n');
    for (const t of ['Head', 'site', 'gone', 'hi', 'c()', 'quoted', 'one', 'deep', 'x = 1', 'y = 2', 'a', 'b', '1', '2', 'pic']) {expect(text).toContain(t);}
  });

  it('keeps the types that are on', () => {
    const { handle } = mount(BASIC_FEATURES);
    paste(handle, { 'text/html': HTML, 'text/plain': 'x' });
    expect(types(handle)).toContain('bulletList');
    expect(types(handle)).toContain('link');
    expect(types(handle)).not.toContain('heading');
    expect(types(handle)).not.toContain('table');
  });

  it('changes nothing by default', () => {
    const { handle } = mount();
    paste(handle, { 'text/html': HTML, 'text/plain': 'x' });
    for (const t of ['heading', 'link', 'strike', 'highlight', 'code', 'blockquote', 'bulletList', 'codeBlock', 'table', 'horizontalRule', 'image']) {expect(types(handle), t).toContain(t);}
  });

  it('a text table and code from VS Code stay text', () => {
    const table = mount({ tables: false });
    paste(table.handle, { 'text/plain': '| a | b |\n| --- | --- |\n| 1 | 2 |' });
    expect(types(table.handle)).not.toContain('table');
    expect(table.editor.getText()).toContain('| 1 | 2 |');
    const code = mount({ codeBlocks: false });
    paste(code.handle, { 'text/plain': 'let a;\nlet b;', 'vscode-editor-data': '{"mode":"javascript"}' });
    expect(types(code.handle)).not.toContain('codeBlock');
    expect(code.editor.getText()).toContain('let b;');
  });

  it('a pasted URL is not linked when links are off', () => {
    const { handle, editor } = mount({ links: false }, 'word');
    editor.commands.selectAll();
    paste(handle, { 'text/plain': 'https://example.com' });
    expect(types(handle)).not.toContain('link');
    expect(editor.getText()).toContain('https://example.com');
  });

  it('a pasted image file is not uploaded when images are off', () => {
    const uploadImage = vi.fn(async () => ({ src: 'x.png', alt: '' }));
    const { handle } = mount({ images: false }, '', { uploadImage });
    const file = new File([new Uint8Array([1])], 'a.png', { type: 'image/png' });
    const event = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'clipboardData', { value: { files: Object.assign([file], { item: () => file }), items: [], types: ['Files'], getData: () => '' } });
    handle.tiptap.view.dom.dispatchEvent(event);
    expect(uploadImage).not.toHaveBeenCalled();
  });
});

describe('math', () => {
  it('off in one editor leaves it on in another', async () => {
    const on = mount({}, '$x$');
    const off = mount({ math: false }, '$x$');
    expect(off.el.querySelector('.is-raw')).not.toBeNull();
    // KaTeX loads on the first formula.
    await vi.waitFor(() => expect(on.el.querySelector('.is-raw')).toBeNull(), 4000);
    expect(off.el.querySelector('.is-raw')).not.toBeNull();
  });
});

describe('BASIC_FEATURES', () => {
  it('is bold, italic, lists and links', () => {
    const { el } = mount(BASIC_FEATURES);
    expect(toolbarIds(el)).toEqual(expect.arrayContaining(['textFormat', 'listBlock', 'link', 'undo', 'redo']));
    for (const id of ['insert', 'emoji', 'sourceToggle', 'settings']) {expect(toolbarIds(el)).not.toContain(id);}
    expect(dropdownLabels(el, 'textFormat')).toEqual(['Bold', 'Italic']);
    // (The numbered icon is the text "123".)
    expect(dropdownLabels(el, 'listBlock').map((l) => l.replace(/^123/, ''))).toEqual(['Bullet List', 'Ordered List']);
  });

  it('can be extended', () => {
    const { handle } = mount({ ...BASIC_FEATURES, headings: true });
    type(handle, '# x');
    expect(types(handle)).toContain('heading');
  });
});
