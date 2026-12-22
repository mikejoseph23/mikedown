/**
 * Text the user did not touch comes back as written: emoticons (`<3`, `:)`)
 * are plain text, never turned into a `:shortcode:`, and a `*` with spaces
 * around it saves without a backslash wherever that is safe.
 */
import { afterEach, describe, expect, it } from 'vitest';
import shortcuts from 'markdown-it-emoji/lib/data/shortcuts.mjs';
import { createMikeDownEditor, NoopHost, type MikeDownEditorHandle, type MikeDownHost } from '../src/index';
import { escapeMarkdownText } from '../src/markdownEscape';
import { stubLayoutMeasurement } from '../../../test/harness/webviewHarness';

stubLayoutMeasurement();

const mounted: Array<{ handle: MikeDownEditorHandle; el: HTMLElement }> = [];

function mount(markdown = '') {
  const changes: string[] = [];
  const host: MikeDownHost = Object.assign(new NoopHost(), { onChange: (md: string) => { changes.push(md); } });
  const el = document.createElement('div');
  document.body.appendChild(el);
  const handle = createMikeDownEditor(el, { host, initialMarkdown: markdown });
  mounted.push({ handle, el });
  return { handle, changes, el };
}

afterEach(() => {
  while (mounted.length) {
    const { handle, el } = mounted.pop()!;
    handle.destroy();
    el.remove();
  }
});

/** Load `md`, add a paragraph at the end, and return the first part of what is saved. */
function untouched(md: string): string {
  const { handle, changes } = mount(md);
  handle.tiptap.commands.insertContentAt(handle.tiptap.state.doc.content.size, { type: 'paragraph', content: [{ type: 'text', text: 'EDIT' }] });
  const saved = changes[changes.length - 1];
  expect(saved.endsWith('\n\nEDIT')).toBe(true);
  return saved.slice(0, -'\n\nEDIT'.length);
}

const EMOTICONS = Object.values(shortcuts as Record<string, string[]>).flat();
/** Emoticons with a character markdown escapes anyway (`:*`, `]:(`, `<\3`): checked for meaning, not spelling. */
const ESCAPED = /[*\]\\]/;

describe('emoticons are text', () => {
  it.each(['I <3 music', 'Hi :) there', 'Hi :-) there', 'Bye ;)', ':D', '8-) and x-)', '</3', ':/ hmm', ':P', ':$ :s'])(
    'saves %j as written', (md) => {
      expect(untouched(md)).toBe(md);
    });

  it('covers every emoticon markdown-it-emoji knows', () => {
    const plain = EMOTICONS.filter((x) => !ESCAPED.test(x)).map((e) => `a ${e} b`);
    expect(untouched(plain.join('\n\n'))).toBe(plain.join('\n\n'));
    const escaped = EMOTICONS.filter((x) => ESCAPED.test(x)).map((e) => `a ${e} b`);
    const saved = untouched(escaped.join('\n\n'));
    expect(saved).not.toMatch(/:[a-z_]{3,}:/);
    expect(mount(saved).handle.tiptap.getText({ blockSeparator: '\n' })).toBe(mount(escaped.join('\n\n')).handle.tiptap.getText({ blockSeparator: '\n' }));
  });

  it('shows the emoticon as typed', () => {
    const { handle, el } = mount('I <3 you');
    expect(handle.tiptap.getText()).toBe('I <3 you');
    expect(el.querySelector('[data-emoji-shortcode]')).toBeNull();
  });

  it('keeps shortcodes the user wrote or picked', () => {
    expect(untouched('I :heart: music :smile:')).toBe('I :heart: music :smile:');
    const { handle, el } = mount(':heart:');
    expect(el.querySelector('[data-emoji-shortcode="heart"]')?.textContent).toBe('❤️');
    handle.tiptap.commands.insertContentAt(handle.tiptap.state.doc.content.size - 1, { type: 'emoji', attrs: { shortcode: 'tada' } });
    expect(handle.getMarkdown()).toBe(':heart::tada:');
  });
});

