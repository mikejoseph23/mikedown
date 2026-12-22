# Changelog

## 0.6.0

For editors used as a field in a form. Everything new is on by default, so an editor without options keeps its features.

- Block and inline types can be switched off through `features`: `headings`, `lists`, `taskLists`, `blockquotes`, `callouts`, `codeBlocks`, `tables`, `images`, `footnotes`, `horizontalRules`, `tableOfContents`, `strikethrough`, `highlight`, `inlineCode`, `links`, `wikilinks` and `emoji`. A type that is off is gone from the menus, shortcuts, typing and pasting; a document that already has one still loads, shows and saves unchanged. `BASIC_FEATURES` is a ready set: bold, italic, lists and links.
- `features.settingsButton: false` hides the toolbar's Settings button.
- `flush()` on the `bindMikeDownValue` result and on the editor handle reports a pending change at once, and does nothing when there is none. The binding also flushes by itself before the surrounding form submits, including from Enter in another field. `form` names the form when the editor is not inside it, and `onValue` gets a second argument, `{ beforeSubmit }`.
- An editor made with `bindMikeDownValue` follows its container's height, so a short field no longer scrolls while nearly empty, and a click anywhere in it places the cursor. **Changed look:** the space around the text is now `16px 20px 24px`; set `--mikedown-page-padding: 40px 48px 80px` for the old one. `createMikeDownEditor` is unchanged.
- Every button has `type="button"`, and Enter in the editor's own fields (link, find and replace, a task checkbox) no longer submits the form around it.
- The link and image dialogs, the find bar and the font, emoji and image menus fit a 320px wide screen. They look the same on a desktop.
- Emoticons such as `<3`, `:)` and `;)` stay as written instead of being saved as `:heart:` and so on. Shortcodes and the emoji picker work as before.
- `5 * 3` is no longer saved as `5 \* 3`.
- `features.math: false` now applies to that editor only, not to every editor on the page. It also turns off typing `$x$` and the math slash entries.
- `features.mermaid: false` also removes the Mermaid slash entry.

## 0.5.1

- Saved markdown no longer depends on the `prosemirror-markdown` version your app resolves. With 1.14.1 or later (which `tiptap-markdown` already pulls in), 0.5.0 added a blank line at the end after a task list, quote or code fence, dropped bold and other marks in table cells, and broke TOC, footnote and tag round trips. Core now serializes with its own copy of the 1.14.0 serializer state, so files save as before on any version.
- The table toolbar sits on the table again with Tiptap 3.3x, which wraps every table in a `div.tableWrapper`.
- Typing `$$` and a space on an empty line makes a display-math block again with Tiptap 3.3x.

## 0.5.0

- Wider peers: `katex` `>=0.16.47 <0.20.0` (0.18.2 fixes advisory GHSA-238p-pmpm-9mq7, and 0.19.1 is current) and `mermaid` `^11.15.0 || ^12.4.0`. The older versions still work. KaTeX 0.18 renamed some internal CSS classes (`strut` is now `katex-strut`); MikeDown does not style them, and `styles.css` imports the stylesheet of the KaTeX you install, so the classes always match.
- Mermaid is initialised with `layout: 'dagre'` and `look: 'classic'`, Mermaid 11's defaults. On Mermaid 12, which defaults to ELK and the `neo` look, existing diagrams keep their layout and colours. Front matter in a diagram can still choose another layout or look.
- Mermaid 12 needs an ES2024 browser (Safari 17.4 or later).
- Localization: every string the editor shows can be translated. Pass a bundle with the new `strings` editor option or call `setMikeDownStrings()` (exported with the `L10nBundle` type); bundles ship as `@mikedown/core/locales/<locale>.json` (`fr`, `de`, `es`, `ja`, `zh-cn`, drafts pending native review). With no bundle the editor stays in English, unchanged.
- AI errors carry an optional `unusable` code, so hosts can classify route failures without matching English messages.

## 0.4.1

- Copying text selected inside a table cell now copies just that text, not a one-cell markdown table. The table copy serializer now leaves a selection inside one cell to the plain-text serializer.

## 0.4.0

