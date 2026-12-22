/**
 * A bound editor inside a web form: a pending change is reported before the
 * form submits, on demand with `flush()`, and never for a load.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { bindMikeDownValue, type MikeDownBinding, type MikeDownBindingOptions } from '../src/binding';
import { stubLayoutMeasurement } from '../../../test/harness/webviewHarness';

stubLayoutMeasurement();

let binding: MikeDownBinding | null = null;

function mount(html: string, opts: MikeDownBindingOptions = {}) {
  document.body.innerHTML = html;
  const form = document.querySelector('form')!;
  const log: string[] = [];
  form.addEventListener('submit', (e) => { e.preventDefault(); log.push('submit'); });
  binding = bindMikeDownValue(document.querySelector<HTMLElement>('#host')!, {
    initialValue: 'Hello',
    onValue: (md) => log.push(md),
    ...opts,
  });
  return { form, log, b: binding };
}

function type(b: MikeDownBinding, text: string): void {
  b.handle.tiptap.commands.insertContentAt(b.handle.tiptap.state.doc.content.size - 1, text);
}

const press = (selector: string, key: string) =>
  document.querySelector(selector)!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, composed: true }));

const FORM = '<form><input id="name"><div id="host"></div><button id="go">Go</button><button id="other" type="button">x</button></form>';

afterEach(() => {
  binding?.destroy();
  binding = null;
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('flush', () => {
  it('is on the handle too, which every wrapper hands out', () => {
    const { b, log } = mount(FORM);
    b.handle.flush();
    expect(log).toEqual([]);
    type(b, '!');
    b.handle.flush();
    expect(log).toEqual(['Hello!']);
    b.handle.flush();
    expect(log).toEqual(['Hello!']);
  });

  it('never reports a load', () => {
    const { b, log } = mount(FORM);
    b.setValue('* odd   markdown\n* <3');
    b.flush();
    b.handle.flush();
    document.querySelector<HTMLElement>('#go')!.click();
    expect(log).toEqual(['submit']);
  });
});

describe('a surrounding form', () => {
  it('gets the change before it submits from a button', () => {
    const { b, log } = mount(FORM);
    type(b, '!');
    document.querySelector<HTMLElement>('#go')!.click();
    expect(log).toEqual(['Hello!', 'submit']);
  });

  it('has it by the time the button\'s own click handler runs', () => {
    const { b, log } = mount(FORM);
    document.querySelector('#go')!.addEventListener('click', () => log.push('click'));
    type(b, '!');
    document.querySelector<HTMLElement>('#go')!.click();
    expect(log).toEqual(['Hello!', 'click', 'submit']);
  });

  it('gets it on Enter in another field, before the keydown handlers', () => {
    const { b, log } = mount(FORM);
    type(b, '!');
    press('#name', 'a');
    expect(log).toEqual([]);
    press('#name', 'Enter');
    expect(log).toEqual(['Hello!']);
  });

  it('gets it on requestSubmit()', () => {
    const { b, form, log } = mount(FORM);
    type(b, '!');
    form.requestSubmit();
    expect(log).toEqual(['Hello!', 'submit']);
  });

  it('gets it from a submit button outside the form', () => {
    const { b, log } = mount('<form id="f"><div id="host"></div></form><button id="go" form="f">Go</button>');
    type(b, '!');
    document.querySelector<HTMLElement>('#go')!.click();
    expect(log).toEqual(['Hello!', 'submit']);
  });

  it('is found through the `form` option when the editor sits outside it', () => {
    const { b, log } = mount('<form id="f"><button id="go">Go</button></form><div id="host"></div>', {
      form: () => document.querySelector('form'),
    });
    type(b, '!');
    document.querySelector<HTMLElement>('#go')!.click();
    expect(log).toEqual(['Hello!', 'submit']);
  });

  it('inside a shadow root works too', () => {
    document.body.innerHTML = '<div id="outer"></div>';
    const shadow = document.querySelector('#outer')!.attachShadow({ mode: 'open' });
    shadow.innerHTML = FORM;
    const log: string[] = [];
    shadow.querySelector('form')!.addEventListener('submit', (e) => { e.preventDefault(); log.push('submit'); });
    binding = bindMikeDownValue(shadow.querySelector<HTMLElement>('#host')!, { initialValue: 'Hello', onValue: (md) => log.push(md) });
    type(binding, '!');
    shadow.querySelector<HTMLElement>('#go')!.click();
    expect(log).toEqual(['Hello!', 'submit']);
  });

  it('leaves the debounce alone for other buttons, other forms and Enter in the editor', () => {
    const { b, log } = mount(`${FORM}<form id="b"><input id="name2"><button id="go2" type="button">Go</button></form>`);
    type(b, '!');
    document.querySelector<HTMLElement>('#other')!.click();
    document.querySelector<HTMLElement>('#go2')!.click();
    press('#name2', 'Enter');
    press('#host .ProseMirror', 'Enter');
    press('#host [data-fr="fr-find-input"]', 'Enter');
    expect(log).toEqual([]);
  });

  it('listens only while a change is waiting', () => {
    const { b } = mount(FORM);
    const add = vi.spyOn(document, 'addEventListener');
    const remove = vi.spyOn(document, 'removeEventListener');
    const count = (spy: typeof add | typeof remove) => spy.mock.calls.filter(([t]) => t === 'submit').length;
    type(b, '!');
    type(b, '!');
    expect(count(add)).toBe(1);
    b.flush();
    expect(count(remove)).toBe(1);
    type(b, '?');
    b.destroy();
    expect(count(add)).toBe(count(remove));
  });
});
