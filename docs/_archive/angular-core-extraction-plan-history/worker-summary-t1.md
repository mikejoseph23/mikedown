# Worker Summary: T1 — VS Code parity tests (automated block)

## Status

Automated block complete. Hands-on block is the user's and is not ticked.

**Start:** 2026-10-22 16:05 · **End:** 2026-10-22 16:16

## Commits

| SHA | Step |
|---|---|
| `6c34248` | Factory tests (`factory.test.ts`); harness exports `stubLayoutMeasurement` |
| `80e992d` | Core fix: `/properties` stayed visible with the sidebar off |
| `1ba7b8e` | Host-gating tests (`host-gating.test.ts`) |
| `abf1506` | Remove stray `tagExtract.ts-E` |
| `b5013b0` | VsCodeHost wire-format tests (`vscodeHost.test.ts`) |
| `197b8f0` | Plan tracker and Progress Log |

## Work completed per automated checkbox

- **factory.test.ts.** `createMikeDownEditor` with `NoopHost` in a bare `<div>`.
  - Round-trips `test/fixtures/sample.md` and every `test/fixtures/edge-cases/*.md`. Each is checked two ways: same words in and out (the serializer legitimately normalizes emphasis markers, table padding, blank quote lines, `plaintext` fence language, CRLF), and a fixed point (loading the output returns the same output).
  - `setMarkdown` does not call `onChange`. A user edit calls it once with `pristine: false`. Undo back to the loaded text reports `pristine: true`.
  - `destroy()`: every `window` and `document` listener added is removed (matched by type, function and capture flag), the container has zero child nodes, nothing of the editor remains in `document.body`, and no notification reaches the host afterward.
- **host-gating.test.ts.**
  - No `uploadImage`: a pasted image changes nothing. With it: upload is called and an image node is inserted (positive control).
  - No `pickImage`: `/image` is missing from the slash menu. With it: present.
  - Sidebar feature off: `/properties` missing. On: present.
  - Print: it lives only in the Share dropdown (`button[data-action="share"]`, entry `data-tdd-id="print"`). With no `printDocument`, `viewInBrowser` or `exportHtml`, no Share button. With `printDocument`, Share shows a Print entry whose click calls the host with the HTML. With only `viewInBrowser`, Share has no Print entry.
  - Two editors on one page: separate content, separate `onChange` hosts, separate active states (bold caret in A leaves B's Text Format button inactive). Destroying A leaves B working.
- **vscodeHost.test.ts.** Every `VsCodeHost` method is asserted against the exact payload the provider switch handles (`edit`, `stats`, `openLink`, `saveSettings`, `toggleTheme`, `openKeybindings`, `savePastedImage`, `pickImage`, `resizeImage`, the knowledge-base requests, tag and heading notifications, output methods, four sidebar prefs). Generated `requestId` values are matched by pattern and replaced by a token. Base64 chunking is checked on a payload over two chunks. Reply routing is covered for upload, pick (cancel gives null), resize, tags (unsolicited push is not consumed), diff, and non-reply messages.

## Files modified

- New: `packages/core/test/factory.test.ts`, `packages/core/test/host-gating.test.ts`, `test/unit/vscodeHost.test.ts`
- `test/harness/webviewHarness.ts` (export `stubLayoutMeasurement`)
- `packages/core/src/editor.ts` (removed the second `setSlashHiddenCommands` call)
- Deleted `packages/core/src/shared/tagExtract.ts-E`
- `angular-core-extraction-plan.md` (tracker row, Progress Log)

## Test status

| Gate | Before | After |
|---|---|---|
| `npm run compile` | OK | OK |
| `npm run test:unit` | 859 passed, 2 todo | 906 passed, 2 todo |
| `npm run test:edge` | 22 | 22 |
| `npm run test:integration` | 38 | 38 |
| `npm run lint` | 0 errors | 0 errors (1,056 warnings) |

## Issues or blockers

None blocking.

## Notes for orchestrator

- **Core bug fixed.** `editor.ts` called `setSlashHiddenCommands` twice. The later call (`/image` only) replaced the first (`/image` and `/properties`), so `/properties` showed with `sidebar: false` whenever `pickImage` existed. The VS Code shell turns the sidebar on, so no VS Code behavior changed.
- **Module singletons confirmed.** The slash menu, its hidden-command list and the toolbar dropdown are module-level, so two editors with different capabilities share them (last one created wins for hidden slash commands). The two-editor test covers content, notifications and toolbar state only. M3/M4 should decide whether the hidden list becomes per instance.
- **Listener accounting.** Counts of `removeEventListener` calls exceed `addEventListener` calls on `document` (popups remove listeners they added before the spy). The test therefore checks per-listener balance, which is stricter than raw counts. No leak found.
- `ready` and host replies were awaited with `vi.waitFor` and a macrotask tick; no assertion was weakened.

## Review Materials

- /Users/michaeljosephwork/git/mikedown/packages/core/test/factory.test.ts
- /Users/michaeljosephwork/git/mikedown/packages/core/test/host-gating.test.ts
- /Users/michaeljosephwork/git/mikedown/test/unit/vscodeHost.test.ts

### Hands-on checklist (user, about 10 minutes)

Start: `cd ~/git/mikedown && npm run dev` (dev VS Code on `test/workspace`). Open any `.md` (for example `test/workspace/export-fixture.md`) with MikeDown. Expected: everything behaves as in 2.14.2.

- [ ] Type text, bold with `Cmd+B`
- [ ] Insert a table from the toolbar picker
- [ ] Paste an image from the clipboard (file appears next to the doc)
- [ ] `Cmd+/` to source mode and back
- [ ] `/date` slash command
- [ ] Gear: change the body font, reload, font persists
- [ ] Toggle the sidebar, click an Outline entry
- [ ] Print via the toolbar Share menu (print dialog opens)
- [ ] Close and reopen the tab (content intact, not dirty)

Extra items from M2:

- [ ] Share menu entries (View in Browser, Print / Export as PDF)
- [ ] Source toggle button and `Cmd+/` agree
- [ ] Settings tab order and row order, including Images and About
- [ ] Sidebar footer support link and its dismiss (x)
- [ ] Image resize from the context menu
- [ ] Find/replace in both WYSIWYG and source modes
- [ ] Theme toggle
- [ ] Diff view: open a Git diff, close it, editor becomes editable again (`setReadOnly(false)`)
