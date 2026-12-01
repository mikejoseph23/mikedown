# Worker summary: M2 Clipboard (tables)

## Status

Done. All three items implemented and tested.

- Start: 2026-10-30 15:50
- End: 2026-10-30 16:05
- Worktree: `/Users/michaeljosephwork/git/mikedown/.claude/worktrees/agent-a0cba23bff40f8d9c`
- Branch: `worktree-agent-a0cba23bff40f8d9c` (reset to `2ae9789` first, as instructed)
- Commit: `25e67ef` Paste and copy tables as text, and flatten merged cells on smart paste

## Work per item

### 4. Plain-text table paste

- `detectTextTable(text, { singleRow? })` in the new `packages/core/src/table-clipboard.ts`: a pipe table needs a delimiter row with the header's cell count (alignment kept, `\|` kept, ragged body rows padded or trimmed, one-column tables need an outer pipe); TSV needs two or more lines with equal tab-cell counts. Rejected: blank line inside, prose after a table, ragged TSV, a single line, tab-indented code (every line starts with a tab).
- `pasteTextTable` in `smartpaste.ts` runs at the top of SmartPaste's `handlePaste` when the HTML flavour has no `<table>` (so a spreadsheet's HTML still wins, and a pipe table copied from VS Code, whose HTML is styled divs, is caught). Pipe tables go through the editor's markdown parser (marks, `<br>`, alignment as on open); TSV cells are plain text. Inside a table it reuses M1's `pasteTableIntoTable` (prosemirror-tables fill plus header normalising), and there a single tab line also counts. Skipped in code blocks and on a native shift paste.
- Cmd+Shift+V: `PlainPasteExtension` (priority 1000) still handles the armed window first; `insertPlainText` is untouched.
- One transaction, so one undo restores the pre-paste document (tested in and outside a table).

### 5. Copy as markdown

- `tableCopyPlugin` (returned as a second plugin by SmartPasteExtension, so it sits before TipTap's core `clipboardTextSerializer`) renders a slice with a table, or the bare rows of a CellSelection, through `editor.storage.markdown.serializer` (same `escapeCellPipes`, alignment, `<br>`). Partial tables are made rectangular with the first row as the header. Other blocks in the same slice use TipTap's default text; slices without a table return '' and fall through to the default. HTML flavour unchanged.
- "Copy Table as Markdown" added to `buildTableMenu` after Select Table; uses `navigator.clipboard.writeText` like the other copy entries.

### 13. Smart paste merged cells and alignment

- Probe: alignment was lost because the header promotion (`td` to new `th` with `innerHTML` only) dropped every attribute, and body-cell alignment was kept per cell but the serializer reads only header cells.
- New `expandSpans` builds the grid: a colspan keeps its text in its first column with empty cells after it; a rowspan gets empty cells at the same columns in the rows below (middle columns too). Old padding with `' '` replaced by empty cells.
- `applyColumnAlignment`: header's center/right wins, else the majority of body cells (merged cells don't vote, a left header is the default); every cell of the column gets it, so the editor shows what the file saves. Reads `style` `text-align` and the `align` attribute.

## Files

- `packages/core/src/table-clipboard.ts` (new)
- `packages/core/src/smartpaste.ts`
- `packages/core/src/contextmenu.ts` (one import, one menu entry)
- `packages/core/test/table-clipboard.test.ts` (new, 38 tests)
- `CHANGELOG.md` (two Added lines, one Fixed line under Unreleased)

## Tests

- `npm run test:unit`: 186 files, 3393 passed, 2 todo (M1 left 3355).
- `npm run lint`: 0 errors (1244 warnings, all pre-existing).
- `npm run compile`: both bundles build.

## Issues and notes for the orchestrator

- Mike's answer 3 says "undo restores the text"; the worker prompt says one undo restores the pre-paste document. I followed the prompt (no intermediate "undo back to text" step). If Mike meant Notion-style undo-to-text, that is a follow-up.
- Excel class-based alignment (`.xl65 { text-align: right }` in a `<style>` block) is not read: SmartPaste strips `<style>`. Excel's inline `align=` attributes are read.
- Copy of a selection that spans a paragraph and a table writes the paragraph as plain text and the table as markdown, joined by a blank line.
- The extension list in `editor.ts` was not touched (the copy plugin rides on SmartPasteExtension), to keep clear of other sessions.

## Review Materials

VS Code extension (`npm run dev`, open any `.md` in `test/workspace`):

1. In a terminal run `printf 'Name\tQty\nApples\t3\nPears\t12\n' | pbcopy`; Cmd+V on an empty line. Expected: a 2-column table, header Name / Qty. Cmd+Z once: the table is gone and the line is as before.
2. Copy `| A | B |\n| :-: | --: |\n| **x** | y |` from a plain `.md` text editor tab (Reopen With > Text Editor), paste in MikeDown. Expected: a table, A centered, B right, `x` bold; save shows `| :---: | ---: |`.
3. Same text, Cmd+Shift+V. Expected: three literal lines, no table.
4. Put the cursor in a body cell of an existing 3 x 3 table and paste the TSV from step 1. Expected: cells from the cursor are overwritten (spreadsheet style), no nested table, header row stays a header.
5. Click in a table cell, right-click > Copy Table as Markdown, paste into a terminal or Slack. Expected: the pipe table with delimiter row.
6. Drag-select two body cells (CellSelection), Cmd+C, paste into a terminal. Expected: a 1- or 2-row pipe table whose first selected row is the header.
7. In Google Sheets make A1:C1 merged ("Q1"), right-align a numbers column, copy A1:C4, paste. Expected: `| Q1 |  |  |`, no repeated "Q1", the numbers column saves as `---:`, no HTML table in the file.
8. Paste an HTML table with a rowspan (e.g. from a web page). Expected: the cells under the merged one are empty and the other columns stay in place.

MikeDown Desktop (`packages/desktop`, dev build): repeat 1, 3 (Edit > Paste Without Formatting or Cmd+Shift+V), 4 and 5. Expected: same results; Copy Table as Markdown fills the system clipboard.
