/**
 * Every button core creates says `type="button"`. The default type is
 * `submit`, so inside a web form a toolbar button would submit it.
 */
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { createMikeDownEditor, NoopHost, type MikeDownEditorHandle } from '../src/index';
import { stubLayoutMeasurement } from '../../../test/harness/webviewHarness';

stubLayoutMeasurement();
// jsdom has none; the table picker scrolls its focused cell into view.
Element.prototype.scrollIntoView ??= () => undefined;

const SRC = join(__dirname, '..', 'src');
const files = (readdirSync(SRC, { recursive: true }) as string[]).filter((f) => f.endsWith('.ts') && !f.endsWith('.d.ts'));

/** Buttons in `source` that never get `type="button"`, as `line: code`. */
function untyped(source: string): string[] {
  const lines = source.split('\n');
  const out: string[] = [];
  lines.forEach((line, i) => {
    const report = (): void => { out.push(`${i + 1}: ${line.trim()}`); };
    for (const tag of line.match(/<button\b[^>]*/g) ?? []) {
      if (!/\btype="button"/.test(tag)) {report();}
    }
    // createElement('button'), or a local `el('button', ...)` helper.
    if (/\b(?:createElement|el)(?:<[^>]*>)?\(\s*['"`]button['"`]/.test(line)) {
      const name = /([\w.]+)\s*=\s*[\w.]+\(/.exec(line)?.[1];
      // Set right after creation, where the reader (and this test) can see it.
      if (!name || !new RegExp(`(^|\\s)${name}\\.type = 'button';`).test(lines.slice(i, i + 3).join('\n'))) {report();}
    }
  });
  return out;
}

describe('button types in the source', () => {
  it('finds a button without a type', () => {
    expect(untyped("const b = document.createElement('button');\nb.textContent = 'x';")).toHaveLength(1);
    expect(untyped('x.innerHTML = `<button data-x="1">Go</button>`;')).toHaveLength(1);
    expect(untyped("const b = document.createElement('button');\nb.type = 'button';")).toEqual([]);
    expect(untyped('x.innerHTML = `<button type="button">Go</button>`;')).toEqual([]);
  });

  it('every button sets type="button"', () => {
    expect(files.length).toBeGreaterThan(50);
    const missing = files.flatMap((f) => untyped(readFileSync(join(SRC, f), 'utf8')).map((m) => `${f}:${m}`));
    expect(missing).toEqual([]);
  });
});

describe('an editor inside a form', () => {
  let handle: MikeDownEditorHandle | null = null;
  let form: HTMLFormElement;
  let submits = 0;

  function mount(): void {
    submits = 0;
    form = document.createElement('form');
    form.addEventListener('submit', (e) => { e.preventDefault(); submits++; });
    const el = document.createElement('div');
    form.append(el);
    document.body.append(form);
    handle = createMikeDownEditor(el, { host: new NoopHost(), initialMarkdown: 'Hello', features: { sidebar: true } });
  }

  afterEach(() => {
    handle?.destroy();
    handle = null;
    document.body.innerHTML = '';
  });

  it('no button submits it', () => {
    mount();
    const buttons = Array.from(form.querySelectorAll('button'));
    expect(buttons.length).toBeGreaterThan(15);
    expect(buttons.filter((b) => b.type !== 'button').map((b) => b.outerHTML.slice(0, 80))).toEqual([]);
    for (const b of buttons) {b.click();}
    expect(submits).toBe(0);
  });

  it('Enter in one of the editor\'s own fields does not submit it', () => {
    mount();
    const fields = Array.from(form.querySelectorAll('input'));
    expect(fields.length).toBeGreaterThan(5);
    for (const input of fields) {
      const e = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      input.dispatchEvent(e);
      // Implicit submission is Enter's default action; a prevented keydown has none.
      expect(e.defaultPrevented, input.outerHTML).toBe(true);
    }
    // Other keys, and Enter in the text itself, are left alone.
    const other = new KeyboardEvent('keydown', { key: 'a', bubbles: true, cancelable: true });
    fields[0].dispatchEvent(other);
    expect(other.defaultPrevented).toBe(false);
  });
});
