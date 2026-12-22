# Changelog

## 0.6.0

- `flush()` updates the control with a pending change at once. The control also updates before the form submits, including from Enter in another field, so `debounceMs` no longer needs to be `0` for that.
- `features` can switch off single block and inline types and the Settings button; `BASIC_FEATURES`, exported here too, is a ready set for a small field.
- The text area follows `minHeight`, so a short field scrolls only when its text needs it.
- Peers on `@mikedown/core` `^0.6.0` (emoticons kept as written, toolbar buttons that no longer submit the form, dialogs that fit a phone, see core's changelog).

## 0.5.1

- Peers on `@mikedown/core` `^0.5.1` (markdown saving and Tiptap 3.3x fixes, see core's changelog).
- Built with Angular 22.3 and ng-packagr 22.3 (was Angular 17). The peers stay `>=17.0.0 <24.0.0`, and the output still needs only Angular 16.1's partial compilation; the Angular 17, 19 and latest consumer builds pass.

## 0.5.0

- The `@angular/*` peers are now `>=17.0.0 <24.0.0`, so the package installs on Angular 23 the day it ships. Angular 17 to 22 are checked; 23 is not yet.
- Peers on `@mikedown/core` `^0.5.0` (wider `katex` and `mermaid` ranges, see core's changelog).

## 0.2.0

First release. The MikeDown editor as an Angular form control, folded from the vendored LymeStarter and Quantico Creek copies into one package.

- `MikeDownEditorComponent`, standalone, selectors `<mikedown-editor>` and `<lyme-markdown-editor>` (permanent alias). `MikeDownModule` for NgModule apps.
- ControlValueAccessor on `@mikedown/core`'s `bindMikeDownValue`: pristine writes, 150 ms debounce (`debounceMs`), flush and touched on blur, disabled state.
- Inputs: `theme`, `darkSelector`, `settings`, `features`, `readOnly`, `preserveBrackets`, `placeholder`, `minHeight`, `debounceMs`, `spellcheckDictionaryUrl`, `inputId`, `ariaLabel`, `ariaLabelledBy`, `imageUpload`, `imageBaseUrl`, `imageSrcResolver`. Output `ready`.
- `unescapeBrackets` export (the legacy fork's bracket-token helper).
- Frame styles read `--mikedown-field-*` variables with neutral fallbacks.
- Compiled with Angular 17 in partial-Ivy mode; peers `@angular/*` `>=17.0.0 <23.0.0`, `rxjs` `^7.5.0`. ESM only.
