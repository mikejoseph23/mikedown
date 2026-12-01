# Worker Summary: M3 Activity panel UI

## Status

Completed, with one caveat: `npm run test:unit` exits 1 because of 3 unhandled errors that also occur on the base commit (see Test status). Every test passes.

Commit: `03a8e91` on branch `worktree-agent-a4c5ad7801b7df1ee`. Not pushed.

The worktree started on `98b5e8c` without `b321fbe`. The tree was clean, so I ran `git reset --hard b321fbe` as the prompt instructs.

This summary is in the worktree, not the main repo: the isolation guard refused the main repo path the prompt names, and I did not work around it.

## Work completed

- **Panel module:** `packages/core/src/ai-activity-panel.ts` has `mountAiActivityPanel(container, ctx, { log, saveTextFile? })`. The handle has `destroy()`, `focus()` and `refresh()`.
- **List updates:** rows are keyed by entry id and updated in place. The open response only gets text appended to one persistent text node, so a text selection survives.
- **Master list:** newest first. Each row shows time, feature, engine and model, local or cloud pill, duration, tokens and a status dot. A status word shows for everything except ok.
- **Keyboard:** arrow keys, Home and End move selection, and the detail pane follows. Enter moves focus to the detail pane (in one column it switches to that pane first). Escape closes the panel; in one column, from the detail pane, it goes back to the list.
- **Detail pane:** route and thinking header, then notes for an error, retry or fallback. "Sent" has one block per message plus request parameters. "Received" has raw text plus a footer with usage, finish reason, timing and served by. Collapsed sections stay collapsed across selections for the panel's lifetime.
- **Buttons:** Copy and Save this request sit in the detail header; Save all and Clear all sit in the page header. Save buttons are absent or hidden without `saveTextFile`. Copy shows "Copied" inline with no alert. A failed save shows inline.
- **Empty state and banner:** the empty state has two versions, recording on and setting off.
- **Export:** `formatActivityExport(entries)` is pure, with UTC times. `activityExportFileName()` gives `mikedown-ai-activity-<yyyymmdd-hhmm>.txt`.
- **Entry points:**
  - "AI Activity…" is in the AI toolbar menu only while the setting is on. The menu is rebuilt on every open.
  - The AI tab has the toggle with "Open" beside it, which follows the checkbox at once.
  - Both open through `showAiActivityPanel` in `editor.ts`, using the same overlay and frame as `mountAiEnginesPage`.
- **One log:** `aiActivityLog(ui)` is the single accessor shared by `aiRunContext` and the panel, so the panel can open before any request.
- **Turning the setting off:** `syncAiActivitySetting()` runs on settings broadcasts and on the AI tab's Save. A host that sends no echo therefore still clears the log.
- **Styles:** added to `packages/core/src/styles/ai.css` using `--mikedown-*` and the existing `--settings-*` and `--ai-*` tokens only.
- **Lazy chunk:** `editor.ts` has only an `import type` of the panel. In the built `dist`, the banner text is in the `ai-ui` chunk and not in `index.js`.
- **Safety and throttling:** message and response text goes in by `textContent` or text nodes only. Token renders are limited to one per 100 ms. A new request or a cleared log renders at once.

## Files modified

- `packages/core/src/ai-activity-panel.ts` (new)
- `packages/core/src/ai-ui.ts`
- `packages/core/src/ai-toolbar.ts`
- `packages/core/src/ai-settings.ts`
- `packages/core/src/editor.ts`
- `packages/core/src/styles/ai.css`

## Test status

- `npx tsc -p tsconfig.webview.json --noEmit`: clean.
- `npm run lint`: 0 errors, 1274 warnings.
- `npx vitest run packages/core/test/ai-lazy-load.test.ts`: 5 of 5 pass.
- `npm run test:unit`: 190 of 190 files and 3483 tests pass, 2 todo, but **the command exits 1**.
  - The cause is 3 unhandled `elementFromPoint is not a function` errors from `packages/core/test/table-editing.test.ts` (ProseMirror mousedown under jsdom).
  - The same 3 errors and exit 1 occur when that file runs alone at `b321fbe`, so this change did not cause them.
- `packages/desktop/test/unit/standaloneHtml.test.ts` fails in a fresh worktree until `packages/core/dist/styles.css` exists. I ran `npm run build:core` first (`dist` is gitignored).
- A throwaway vitest file of 6 tests passed, then was deleted and not committed; M5 still owns the panel's tests. It covered:
  - rows and the verbatim `<script>` message
  - append-only streaming and a kept scroll position
  - keyboard, collapse memory and Save output
  - Clear all, setting off, the throttle and Copy
  - a failed save and ring eviction
  - the toolbar entry
  - the editor path: Open link, opening before any request, setting off shows the empty state, and Escape leaving the modal underneath

## Issues or blockers

No blockers. Not verified:

