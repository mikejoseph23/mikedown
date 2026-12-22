/**
 * Value binding for framework wrappers. Every wrapper (React, Vue, Angular,
 * the web component) needs the same glue around the editor: a debounced change
 * callback that reports at once on blur, external writes that load pristine and
 * skip when nothing changed, a theme that can follow the page, and an accessible
 * name for the editable surface. `bindMikeDownValue` holds it once.
 */

import { createMikeDownEditor } from './editor';
import type { MikeDownHost } from './host';
import type { MikeDownEditorHandle, MikeDownOptions } from './types';

export type BindingTheme = 'light' | 'dark' | 'auto';

export interface MikeDownValueInfo {
  /** The surrounding form is about to submit, so a framework that applies state later must apply this one now. */
  beforeSubmit: boolean;
}

export interface MikeDownBindingOptions extends Omit<MikeDownOptions, 'host' | 'initialMarkdown' | 'theme'> {
  /** Loaded as the pristine baseline. Default ''. */
  initialValue?: string;
  /** Quiet time after the last keystroke before `onValue` fires. Default 150. 0 reports at once. */
  debounceMs?: number;
  /** Called with the markdown after the debounce, at once on blur and before the form submits. Not called when the text equals the last value. */
  onValue?: (markdown: string, info: MikeDownValueInfo) => void;
  /**
   * Called when focus leaves the whole control (editor and toolbar), like a native input's blur. Moving into the
   * core's menus and dialogs (`.mikedown-portal`) does not count. A pending change is flushed first.
   */
  onTouched?: () => void;
  /** Start disabled. A disabled binding is read-only too. */
  disabled?: boolean;
  /** Default 'auto'. */
  theme?: BindingTheme;
  /**
   * CSS selector for 'auto': dark when the container, or an ancestor, matches
   * (`html[data-mode=dark]`, `.dark-theme`). Without it 'auto' follows
   * `prefers-color-scheme`.
   */
  darkSelector?: string;
  /** Maps the markdown on its way out (e.g. to preserve brackets). `setValue` compares against its output. */
  outputTransform?: (markdown: string) => string;
  /**
   * The form whose submit reports a pending change first. Default: the form around the container. Only needed when
   * the editor belongs to a form it is not inside of.
   */
  form?: () => HTMLFormElement | null;
  /** Optional host methods (image upload, wikilinks, ...). `onChange` is run before the binding's own. */
  host?: Partial<MikeDownHost>;
}

export interface MikeDownBinding {
  /** The underlying editor handle. */
  readonly handle: MikeDownEditorHandle;
  /** Load an external value as the pristine baseline. Skipped when it equals the current value. */
  setValue(markdown: string): void;
  /**
   * Report a pending change now, synchronously; nothing when there is none (`handle.flush()` does the same). It runs
   * by itself on blur, on destroy and before the surrounding form submits. Call it before reading the value from
   * code that bypasses those, such as `form.submit()` or a keyboard shortcut that saves.
   */
  flush(): void;
  setTheme(theme: BindingTheme): void;
  /** Read-only is `readOnly || disabled`. */
  setReadOnly(readOnly: boolean): void;
  setDisabled(disabled: boolean): void;
  focus(): void;
  destroy(): void;
}

