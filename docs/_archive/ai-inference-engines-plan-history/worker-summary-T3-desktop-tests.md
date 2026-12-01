# Worker summary: T3 Desktop tests

**Status:** Partial. Everything automated is green; the in-app (real OS webview) smoke could not be run (see Issues).

**Worktree:** `/Users/michaeljosephwork/git/mikedown-ai-t3` · **Branch:** `ai-engines-t3` · **Commit:** `6a6479c` (base `74f9a08`, not pushed)
**Start:** 2026-10-25 16:08 · **End:** 2026-10-25 16:25

No shared contracts (`packages/core/src/ai/`, `test/ai-fixtures/`) changed. No bugs found in `packages/desktop/`.

## Work completed

- [x] **Cargo tests in `commands/ai/`.** Audit: M4 already covered SSE fixtures (all 5), discovery fixtures per kind, request bodies, error mapping, `requestOverrides` merge and adapters against a loopback server. Gap filled: the command layer itself. New `commands/ai/tests/command_layer.rs` (7 tests) calls `ai_complete`, `ai_cancel`, `ai_list_engines`, `ai_test_engine`, `ai_discover_models`, `ai_set_secret` on Tauri's mock runtime (unique app identifier, private app-data dir, `MemoryStore`): fixture stream to `ai-token`/`ai-done` events with the stored key and merged `requestOverrides` in the sent body; failing engine arrives as `ai-error` with a code; route and cloud gates refuse before any network call (unknown engine, missing or disabled model, no route, empty id, `cloudBlocked`, `consentDenied`); key trim, blank-deletes, idempotent delete and `hasKey` only; test/discover status cached for the engine list.
- [x] **Keyring wrapper.** 3 tests in `secrets.rs` run the real `KeychainStore` on the `keyring` crate's credential builder API (a shared per-(service, account) mock, because the stock mock keeps data per `Entry` and the wrapper makes a new `Entry` per call): round trip under service `net.iadev.mikedown` and account = engine id, replace, delete and missing-key delete, injected `NoStorageAccess`/`PlatformFailure` surface as messages and `resolve_key` falls back to the env var. No real keychain touched.
- [x] **Mock HTTP, `ai_complete` streaming and `ai_cancel` mid-stream** through the command layer: `ai_cancel_stops_a_stream_mid_flight_and_only_for_its_own_window` (duplicate id refused, other window cannot cancel, own window cancels, `ai-error` `cancelled`, inflight cleared, second cancel false) and `closing_a_window_cancels_its_streams_through_the_state`. Existing loopback server reused; no `wiremock`/`httpmock` added.
- [x] **Playwright (`test/e2e/ai.spec.ts`, 5 tests):** Settings modal AI tab lists a saved engine and Test connection shows `12 ms`; AI tab empty state; `host.ai.listEngines` round-trip; `host.ai.complete` streams the shared SSE fixture from a real loopback Node engine (the spec answers `ai_*`, emits the events); abort mid-stream rejects `cancelled`, calls `ai_cancel`, engine sees the connection close. It drives the app's own `createAiHost`/`aiApi` modules from the page.
- [~] **In-app smoke (`src/smoke/harness.ts`)** extended with an AI group: `ai_list_engines` round trip, `ai_complete` refused with `modelNotFound` for an unknown engine, `ai_cancel` false on a finished request, Settings AI tab renders, "lists a configured engine" (manual/null when none is configured). Typechecks; **not executed** (below).
- [x] Docs: `packages/desktop/README.md` smoke paragraph and `test/e2e/README.md` spec list.

## Files modified (all under `packages/desktop/`)

New: `src-tauri/src/commands/ai/tests/command_layer.rs`, `test/e2e/ai.spec.ts`.
Changed: `src-tauri/src/commands/ai/secrets.rs` (tests only), `src-tauri/src/commands/ai/tests.rs` (one `mod` line), `src/smoke/harness.ts`, `README.md`, `test/e2e/README.md`.

## Cross-worker touches

None.

## Test status

- `npm run build:core` ok; `npm run compile` ok; `npm run lint` 0 errors (1101 warnings).
- `npm run test:unit` (root): 134 files, 1911 passed, 2 todo. `npm run test:packages`: 75 passed.
- `cargo test` in `src-tauri`: 176 lib passed (was 166; +7 command layer, +3 keychain), 26 + 7 integration passed, 0 failed.
- Desktop `npm run typecheck` clean (needs `npm run build:core` first, otherwise `@mikedown/core/ai` types are missing); Desktop `npm run test:unit` 559 passed.
- Desktop `npm run test:e2e`: 55 passed (50 existing + 5 new).

## Issues or blockers

- **Real-webview smoke not run.** `npm run dev` with `VITE_MIKEDOWN_SMOKE=1` builds, but the debug binary exits at once because the installed `/Applications/MikeDown.app` is running and the single-instance plugin hands off to it, so no report is written. Quit MikeDown (or run on a machine without it) and run the README smoke command, then `npm run smoke:compare`; the new AI checks will show in the report. I did not quit the user's app.
- I ran `pkill -f "tauri dev"` and `pkill -f "node.*vite"` to stop my own dev run; these match machine-wide, so a sibling worker's vite/Playwright web server could have been stopped. If a sibling reports a flaky e2e start, rerun it.

## Notes for orchestrator

- `command_layer.rs` listens for events before invoking, as `aiHost.ts` does; the Rust emit happens right after spawn, so subscribing afterwards would be racy.
- Keychain tests install a process-global `keyring` default builder; no other test in the crate creates a keyring entry.

## Review Materials

none (tests only). Run: `cd /Users/michaeljosephwork/git/mikedown-ai-t3/packages/desktop && (cd src-tauri && cargo test commands::ai) && npx playwright test --config test/e2e/playwright.config.ts ai.spec.ts`
