/**
 * Core saves with its own copy of prosemirror-markdown 1.14.0's serializer
 * state (markdownSerializerState.ts), so the output does not change with the
 * prosemirror-markdown version an app resolves. On 1.14.1+ upstream's state
 * added a blank line after lists, quotes and fences and lost table cell marks.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createMikeDownEditor, NoopHost, type MikeDownEditorHandle } from '../src/index';
import { stubLayoutMeasurement } from '../../../test/harness/webviewHarness';

stubLayoutMeasurement();

const mounted: Array<{ handle: MikeDownEditorHandle; el: HTMLElement }> = [];

afterEach(async () => {
  await new Promise(r => setTimeout(r, 20));
  while (mounted.length) {
    const { handle, el } = mounted.pop()!;
    try { handle.destroy(); } catch { /* already destroyed */ }
    el.remove();
  }
});

function mount(markdown: string): MikeDownEditorHandle {
  const el = document.createElement('div');
  document.body.appendChild(el);
  const handle = createMikeDownEditor(el, { host: new NoopHost(), initialMarkdown: markdown });
  mounted.push({ handle, el });
  return handle;
}

/** Load, edit at the start (so the document is serialized, not echoed), undo the edit in the text. */
function editedRoundTrip(markdown: string): string {
  const handle = mount(markdown);
  handle.tiptap.commands.focus('start');
  handle.tiptap.commands.insertContent('X');
  return handle.getMarkdown().replace('X', '');
}

const article = [
  '# Notes',
  '',
  'Intro with a footnote[^1] and **bold *mixed* text**.',
  '',
  '- [ ] open task',
  '- [x] done task',
  '',
  '> A quote',
  '> on two lines',
  '',
  '```ts',
  'const x = 1;',
  '```',
  '',
  '| Name | Value |',
  '| --- | ---: |',
  '| **a** | `1` |',
  '| b | 2 |',
  '',
  '$$',
  'E = mc^2',
  '$$',
  '',
  '[^1]: The footnote.',
  '',
].join('\n');

describe('markdown serializer state', () => {
  it('round-trips a task list, quote, fence, table, display math and footnote unchanged', () => {
    expect(editedRoundTrip(article)).toBe(article);
  });

  it('adds no blank line after a document that ends in a block', () => {
    for (const md of ['- [ ] task', '> quote', '```\ncode\n```', '# Heading']) {
      const handle = mount(md);
      const storage = (handle.tiptap.storage as unknown as { markdown: { serializer: { serialize(doc: unknown): string } } }).markdown;
      expect(storage.serializer.serialize(handle.tiptap.state.doc)).toBe(md);
    }
  });

  it('keeps marks in table cells', () => {
    const md = '| a | b |\n| --- | --- |\n| **x** | *y* |\n';
    expect(editedRoundTrip(md)).toBe(md);
  });
});
