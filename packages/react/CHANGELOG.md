# Changelog

## 0.6.0

- `flush()` on the ref reports a pending change to `onChange` at once. The editor also does it before the surrounding form submits, and `onSubmit` sees the new state.
- `features` can switch off single block and inline types and the Settings button; `BASIC_FEATURES`, exported here too, is a ready set for a small field.
- The text area follows the component's height, with less space around the text. Set `--mikedown-page-padding: 40px 48px 80px` for the old spacing.
- Peers on `@mikedown/core` `^0.6.0` (emoticons kept as written, toolbar buttons that no longer submit the form, dialogs that fit a phone, see core's changelog).

## 0.2.0

First release. `<MikeDownEditor>`, the MikeDown markdown editor as a React component built on `@mikedown/core`'s `bindMikeDownValue`.
