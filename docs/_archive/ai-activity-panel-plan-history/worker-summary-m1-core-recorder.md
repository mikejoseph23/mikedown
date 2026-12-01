# Worker Summary: M1 Core recorder and setting

**Status:** Completed. Commit `53c5cd8` on `ai-activity-panel`.
**Start / end:** 12:39 / 12:44 (Nov 5, 2026)

## Work completed

- `ai/schema.ts`, `ai/types.ts`, `ai/defaults.ts`: `activityPanel` in `AI_SETTINGS_KEYS`, `AiSettings` (boolean), default `false`, parsed like `showToolbarButton`.
- `packages/core/src/ai-activity.ts` (new): the log, a 50-entry ring (`AI_ACTIVITY_LIMIT`), `aiActivityStatus()` helper.
- `ai-request.ts`: `AiRunContext.activity?`. `runAiCompletion` builds the `AiCompletionRequest` once (`const request`), records an entry with that same object, appends deltas, closes with the result or the error. All recorder calls are wrapped in try/catch. Consent refusals and unusable routes happen before any entry opens, so nothing is recorded for them.
- `editor.ts`: `aiActivity` (lazy, made through `ui.createAiActivityLog()`), `aiRunContext(ui, ai)` helper used by both `runAiCompletion` call sites (rewrite popover, properties). It applies `currentAiSettings.activityPanel` on every call; `applyAiSettings` also mirrors it on each broadcast once the log exists; the pre-UI path keeps `activityPanel` in `currentAiSettings` too.
- `ai-ui.ts` exports `AI_ACTIVITY_LIMIT`, `aiActivityStatus`, `createAiActivityLog`; `ai-lite.ts` re-exports types only.
- `packages/core/test/ai-schema.test.ts`: defaults expectation gained `activityPanel: false`.

## Files modified

`packages/core/src/{ai-activity,ai-lite,ai-request,ai-ui,editor}.ts`, `packages/core/src/ai/{defaults,schema,types}.ts`, `packages/core/test/ai-schema.test.ts`.

## Test status

- `npx tsc -p tsconfig.webview.json --noEmit`: clean. `npx tsc -p tsconfig.json --noEmit`: clean.
- `npm run lint`: 0 errors (1274 warnings, pre-existing).
- `npx vitest run packages/core test/unit`: all pass (incl. `ai-lazy-load`, `ai-request` suites, `ai-schema` after the fixture update). The run prints 3 unhandled jsdom `elementFromPoint` errors from `table-editing.test.ts`; they occur on the untouched tree as well.
- `npm run test:packages`: 83 passed (shape test green).

## Issues or blockers

None. Not done (out of M1 scope): host side of the setting (`src/settings.ts` `effective('activityPanel')`, `package.json`, Desktop `schema.ts`/`desktopSettings.ts`) is M4; the Settings modal toggle is M3. Until M4, VS Code does not forward `activityPanel`, so it stays false there.

## Notes for orchestrator

Contract (`ai-activity.ts`):

```ts
AiActivityEntry {
  id: string;                 // the request's requestId
  startedAt: number;          // Date.now() just before host.ai.complete
  endedAt: number | null;     // null while streaming
  feature: string; task: string;
  route: { engineId; modelId; label; isLocal; viaFallback } | null;  // null for a tier-1 host
  thinking: AiRunThinking | null;
  request: AiCompletionRequest;   // same object passed to complete()
  response: { text; usage?; finishReason?; timing?; served? };  // text streams, rest set on success
  error: AiError | null;      // cancel = code 'cancelled'
  attempt: 1 | 2;
  retried?: true;             // extra: attempt 1 failed unreachable and a fallback entry follows
}
AiActivityStatus = 'streaming' | 'ok' | 'error' | 'cancelled' | 'fallback'
aiActivityStatus(entry)       // error -> error/cancelled; endedAt null -> streaming; route.viaFallback -> fallback; else ok
AiActivityLog {
  readonly enabled: boolean; setEnabled(on)  // false transition clears
  entries(): AiActivityEntry[]               // oldest first, copy; panel should reverse for newest first
  get(id); record(entry); update(id, patch | (entry) => patch); clear(); subscribe(fn) => unsubscribe
}
createAiActivityLog(); AI_ACTIVITY_LIMIT = 50
```

- Entries are replaced on `update`, never mutated; listeners fire on every change including each token, so the panel should throttle.
- Fallback: attempt 1 closes as an error (the `unreachable` error, `retried: true`); attempt 2 is a new entry whose `route.viaFallback` comes from the router.
- The editor does not expose the log yet. M3 needs a way to hand it to the panel: `aiActivity` is a closure variable in `editor.ts` created on first `aiRunContext` call, so before any request it is null. M3 should create it eagerly (e.g. in `onAiUiLoaded` or a small `getAiActivity(ui)` accessor) when it opens the panel.
- A tier-1 host with no `route` records `route: null`.

Review Materials: none