/** Attribute names a selector depends on, for the MutationObserver filter. */
export function selectorAttributes(selector: string): string[] | undefined {
  const names = new Set<string>();
  if (/\.[\w-]+/.test(selector)) {names.add('class');}
  if (/#[\w-]+/.test(selector)) {names.add('id');}
  for (const m of selector.matchAll(/\[\s*([\w:-]+)/g)) {
    if (m[1]) {names.add(m[1]);}
  }
  return names.size ? [...names] : undefined;
}

export function bindMikeDownValue(container: HTMLElement, options: MikeDownBindingOptions = {}): MikeDownBinding {
  const {
    initialValue = '',
    debounceMs = 150,
    onValue,
    onTouched,
    disabled: initialDisabled = false,
    theme: initialTheme = 'auto',
    darkSelector,
    outputTransform,
    form: formOption,
    host: hostOverrides,
    ...editorOptions
  } = options;

  const out = (md: string): string => (outputTransform ? outputTransform(md) : md);
  let destroyed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: string | null = null;
  /** The value the outside world last saw: loaded or reported. */
  let lastValue = out(initialValue);
  let theme: BindingTheme = initialTheme;
  let readOnly = editorOptions.readOnly === true;
  let disabled = initialDisabled;

  // ── The surrounding form ─────────────────────────────────────────────────
  // While a change is waiting, report it before the form can act on the old
  // value: on submit, and one step earlier (a click on a submit button, Enter
  // in another field), so validation and the page's own handlers see it too.
  // Capture on the form's tree root runs ahead of any listener on the page.
  let stopWatchingForm: (() => void) | null = null;
  const watchForm = (): void => {
    if (stopWatchingForm) {return;}
    const form = formOption ? formOption() : container.closest('form');
    if (!form) {return;}
    const tree = form.getRootNode();
    const onFormEvent = (event: Event): void => {
      const target = event.target as Element | null;
      if (event.type !== 'submit') {
        const control = target?.closest?.<HTMLInputElement | HTMLButtonElement>('button, input');
        if (!control || control.form !== form || container.contains(control)) {return;}
        const submits = control.type === 'submit' || control.type === 'image';
        if (event.type === 'click' ? !submits : (event as KeyboardEvent).key !== 'Enter') {return;}
      } else if (target !== form) {
        return;
      }
      report(true);
    };
    const types = ['submit', 'click', 'keydown'];
    for (const t of types) {tree.addEventListener(t, onFormEvent, true);}
    stopWatchingForm = () => {
      for (const t of types) {tree.removeEventListener(t, onFormEvent, true);}
      stopWatchingForm = null;
    };
  };

  const report = (beforeSubmit: boolean): void => {
    stopWatchingForm?.();
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
    if (pending === null) {return;}
    const value = out(pending);
    pending = null;
    // Typing and undoing back to the loaded text reports nothing.
    if (value === lastValue) {return;}
    lastValue = value;
    onValue?.(value, { beforeSubmit });
  };
  const flush = (): void => report(false);

  // ── Accessible name: look up <label for> when only an id was given ───────
  let labelEl: HTMLElement | null = null;
  let ariaLabelledBy = editorOptions.ariaLabelledBy;
  if (editorOptions.id && !ariaLabelledBy) {
    const root = container.getRootNode() as Document | ShadowRoot;
    const escaped = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(editorOptions.id) : editorOptions.id;
    labelEl = root.querySelector?.<HTMLElement>(`label[for="${escaped}"]`) ?? null;
    if (labelEl) {
      if (!labelEl.id) {labelEl.id = `${editorOptions.id}-label`;}
      ariaLabelledBy = labelEl.id;
    }
  }

  // ── Theme ────────────────────────────────────────────────────────────────
  const isDarkNow = (): boolean => {
    if (darkSelector) {
      try {
        return !!container.closest(darkSelector);
      } catch {
        return false;
      }
    }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  };
  const resolve = (t: BindingTheme): 'light' | 'dark' => (t === 'auto' ? (isDarkNow() ? 'dark' : 'light') : t);

  const handle = createMikeDownEditor(container, {
    ...editorOptions,
    ariaLabelledBy,
    landmark: editorOptions.landmark ?? false,
    readOnly: readOnly || disabled,
    initialMarkdown: initialValue,
    theme: resolve(theme),
    host: {
      ...hostOverrides,
      onChange: (md: string, meta: { pristine: boolean }) => {
        hostOverrides?.onChange?.(md, meta);
        if (destroyed) {return;}
        pending = md;
        if (debounceMs <= 0) {
          flush();
          return;
        }
        if (timer !== undefined) {clearTimeout(timer);}
        timer = setTimeout(flush, debounceMs);
        watchForm();
      },
    },
  });
  handle.flush = flush;

  // A field, not a full page: the text area follows the container's height
  // (editor.css, `.mikedown-embedded`), and a click in the margin around the
  // text puts the cursor at the nearest place, like a textarea.
  const root = handle.tiptap.view.dom.closest<HTMLElement>('.mikedown-root');
  root?.classList.add('mikedown-embedded');
  const page = root?.querySelector<HTMLElement>('.mikedown-editor-container');
  const onPageMouseDown = (event: MouseEvent): void => {
    if (!page || event.target !== page || event.button !== 0) {return;}
    const outer = page.getBoundingClientRect();
    // The scrollbar is part of the same element.
    if (event.clientX - outer.left > page.clientWidth) {return;}
    event.preventDefault();
    const { view, commands } = handle.tiptap;
    const box = view.dom.getBoundingClientRect();
    const clamp = (n: number, min: number, max: number): number => Math.max(min, Math.min(n, max));
    const hit = view.posAtCoords({
      left: clamp(event.clientX, box.left + 1, box.right - 1),
      top: clamp(event.clientY, box.top + 1, box.bottom - 1),
    });
    if (hit) {commands.setTextSelection(hit.pos);}
    view.focus();
  };
  page?.addEventListener('mousedown', onPageMouseDown);

  const unBlur = handle.on('blur', flush);

  let observer: MutationObserver | null = null;
  let mql: MediaQueryList | null = null;
  let applied = resolve(theme);
  // Only on a real change: setTheme re-renders (toolbar icon, a PM
  // transaction), and those class writes inside the document would wake the
  // subtree observer again, looping forever.
  const applyTheme = (): void => {
    if (destroyed) {return;}
    const next = resolve(theme);
    if (next === applied) {return;}
    applied = next;
    handle.setTheme(next);
  };
  const stopFollowing = (): void => {
    observer?.disconnect();
    observer = null;
    mql?.removeEventListener?.('change', applyTheme);
    mql = null;
  };
  const startFollowing = (): void => {
    stopFollowing();
    if (theme !== 'auto') {return;}
    if (darkSelector) {
      if (typeof MutationObserver === 'undefined') {return;}
      const attributeFilter = selectorAttributes(darkSelector);
      observer = new MutationObserver(applyTheme);
      observer.observe(container.ownerDocument.documentElement, {
        attributes: true,
        subtree: true,
        ...(attributeFilter ? { attributeFilter } : {}),
      });
    } else if (window.matchMedia) {
      mql = window.matchMedia('(prefers-color-scheme: dark)');
      mql.addEventListener?.('change', applyTheme);
    }
  };
  startFollowing();

  const onFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget as Node | null;
    if (next && container.contains(next)) {return;}
    if (next instanceof Element && next.closest('.mikedown-portal')) {return;}
    flush();
    onTouched?.();
  };
  container.addEventListener('focusout', onFocusOut);

  const onLabelClick = (): void => handle.focus();
  labelEl?.addEventListener('click', onLabelClick);

  return {
    handle,
    setValue(markdown: string): void {
      if (destroyed) {return;}
      // An external write wins over keystrokes still waiting in the debounce.
      stopWatchingForm?.();
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
      }
      pending = null;
      lastValue = markdown;
      // Reloading the text the editor already shows would reset the caret.
      if (markdown === out(handle.getMarkdown())) {return;}
      handle.setMarkdown(markdown, { pristine: true });
    },
    flush,
    setTheme(next: BindingTheme): void {
      theme = next;
      // An explicit call always applies (the user may have flipped the theme in the editor).
      if (!destroyed) {
        applied = resolve(theme);
        handle.setTheme(applied);
      }
      startFollowing();
    },
    setReadOnly(next: boolean): void {
      readOnly = next;
      if (!destroyed) {handle.setReadOnly(readOnly || disabled);}
    },
    setDisabled(next: boolean): void {
      disabled = next;
      if (!destroyed) {handle.setReadOnly(readOnly || disabled);}
    },
    focus: () => handle.focus(),
    destroy(): void {
      if (destroyed) {return;}
      flush();
      destroyed = true;
      stopFollowing();
      unBlur();
      container.removeEventListener('focusout', onFocusOut);
      page?.removeEventListener('mousedown', onPageMouseDown);
      labelEl?.removeEventListener('click', onLabelClick);
      handle.destroy();
    },
  };
}
