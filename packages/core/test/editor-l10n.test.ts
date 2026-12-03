/**
 * The editor factory's own labels go through l10n: with a bundle set they come
 * out translated, including the callout kinds tagged with l10n.mark at load.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createMikeDownEditor, type MikeDownEditorHandle } from '../src/index';
import { setMikeDownStrings } from '../src/shared/l10n';
import { hideToolbarDropdown } from '../src/toolbar-dropdown';
import { stubLayoutMeasurement } from '../../../test/harness/webviewHarness';

stubLayoutMeasurement();

let handle: MikeDownEditorHandle | null = null;
let el: HTMLElement | null = null;

afterEach(() => {
  hideToolbarDropdown();
  handle?.destroy();
  el?.remove();
  handle = null;
  el = null;
  setMikeDownStrings(null);
});

function mount(strings?: Record<string, string>): HTMLElement {
  el = document.createElement('div');
  document.body.appendChild(el);
  handle = createMikeDownEditor(el, { host: { onChange() {} }, initialMarkdown: '# Hi\n\nBody\n', ...(strings ? { strings } : {}) });
  return el;
}

describe('editor labels through l10n', () => {
  it('shows the English labels without a bundle', () => {
    const root = mount();
    expect(root.querySelector('.mikedown-toolbar')?.getAttribute('aria-label')).toBe('Formatting toolbar');
    expect(root.querySelector('.ProseMirror')?.getAttribute('aria-label')).toBe('Document text');
    expect(root.querySelector('button[data-action="settings"]')?.getAttribute('aria-label')).toBe('Settings');
  });

  it('translates toolbar, surface and callout labels with a bundle', () => {
    const root = mount({
      'Formatting toolbar': 'Barre de mise en forme',
      'Document text': 'Texte du document',
      'Settings': 'Réglages',
      'Warning': 'Avertissement',
    });
    expect(root.querySelector('.mikedown-toolbar')?.getAttribute('aria-label')).toBe('Barre de mise en forme');
    expect(root.querySelector('.ProseMirror')?.getAttribute('aria-label')).toBe('Texte du document');
    expect(root.querySelector('button[data-action="settings"]')?.getAttribute('aria-label')).toBe('Réglages');

    root.querySelector<HTMLButtonElement>('button[data-action="listBlock"]')!.click();
    const titles = Array.from(document.querySelectorAll<HTMLElement>('#toolbar-dropdown [title]')).map((n) => n.title);
    expect(titles).toContain('Avertissement');
    expect(titles).toContain('Note');
  });
});
