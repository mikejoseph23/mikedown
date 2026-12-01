# Worker summary: M3 Discoverability and accessibility (tables)

## Status

Done. All five items (7, 8, 10, 11, 4b) implemented, tested and committed.

- Worktree: `/Users/michaeljosephwork/git/mikedown/.claude/worktrees/agent-a7c2258deabdad97d`
- Branch: `worktree-agent-a7c2258deabdad97d` (reset to `ad83583` first, as the prompt said; the worktree started at `98b5e8c`)
- Commit: `a8218ce`
- Ended 2026-10-30 16:16 (local)

## Work per item

- **7 Keyboard picker** (`tablepicker.ts`): grid is focusable and focused on open; arrows, Home and End move the size (pure `moveGridSize`, clamped); Enter or Space commits; Escape closes, runs `onClosed`, and refocuses the editor at its original selection; Tab wraps grid, rows, columns, OK; Enter in the size inputs commits; OK now acts on `click` (so Enter/Space on it work). `aria-live` size text, grid labelled and described by it. Starts at 3 x 3 (was 1 x 1) to match the inputs. Works through every opener because they all call `showTableGridPicker` (toolbar, `/table` with its `onInsert`/`onClosed`, Insert dropdown, context menu, `insertTable` command).
- **8 Anchors**: new pure module `table-geometry.ts` (`computeToolbarPosition`, `computeHandlePosition`, `isAnchorVisible`, strip boxes). Toolbar: above table, else below, else against the cursor's row (clamped into the viewport), hidden only when no part of the table is visible. Handles: sync on `selectionUpdate` and `update`, window resize and a capturing window `scroll` (covers the page, the editor container and any table wrapper); the "same table, skip" short-circuit is gone (same table and same row/column count repositions; a changed shape rebuilds); handles whose row/column scrolled out of the table hide. Also fixed: dragging to the last row/column position was ignored (clamp one short); `tablePos` is re-resolved at drop time.
- **10 Handles and menu**: SVG grips, `role="button"`, `aria-label`, raised surface plus edge, 0.85 opacity at rest, built on existing tokens (`--mikedown-text-muted`, `--mikedown-surface-raised`). Column handles moved above the header row (so they no longer cover the first body row); the toolbar sits 22px higher to leave room. Context menu: Move Row Up/Down, Move Column Left/Right (`table-structure.ts`: `canMove`, `moveInTable`, `reorderRows/Columns` moved here from `tabledrag.ts`), one transaction, cursor stays in the moved cell, disabled at edges and for multi-row/column selections, header never moves.
- **11 Hover "+"**: `td-add-col` (right of the header row) and `td-add-row` (under the last row), portal overlays shown while the pointer is over or within 28px of any table (not only the cursor's table), hidden on keydown until the pointer moves, and in source mode (container `display: none`) and when read-only. Mousedown is prevented so focus stays; click runs `appendColumn`/`appendRow` (one transaction via prosemirror-tables `addColumn`/`addRow`), cursor lands in the new row/column. Same icon style as the toolbar.
- **4b Undo to text** (`smartpaste.ts`): outside a table a text-table paste is two history events: plain text via `insertPlainText` (exactly Cmd+Shift+V), then a closed-history transaction that restores the pre-paste doc and does the original `replaceSelection(table)`. Undo 1 gives the plain lines, undo 2 removes them, redo restores the table. Inside a table it stays one event. M2's test "is undone in one step" was updated to the two-step behaviour.

## Files modified

- Source: `packages/core/src/tablepicker.ts`, `tabledrag.ts`, `smartpaste.ts`, `contextmenu.ts` (Move entries only), `styles/tabledrag.css`, `styles/tablepicker.css`; new `table-geometry.ts`, `table-structure.ts`.
- Tests: new `packages/core/test/table-geometry.test.ts`, `table-overlays.test.ts`, `table-paste-undo.test.ts` (66 tests in all); `table-clipboard.test.ts` (one M2 test updated).
- `CHANGELOG.md` (Unreleased: 3 Added, 2 Changed, 3 Fixed lines; one M2 line reworded for the undo).
- No change to `editor.ts` (hover strips and new listeners hang off `initTableDrag`, already wired).

## Test counts

- New: 66 tests. `npm run test:unit`: 3459 pass, 1 fail (`site-shell` "rejects an unknown page", the known one). `npm run lint`: 0 errors. `npm run compile` and `npm run build:core`: OK. `tsc --noEmit` on both tsconfigs: clean.

## Issues

- `table-editing.test.ts` ("leaves no custom selection classes behind", M1) logs 3 unhandled `document.elementFromPoint is not a function` errors from ProseMirror's own mousedown handler in jsdom. They come from that M1 test (no code of mine is in the stack) and do not fail any test, but vitest prints "Errors 3". A one-line `document.elementFromPoint ??= () => null` in that test would quiet it; I left M1's file alone.
- The editor configures tables with `resizable: false`, so the table DOM has no `.tableWrapper` and no inner horizontal scroll today; the table is the node itself. The code handles both (wrapper if present). Horizontal scroll of the editor container is covered by the capturing scroll listener.
- Handles are `role="button"` with no keyboard activation of their own; the keyboard path is the new Move entries in the context menu (as the plan says). Context menu has no keyboard shortcut for "open at cursor" in this task's scope.
- Real layout (positions, theme look) is only checked in jsdom with stubbed rectangles. Hand checks below.

## Notes for the orchestrator

- Hover strips attach to any hovered table, not just the one with the cursor (better discoverability); clicking one on a table the cursor is not in moves the cursor into the new row/column.
- Column handles now sit above the header row; if Mike prefers them back under it, change `computeHandlePosition` and drop `HANDLE_STRIP` (`table-geometry.ts`).
- `reorderRows`/`reorderColumns` moved from `tabledrag.ts` (were private) to `table-structure.ts`.

## Review Materials (hand checks)

Run in VS Code (F5 dev host or installed .vsix) and in Desktop. Use a doc with a 4 column, 6 row table plus text above and below, and one table taller than the window (30+ rows).

1. **Picker, keyboard**: click in a paragraph, run Insert > Table (toolbar). Expect the grid outlined (focus ring), label "3 × 3". Press Right x2, Down x1: label "4 × 5" (rows × columns). Enter: a 4 row, 5 column table appears at the caret.
   - Repeat with `/table` + Enter, right-click Insert > Table, and the Insert Table command from the palette. Each: grid focused, Escape closes and the caret is back where it was (for `/table`, the typed `/table` is undone as before).
   - Tab cycles grid, rows box, columns box, OK, then wraps; Enter in a box inserts; Space on OK inserts.
2. **Toolbar anchor**: put the cursor in row 15 of the tall table, scroll so neither the table top nor bottom is visible. Expect the floating table toolbar just under the cursor row, fully on screen. Scroll until the table leaves the window: toolbar hides; scroll back: it returns. On a short table near the window top it sits below the table.
3. **Handles follow**: type in a cell until it wraps; the row handles move with their rows. Add a row (Cmd+Enter): handle count grows. Resize the window and scroll the page: handles stay aligned. Drag the first body row to below the last row: it lands last (used to be ignored).
4. **Handles look** (check both themes: View > Appearance, or Settings theme, light and dark): six-dot grips on a raised square with a visible edge at rest, stronger on hover; row grips left of body rows, column grips above the header row, not over cell text; the floating toolbar clears them. Screen reader or Accessibility inspector: role button, label "Drag to reorder row N / column N (or use Move ... )".
5. **Move entries**: right-click a body cell. Expect Move Row Up/Down and Move Column Left/Right. First body row: Up greyed (tooltip says header stays first); last row: Down greyed; first column: Left greyed; last: Right greyed. Click Move Row Down: row swaps with the next, caret stays in the same text; one Cmd+Z puts it back. Right-click in the header row: both row moves greyed, column moves work and the header moves with its column. Column alignment (`:---:`) travels with the column; save and reopen: table unchanged otherwise.
6. **Hover +**: move the mouse over a table (cursor anywhere). Expect a dashed "+" at the right of the header row and a dashed "+" strip under the last row. Hover one: it turns accent colour. Click the right one: a column is added at the end, the caret stays in the table (in the new column, same row). Click the bottom one: a row is added, caret in the new row. Cmd+Z undoes each in one step. Start typing: both vanish; move the mouse: they return. Toggle source mode (Cmd+/): they do not show. Move the mouse away from the table (30+px): gone.
7. **Undo to text**: copy `| A | B |\n| - | - |\n| 1 | 2 |` (or two tab-separated lines) from a text editor; paste in a paragraph (not in a table). Expect a table. Cmd+Z once: the three lines appear as plain paragraphs (same as Cmd+Shift+V would have given). Cmd+Z again: they are gone. Cmd+Shift+Z twice brings the table back. Pasting the same inside a table cell fills cells, and one Cmd+Z restores the cells.
8. **Desktop extras**: all of the above in the Desktop window; also check the overlays follow when the window is resized or maximised, and the sidebar toggled (the table moves sideways: strips and handles should follow on the next mouse move or edit).