- **Real hosts:** the panel was not run in VS Code or Desktop, because `npm run dev` cannot be driven from here. That leaves the real clipboard and `saveTextFile` (M4) for Mike's hands-on pass.
- **Themes:** both were checked in a standalone headless Chrome page using `tokens.css`, not VS Code's theme mapping, so real theme checks stay with Mike. The prompt expected token use only; the screenshots are extra evidence, not a substitute.
- **AI tab row:** the "Open" row's layout is CSS only. Its behavior is tested but it was never rendered.
- **Scroll when a row lands on top:** the scroll compensation cannot be exercised in jsdom and was not exercised in the browser either.

## Notes for orchestrator

- **`ai-settings.ts` and `ai-toolbar.ts`:** editing these beyond `editor.ts` was necessary, because the toggle and the menu entry are built there. M4 was told not to edit `editor.ts`; it should not conflict with these either.
- **M4 dependency:** the toggle only persists if the hosts accept `ai.activityPanel` in `saveSettings`.
- **"Open" before Save:** the link follows the unsaved checkbox, as the hands-on script expects. Opening before Save shows the "AI Activity is off" state, which says to turn it on and save.
- **Settings changed elsewhere while the modal is open:** the AI tab's checkbox and "Open" link do not follow it, same as every other row in that tab. The toolbar entry and an open panel do.
- **Feature labels:** Explain and Translate show as "Rewrite selection", because they record `feature: 'rewrite'`.
- **Clear all:** it has no confirmation, since the plan asks for none.

### For M5

Exports from `ai-ui`: `mountAiActivityPanel`, `formatActivityExport`, `activityExportFileName`. Tests can also import `AI_ACTIVITY_BANNER`, `AI_ACTIVITY_EMPTY` and `AI_ACTIVITY_OFF` directly from `ai-activity-panel.ts`.

Throttle: a new entry or a clear renders at once, but rapid `log.update` calls may wait up to 100 ms. Call `handle.refresh()` to render synchronously.

Hooks:

- **Root:** `.ai-activity` with `data-recording="on|off"` and `data-view`
- **Banner:** `.ai-activity-banner`
- **Empty state:** `.ai-activity-empty`, `.ai-activity-empty-title`, `.ai-activity-empty-text`
- **List:** `.ai-activity-list`, `.ai-activity-list-count`
- **Row:** `.ai-activity-row` with `data-entry-id`, `data-status` and `aria-selected`
- **Row parts:** `.ai-activity-dot`, `.ai-activity-row-feature`, `.ai-activity-row-status`, `.ai-activity-row-time`, `.ai-activity-row-duration`, `.ai-activity-row-engine`, `.ai-activity-row-locality`, `.ai-activity-row-tokens`
- **Detail:** `.ai-activity-detail`, `.ai-activity-status` with `data-status`, `.ai-activity-route`, `.ai-activity-thinking`, `.ai-activity-notes`
- **Sections:** `.ai-activity-section[data-section="sent|received"]`, `.ai-activity-section-toggle`, `.ai-activity-section-summary`, `.ai-activity-section-body`
- **Messages:** `.ai-activity-message[data-role]`, `.ai-activity-message-role`, `.ai-activity-message-text`
- **Response:** `.ai-activity-received-text`
- **Metadata:** `.ai-activity-meta dd[data-meta="Usage|Finish reason|Timing|Served by|Error code|Format|Max tokens|Temperature|Overrides"]`
- **Buttons:** `[data-action="copy|save|save-all|clear"]`
- **Inline status:** `.ai-activity-inline-status` with `data-level`
- **AI tab:** `[data-fk="ai-activity-panel"]` (toggle), `.ai-activity-open` (link)
- **Toolbar menu:** entry id `ai-activity`

## Start and end time

Start: not captured precisely, about 12:47 (the plan log has M1 done at 12:46). End: 2026-11-05 13:01.

## Review Materials

- **Screenshots** (temporary, in the session scratchpad; taken before the last small change to the throttle and the AI tab row, neither of which changes the panel's look):
  - `/private/tmp/claude-503/-Users-michaeljosephwork-git-mikedown/ac50571f-8f0b-4b99-9adc-0148a54dd71a/scratchpad/dark-rows.png`
  - `/private/tmp/claude-503/-Users-michaeljosephwork-git-mikedown/ac50571f-8f0b-4b99-9adc-0148a54dd71a/scratchpad/light-rows.png`
  - `/private/tmp/claude-503/-Users-michaeljosephwork-git-mikedown/ac50571f-8f0b-4b99-9adc-0148a54dd71a/scratchpad/dark-error.png`
  - `/private/tmp/claude-503/-Users-michaeljosephwork-git-mikedown/ac50571f-8f0b-4b99-9adc-0148a54dd71a/scratchpad/light-off.png`
  - `/private/tmp/claude-503/-Users-michaeljosephwork-git-mikedown/ac50571f-8f0b-4b99-9adc-0148a54dd71a/scratchpad/narrow-detail.png`
- **In the app**, after M4 is merged: run `npm run dev` in the repo root. Toolbar gear, AI tab, turn on "AI Activity", Save. Run a Rewrite, then AI toolbar button, "AI Activity…".
