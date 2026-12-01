# Worker summary: M1 Quick wins (table bugs)

**Status:** Completed

- Start: 2026-10-30 15:37
- End: 2026-10-30 15:48
- Worktree: `/Users/michaeljosephwork/git/mikedown/.claude/worktrees/agent-a76417df2d184a913`
- Branch: `worktree-agent-a76417df2d184a913`
- Commits: `4b26fbe6e433879f5881982b9bfa9407100b7875` ("Fix table editing bugs and add row shortcuts"), on top of `bc80b63`
- Setup note: the worktree started at `98b5e8c` (Release 2.16.0) with a clean tree, so it was reset to `bc80b63` as instructed. `npm ci` was run.
- This file: worktree isolation blocked writing to the main repo's `.orchestrator/`, so it sits at the same relative path inside the worktree (gitignored). Copy it over.

## Work completed

1. **Backspace wipes the cell.** Failing test first (confirmed: cell became `''`). Removed `wireCellSelection`, `applySelectionHighlight`, `clearSelectedCellContents`, `clearCellSelection`, the document keydown handler and its state from `tabledrag.ts`, the `.mikedown-cell-selected` / border rules from `tabledrag.css`, and the clear in `editor.ts`. `.selectedCell` styling kept. Test confirms a `CellSelection` + Backspace clears the cells (prosemirror-tables).
2. **(a) Toggle header row, (b) Merge / split** removed from the floating toolbar (buttons and icons) and the context menu. No toolbar id, command or hotkey existed for either. `isMarkdownSerializable` HTML fallback left in place. The old 2.8.0 CHANGELOG line ("reloads correctly") now says the block did not reload and both were removed. README had no such claim.
3. **Table pasted in a table.** `smartpaste.ts`: when the cleaned slice starts with a table and the cursor is in a table, it calls prosemirror-tables' `handlePaste` with the cleaned slice, through a dispatch wrapper that then normalises the target table (row 0 = header cells, others = body cells). Without that, pasted `th` cells landed in body rows and the table saved as HTML. Outside a table, unchanged.
4. **(6) `|` in inline code.** Confirmed broken (saved raw, split the cell). Fix: `escapeCellPipes` in `table-align.ts` post-processes each rendered cell: every `|` inside a code span gets a backslash, bare `|` outside code (wikilink aliases, URLs) gets escaped, existing `\x` escapes left alone. A literal `\|` inside code also round-trips.
5. **(9) Row chords.** `Mod-Enter` (row below), `Mod-Shift-Enter` (row above), both moving the cursor into the new row, same column; `Mod-Alt-Backspace` (delete row). Only inside a table. Listed in the Hotkeys tab under an "In a table" heading via a new `MIKEDOWN_TABLE_HOTKEYS` (kept separate from `MIKEDOWN_HOTKEYS` because that list must mirror `package.json` keybindings). Toolbar buttons now act on `click`, with `mousedown` `preventDefault`.
6. **(14) Minor.** Dead `.column-resize-handle` CSS removed. `insertTable` command and context-menu Insert > Table (now "Table…") open the grid picker at the cursor. "Select Table" context-menu entry added. New `packages/core/src/table-commands.ts` holds `addRowAndFocus`, `selectTable`, `showTablePickerAtCursor`, `hasModKey`.

## Files modified

- `CHANGELOG.md`
- `packages/core/src/contextmenu.ts`, `editor.ts`, `hotkeys.ts`, `smartpaste.ts`, `table-align.ts`, `tabledrag.ts`, `tablepicker.ts`
- `packages/core/src/table-commands.ts` (new)
- `packages/core/src/styles/tabledrag.css`, `styles/tables.css`
- `packages/core/test/table-editing.test.ts` (new, 32 tests), `packages/core/test/menu-commands.test.ts` (insertTable test now goes through the picker)

## Test status

- `npm run test:unit`: 185 files, 3355 passed, 2 todo, 0 failed.
- `npm run test:edge`: 22 passed.
- `npm run lint`: 0 errors (1244 warnings, all pre-existing).
- `npm run compile`: both bundles build. `tsc -p tsconfig.webview.json --noEmit` clean.

## Issues / decisions for the orchestrator

- **`allowTableNodeSelection: true`** is now set on the table extension. Without it prosemirror-tables turns a table NodeSelection into a CellSelection of every cell, so "Select Table" + Backspace only emptied the cells. Side effect: Backspace at the start of the paragraph after a table now selects the table, and a second Backspace deletes it (standard ProseMirror behaviour) instead of clearing all cells. Added an outline style for the selected table.
- **Pipe escaping is wider than inline code:** any bare `|` in a rendered cell is escaped (wikilink `[[a|b]]` becomes `[[a\|b]]` in tables, which is what GFM and Obsidian need). Outside tables nothing changes.
- **Insert Table now needs the mouse** (command palette, Desktop's Insert > Table menu, right-click Insert > Table) because the picker can't be driven by keyboard yet. That is M3 item 7; it should land before a release. Desktop's menu label is still "Table" (no ellipsis); Desktop was not touched.
- Pasting HTML with `colspan` into a table still keeps spans and saves as HTML (M2 item 13 territory).
- `packages/desktop/test/unit/standaloneHtml.test.ts` fails in a fresh worktree until `npm run build:core` has produced `packages/core/dist/styles.css`. Environmental, not caused by this work.
- Shift+click and drag cell selection can't be driven in jsdom (they need `posAtCoords`), so they need a hand check (below).

## Review Materials

Run `npm run dev` (VS Code dev host on `test/workspace`) and, for Desktop, build Desktop against this core. Use a doc with a 3 x 3 table:

1. **Backspace:** click into a body cell holding `hello`, click again in the same cell, press Backspace. Expected: one character deleted, not the whole cell. No blue double highlight on click.
2. **Cell ranges:** Shift+click from one cell to another, and drag across cells. Expected: cells highlight (single highlight); Backspace empties them; Cmd+C then paste into another cell fills cells.
3. **Toolbar:** put the cursor in a table. Expected: no header-row or merge buttons. Click "Insert row below": a row is added and the cursor stays in the table.
4. **Paste table into table:** copy a 2 x 2 range from Excel, Numbers or Google Sheets, put the cursor in the first body cell, paste. Expected: cells overwritten from the cursor, no nested table; save, close and reopen: still a pipe table (check source mode, Cmd+/).
5. **Code pipe:** type `` `a|b` `` in a cell (backticks make inline code). Save and check source: `` `a\|b` ``. Reopen: one cell with `a|b` in code.
6. **Chords:** in a cell, Cmd+Enter (Ctrl+Enter on Windows): row below, cursor in it. Cmd+Shift+Enter: row above. Cmd+Option+Backspace: row deleted. Outside a table, Cmd+Enter still inserts a line break. Settings (gear) > Hotkeys shows the "In a table" section.
7. **Right-click in a table:** no Toggle Header Row or Merge / Split. **Select Table** outlines the table; Cmd+C then paste elsewhere copies the table; Select Table then Backspace deletes it.
8. **Insert Table:** right-click outside a table > Insert > Table… and the Insert Table command (palette in VS Code, Insert > Table menu in Desktop). Expected: the size picker opens at the cursor; clicking a size inserts that table.
9. **Backspace after a table:** cursor at the start of the paragraph right after a table, Backspace. Expected: table gets the selection outline; Backspace again deletes the table (new behaviour, see Issues).
