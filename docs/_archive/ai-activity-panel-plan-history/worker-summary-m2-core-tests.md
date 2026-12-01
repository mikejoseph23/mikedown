# Worker Summary: M2 Core tests

## Status
Completed

## Work completed
- Added `packages/core/test/ai-activity.test.ts` (18 tests):
  - Log: no-op while disabled, enable then disable clears, subscribers fire per change (and stop after unsubscribe), unknown-id update is a no-op, update replaces rather than mutates, ring of 50 drops the oldest on the 51st.
  - `aiActivityStatus` mapping.
  - `runAiCompletion` into the log: tier-1 one entry (`request.messages` is the same array, `request` is the object given to `complete`, `route: null`, text equals concatenated deltas, metadata asserted flat as `response.usage/finishReason/timing/served`, no `response.result`; one change per token); off log records nothing; tier-2 route recorded and entry streams until done; unreachable before any token gives two entries (attempt 1 error + `retried: true`, attempt 2 `route.viaFallback: true`, status `fallback`); cancel mid-stream gives `error.code === 'cancelled'`; cancel before send records nothing; consent refusal with no fallback records nothing, and refusal falling back to a local engine records only the sent request.
  - Settings: `activityPanel` defaults false, accepts true (flat and `ai.` key), ignores non-booleans.
- No recorder bugs found; `ai-activity.ts` and `ai-request.ts` untouched.

## Files modified
- packages/core/test/ai-activity.test.ts (new)

## Test status
- `npx vitest run packages/core/test/ai-activity.test.ts`: 18 passed.
- `npm run test:unit`: 191 files, 3501 passed. Run 1 had one failure in `packages/core/test/table-editing.test.ts` ("leaves no custom selection classes behind", a jsdom dispatchEvent error); it passes alone and in two later full runs. Every full run reports 3 "Unhandled Errors" originating in table-editing.test.ts (pre-existing, unrelated to this milestone).

## Issues or blockers
None.

## Notes for orchestrator
- table-editing.test.ts is flaky/noisy under the full suite independent of this work.
- M1's flat response shape confirmed (plan wording `response.result` does not apply).

## Start and end time
Start ~12:44, end ~12:49 (local).

## Review Materials
packages/core/test/ai-activity.test.ts
