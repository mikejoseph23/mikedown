# Worker Summary: M5 UI tests

**Status:** Completed
**Commit:** 85582ff
**Start / end:** ~13:03 / ~13:08 (2026-11-05)

## Work completed

- Wrote `packages/core/test/ai-activity-panel.test.ts` (12 tests), all passing:
  - Empty log: empty state and banner shown, body hidden, `data-recording="on"`.
  - Recorded entry: row shows feature, engine label and status; selecting it renders every message and the response verbatim; a `<script>` message and `<b>`/`<i>` in the response render as text (no elements, no side effect). Newest-first ordering.
  - Streaming: appends to the same text node (selection preserved), and no writes to list or detail `scrollTop` (jsdom has no layout, so writes are watched through an accessor).
  - Save buttons absent without `saveTextFile` (Save all hidden), present with it; `saveTextFile` receives `formatActivityExport` output and a `mikedown-ai-activity-YYYYMMDD-HHMM.txt` name, for both Save this request and Save all. Copy writes the same export to the clipboard. File name format checked from local time.
  - `formatActivityExport`: empty input gives `''`; a two-entry log (ok/local with usage and timing; error/cloud/fallback/attempt 2) as an inline snapshot, deterministic (UTC times).
  - Clear all empties the list and shows the empty state; `setEnabled(false)` clears and the panel shows the off state.
- No panel bugs found; `ai-activity-panel.ts` untouched.

## Files modified

- `packages/core/test/ai-activity-panel.test.ts` (new)

## Test status

- `npx vitest run packages/core/test/ai-activity-panel.test.ts`: 12/12 pass.
- `npm run test:unit`: 192 files, 3516 tests pass (2 todo). Exit 1 from the 3 known `elementFromPoint is not a function` errors in `table-editing.test.ts`; nothing else appeared.
- `npm run test:edge`: 3 files, 22 tests pass.

## Issues or blockers

None. The two hands-on items remain Mike's.

## Notes for orchestrator

- Row feature text is the feature label ("Rewrite selection"), not the id.
- Rapid `log.update` calls are throttled, so the tests call `handle.refresh()`.
- ESLint is configured for `src/**` only, so the test file is not linted.

Review Materials: none