describe('a spaced asterisk', () => {
  it.each(['5 * 3', '5 * 3 * 2 = 30', 'a * b *c* * d', '**5 * 3** * 2 * x', '- 5 * 3', '> 5 * 3', '# 5 * 3', '1. a * b'])(
    'saves %j as written', (md) => { expect(untouched(md)).toBe(md); });

  it('stays escaped where it could mean something', () => {
    for (const line of ['* a', ' * a', '* * *', '  * * *', '- * a', '1) * a', '1. * a', '+ * a', '# * a', '> * a']) {
      expect(escapeMarkdownText(line, { startOfLine: true })).toContain('\\*');
    }
    // No space on one side, or the edge of the run (its neighbour is unknown).
    for (const text of ['a *b', 'a* b', 'a*b', 'a *', '* b', 'a ** b']) {
      expect(escapeMarkdownText(text)).not.toMatch(/(^|[^\\])\*/);
    }
  });

  it('stays escaped when only whitespace or a block marker is on the line so far', () => {
    const { handle } = mount();
    const editor = handle.tiptap as any;
    const save = (json: any) => editor.storage.markdown.serializer.serialize(editor.schema.nodeFromJSON({ type: 'doc', content: [json] }));
    const t = (text: string, mark?: string) => ({ type: 'text', text, ...(mark ? { marks: [{ type: mark }] } : {}) });
    const p = (...content: any[]) => ({ type: 'paragraph', content });
    expect(save(p(t(' '), t(' ', 'italic'), t(' * a')))).toContain('\\*');
    expect(save({ type: 'footnoteDef', attrs: { label: '1' }, content: [p(t(' * a'))] })).toContain('\\*');
    expect(save(p(t('a'), { type: 'hardBreak' }, t(' * b')))).toContain('\\*');
    expect(save(p(t('a'), { type: 'hardBreak' }, t('b * c')))).toContain('b * c');
  });

  /**
   * Proof by exhaustion: every line of up to three of these words, alone and
   * next to bold or italic text, reads back (through the editor's own parser)
   * as the same text, with no emphasis, list or rule it did not have.
   */
  it('reads back unchanged for every short combination', () => {
    const { handle } = mount();
    const editor = handle.tiptap as any;
    const { serializer, parser } = editor.storage.markdown;
    const words = ['*', '**', '*a', 'a*', 'a', '-', '1.'];
    const failures: string[] = [];
    let bare = 0;
    const check = (content: any[], text: string, html: string) => {
      const saved: string = serializer.serialize(editor.schema.nodeFromJSON({ type: 'doc', content: [{ type: 'paragraph', content }] }));
      const back = parser.md.render(saved).trim();
      if (back !== `<p>${html}</p>`) {failures.push(`${JSON.stringify(text)} saved as ${JSON.stringify(saved)} reads back as ${back}`);}
      return saved;
    };
    const text = (t: string, mark?: string) => ({ type: 'text', text: t, ...(mark ? { marks: [{ type: mark }] } : {}) });
    const walk = (list: string[]) => {
      const s = list.join(' ');
      if (s.includes('*')) {
        if (/(^|[^\\])\*/.test(check([text(s)], s, s))) {bare++;}
        for (const [mark, tag] of [['bold', 'strong'], ['italic', 'em']]) {
          check([text('x', mark), text(` ${s}`)], s, `<${tag}>x</${tag}> ${s}`);
          check([text(`${s} `), text('x', mark)], s, `${s} <${tag}>x</${tag}>`);
          check([text('q '), text(s, mark), text(' q')], s, `q <${tag}>${s}</${tag}> q`);
        }
      }
      if (list.length < 3) {for (const w of words) {walk([...list, w]);}}
    };
    for (const w of words) {walk([w]);}
    expect(failures).toEqual([]);
    expect(bare).toBeGreaterThan(20);
  });
});