- New `ai/docs/` module (public through `@mikedown/core/ai`): the documentation base model, home document precedence, link graph, keyword fallback, secrets scan, citations and the navigation loop. Hosts provide `host.docs` (`MikeDownDocsHost`) to back it; without it the chat shows "This document" only.
- `@mikedown/core/ai` adds the `chat` feature (status `available`), the `docs` task, the `docsBase` value of `AiSendsScope` and an optional `enabled` flag per base.
- `@mikedown/core` exports the chat panel (`ai-chat-panel.ts`), the documentation bases page (`ai-docs-page.ts`) and the run wiring (`ai-docs-run.ts`) through the AI UI, loaded only when the host has `host.ai`.
- Run requests can be pinned to one engine and model (`AiRunRequest.pin`). A pinned run never re-routes or falls back within the turn.
- Inline suggestions: `ai-ghost.ts`, `ai-ghost-plugin.ts` and `ai-ghost-session.ts` in the AI UI, with `ghostContext`, `ghostTrim` and the `continue` prompt in `@mikedown/core/ai`. New `ghostText` feature id and `cursor` consent scope.
- AI Activity panel: an opt-in, in-memory record of each AI request (`ai-activity.ts`, `ai-activity-panel.ts`), with an optional `saveTextFile` on the host.
- Insert from chat goes through an allow-list of node and mark types (`ai-insert-guard.ts`).
- A bare URL at the end of a document's first block is no longer turned into a link on load.

## 0.3.0

- New prompt modules under `ai/prompts/` (`rewrite`, `explain`, `structureCheck`, `summary`, `title`, `properties`) for the AI writing features.
- `ai/json.ts` parses model JSON leniently and makes one repair retry before reporting `badOutput`. `ai/documentBudget.ts` takes sections from the top of a long document and reports the coverage. `ai-prefs.ts` stores the per-session AI preferences.
- `AiCompletionRequest.requestOverrides` carries per-request body fields (for example `reasoning_effort`). Hosts merge them over the model's configured overrides, so the request wins. Tier 1 hosts may ignore them.
- The `summarize` and `structure` tasks now require chat only; `json` and `context` are preferences for them. There is a new `title` feature id, and a `badOutput` error code.
- The rewrite popover gained modes for insert and choose, used by the summary and title commands.

## 0.2.0

- `bindMikeDownValue` (`@mikedown/core/binding`): the framework-neutral value binding the React, Vue, Angular and web component wrappers are built on (pristine writes, debounced change, flush on blur, read-only, disabled and touched state).
- Editor options for `placeholder`, `id` and ARIA naming, and a landmark role on the editor.
- The bound theme is re-applied only when it changes, which ends a theme update loop.
- List markers are set explicitly, so page CSS resets can no longer strip bullets and numbers.
- Completed task text uses the muted text color, keeping at least 4.5:1 contrast in light and dark themes.
- Task checkboxes are named after their item for screen readers and have a 24 by 24px click and touch target.
- Toolbar buttons that show text have screen reader names that start with that text; toolbar icons are hidden from assistive technology.
- The floating table toolbar shows only while a focused cursor is in a table.
- Toolbar buttons that don't fit move into a More (⋯) menu at the end of the toolbar instead of being cut off.

## 0.1.0

First public release. The MikeDown WYSIWYG markdown editor as a framework-agnostic package, the same editor that ships in the MikeDown VS Code extension and MikeDown Desktop.

- `createMikeDownEditor(element, options)` returns a `MikeDownEditorHandle` (`getMarkdown`, `setMarkdown`, `markSaved`, `setTheme`, `updateSettings`, `setReadOnly`, `setTags`, `setBacklinks`, `setDocMeta`, `scrollToAnchor`, `getHtml`, `command`, `on`, `destroy`).
- `MikeDownHost` interface: only `onChange` is required; every other method is optional and turns its feature off when omitted. `NoopHost` is a minimal ready-made host.
- Rich editing on TipTap (ProseMirror) with `tiptap-markdown`, plus a CodeMirror 6 source mode (`Cmd/Ctrl+/`).
- Feature switches via `options.features`: toolbar, sidebar, source mode, slash commands, spell check, math (KaTeX), Mermaid, find and replace, frontmatter.
- Tables, task lists, GFM callouts, `==highlight==`, footnotes, emoji, wikilinks and code blocks with a language picker.
- Themeable through `--mikedown-*` custom properties (`@mikedown/core/tokens.css`), light, dark and auto themes. Styles ship as `@mikedown/core/styles.css`.
- Bundled Hunspell dictionaries (`en`, `en-GB`) in `dist/dictionaries/`, used only when `spellcheckDictionaryUrl` is set.
- Shared pure helpers under `@mikedown/core/shared/*`.
- ESM only. TipTap, CodeMirror, lowlight and `katex` are peer dependencies; `mermaid` is an optional peer.
