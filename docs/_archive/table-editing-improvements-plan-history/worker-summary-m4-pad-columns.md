# Worker Summary: M4 Fidelity options (padded table columns)

**Status:** Complete (finding 12).
**Start:** about 16:18, **End:** 16:26 (2026-10-30).
**Worktree:** /Users/michaeljosephwork/git/mikedown/.claude/worktrees/agent-abe45205ae3cea7a3
**Branch:** worktree-agent-abe45205ae3cea7a3 (reset to 83655d3 first, as the prompt said)
**Commit:** 9c34bb2

## Work done

- `mikedown.tables.padColumns` (boolean, default false). With it on, the table serializer renders every cell to text, then pads each cell to its column's widest cell and the delimiter row to match (minimum width 3), keeping `:-:` and `-:` colons. Cells with `<br>` measure as their serialized text; escaped pipes are measured as written.
- New pure module `packages/core/src/table-pad.ts`: `displayWidth` (East Asian wide ranges and emoji = 2, combining marks and joiners = 0, grapheme clusters via `Intl.Segmenter` when present) and `padTableRows`. No new dependency.
- `table-align.ts`: the off path is untouched code, so output is byte-identical. The on path reads `this.editor.storage.table.padColumns` (tiptap-markdown binds `this.editor`; the extension's own storage object is rebuilt on every read, so a closure over it does not work). The on path runs a capture pass first (with `inTable` set so hard breaks write `<br>`), then writes the padded lines through `state.write`, so tables inside blockquotes and lists keep their prefix.
- Settings wired in all places: `package.json` schema, `src/settings.ts` (`tables.padColumns`), host broadcast (`tablePadColumns`) and `saveSettings` write-back in `src/markdownEditorProvider.ts`, `src/webview/editor-main.ts` copy, `MikeDownSettings.tablePadColumns` in core types, `updateSettings` plus the Settings modal checkbox "Align table columns" (Markdown tab) in `editor.ts`, and `CORE_KEY_DEFAULTS` in Desktop's `settings/store.ts` (Desktop's generic core-key path and core's modal do the rest; no Rust change).
- README settings table row; CHANGELOG `[Unreleased]` Added entry in the Tables style.

## Files modified

CHANGELOG.md, README.md, package.json, packages/core/src/{editor,table-align,types}.ts, packages/core/src/table-pad.ts (new), packages/core/test/table-pad.test.ts (new), packages/desktop/src/settings/store.ts, src/{markdownEditorProvider,settings}.ts, src/webview/editor-main.ts.

## Tests

- New `packages/core/test/table-pad.test.ts`: 22 tests (width helper, layout, off is byte-identical to the literal pre-change output and default false, round trips: padded output reparses to the same document, mixed alignment, escaped pipes and code-span pipes, wide chars and emoji, `<br>`, ragged row, blockquote and list nesting, `updateSettings` both ways, Settings modal row saves `tablePadColumns`).
- `npm run test:unit`: 3481 pass, 1 fail (the known `site-shell` "rejects an unknown page"). `npm run lint`: 0 errors. `npm run compile`: both bundles build. `npm run test:packages`: 83 pass.

## Issues and notes

- `packages/core/test/table-editing.test.ts` logs 3 "Unhandled Errors" (jsdom has no `elementFromPoint`, from a mousedown in "leaves no custom selection classes behind"). All its tests pass and it is unrelated to this change (it exists with padColumns off); likely from M1 or M3.
- Left-aligned columns written as `:---` are normalized to `---` on output (existing behavior, same with padding).
- Toggling the setting changes the file text only on the next edit of the document, not retroactively. "Copy Table as Markdown" and table copy use the same serializer, so they pad too.
- The prompt's base commit 83655d3 was not checked out in the worktree (it was at 98b5e8c); I reset to it as instructed (tree was clean).

## Review Materials

VS Code (hand checks, `npm run dev` or the .vsix):

1. Open a file with `| Name | Qty |`, `| --- | :---: |`, `| Watermelon | 12 |`. Edit a cell. Default: file text unchanged in style (no padding).
2. Gear icon > Markdown tab: "Align table columns" checkbox is present and unchecked. Tick it, Save to Settings; then edit any cell in the table. The source (Cmd+/ or the raw file) shows every cell and the delimiter row padded to the widest cell, colons kept.
3. VS Code Settings UI: search `mikedown.tables.padColumns`; toggle it there. The open editor follows (gear checkbox state matches); next table edit re-pads or un-pads.
4. Put `日本語` and `😀` in cells: pipes line up in a monospace view with those counting as two columns.
5. Add a `\|` in a cell and a Shift+Enter line break: file keeps `\|` and `<br>`, and reopening shows the same table.
6. Copy a table (right-click > Copy Table as Markdown) and paste into a plain text file: padded when the setting is on.

Desktop:

1. Open a folder with a markdown table. Settings (gear) > Markdown tab: "Align table columns" present, default off. Turn on, save, edit a table cell, save the file: padded in the file on disk.
2. Quit and reopen: the setting is remembered. Check a per-folder setting save also keeps/overrides it as with other core keys (`tablePadColumns` in the settings JSON).
