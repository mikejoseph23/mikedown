# Worker Summary: T1 gap-fill (VS Code integration tests)

## Status

Complete. All nine automatable items covered; none faked.

**Start:** 2026-10-22 16:18 · **End:** 2026-10-22 16:26

Commits: `1e31520` (test hook), `f85eba7` (tests), plus the Progress Log commit.

## Per-item result

| Item | Result |
|---|---|
| Insert table | Automated. No `mikedown.*` command exists for it; the hook runs the same `insertTable` call the toolbar picker and `/table` make. Asserts header, separator and 3-column rows in the document. |
| Bold | Automated. Real `mikedown.toggleBold` after a hook select-all; asserts `**plain words**`. |
| Source mode and back | Partly. Real `mikedown.toggleSourceMode` twice; text unchanged, not dirty. The host cannot observe whether the webview actually switched, so this proves no rewrite and no dirty flag only. |
| `/date` | Automated through the real slash menu: type `/date` into an empty doc, send Enter through ProseMirror key handling. Asserts today's ISO date and that `/date` is gone. |
| Settings persistence | Automated via `saveSettings` through the provider seam: `mikedown.fontFamily` is written, panel closed and reopened, value persists. The Settings modal UI is not driven. |
| Sidebar | Partly. Real `mikedown.toggleSidebar` runs without dirtying. The pin button click (hook) posts `sidebarSetPref`; `mikedown.sidebar.visibility` goes to `always`, then `never`. Whether the sidebar is visually open is not observable from the host. |
| Close and reopen | Automated. Edit, save, close, reopen: same text, not dirty, disk matches. |
| Diff path | Automated. `vscode.diff` with the same file on both sides forces a second resolve for one `fsPath`; asserts a built-in text diff tab replaces it, then after closing, a bold edit lands in the document. A real Git diff was not used (the test instance has no repo for temp fixtures). |
| Export | Automated. `mikedown.exportHtml` with `showSaveDialog` stubbed; asserts a standalone HTML file with rendered heading and `<strong>`. Print dialog not touched. |

## Test hook

`src/webview/editor-main.ts` handles `{ type: '__testOp' }` (ops: click, selectAll, endOfDoc, insertTable, type, key) only when the body has `data-test-hooks="1"`. The provider adds that attribute only when `MIKEDOWN_TEST_HOOKS=1` in the extension host, which the test suite sets itself. The extension export gains `postToActivePanel`. No message shapes or core behavior changed.

## Files

- Modified: `src/webview/editor-main.ts`, `src/markdownEditorProvider.ts`, `src/extension.ts`
- New: `test/integration/parityGapfill.test.ts`

## Test counts

| Gate | Before | After |
|---|---|---|
| compile | OK | OK |
| test:unit | 906 / 2 todo | 906 / 2 todo |
| test:edge | 22 | 22 |
| test:integration | 38 | 47 (ran twice, stable) |

## Bugs found

None. Note: `/date` only triggers at the start of an empty block, so the test uses an empty document.

## Review Materials

- /Users/michaeljosephwork/git/mikedown/test/integration/parityGapfill.test.ts
- /Users/michaeljosephwork/git/mikedown/src/webview/editor-main.ts (see `runTestOp`)

Remaining hands-on list (about 5 minutes, `npm run dev`):

- [ ] Paste an image from the clipboard (file appears next to the doc)
- [ ] Print via the toolbar Share menu (print dialog opens)
- [ ] Visual check: source mode actually switches and back, sidebar actually shows and hides, body font visibly changes in the Settings modal, table renders
