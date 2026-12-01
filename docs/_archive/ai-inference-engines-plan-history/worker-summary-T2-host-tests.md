# Worker summary: T2 Host tests

**Status:** Completed, with one live-coverage gap (LM Studio completions, see Issues).

**Start:** 2026-10-25 ~16:00 · **End:** 2026-10-25 16:07
**Worktree:** `/Users/michaeljosephwork/git/mikedown-ai-t2` · **Branch:** `ai-engines-t2` · **Commit:** `294e283` (not pushed)

## Work completed

- [x] `test/unit/ai-providers.test.ts` (27 to 53 tests): Ollama capabilities vs the `/api/show` fixture, `/api/show` failure, `/api/tags` fallback to `/v1/models`, bare oMLX list, Anthropic headers and capability tree, unreachable discovery for all five kinds; probe ok / auth / unreachable for all five kinds, probe timeout, caller-cancelled probe, Anthropic `?limit=1`; abort mid-stream and before first byte aborts the signal handed to `fetch`; `requestOverrides` in the body for all five kinds (deep merge, and overriding core's values); no auth header without a key; reasoning stream ending on `length`; JSON answer to a streaming request.
- [x] `test/unit/ai-engineService.test.ts` (21 to 40 tests): refused cloud and denied consent never reach the adapter, consent per engine, one shared prompt for racing requests, consent survives a new service, feature passed to the prompt, route-less cloud default gated, AI off; cancelled first request does not clear the second from the panel, other panels unaffected, stale `cancel` ignored, tokens after cancel dropped, `dispose`; `apiKeyEnv` fallback / stored-key precedence / no header, through the real adapters with a fake fetch (completions and probes); `AiSecrets` unit tests; keys pruned only for the removed engine, all engines removed, in-place edit keeps key, changed base URL voids the probe.
- [x] `test/unit/ai-protocol.test.ts` (10 to 25 tests): interleaved requests keep tokens and results apart, unknown/late replies ignored, unknown error code maps to `unknown`, already-aborted signal posts nothing, abort cancels only its own request, abort after done posts nothing, throwing `postMessage` rejects; bridge token order, cancelled / plain Error / malformed `aiComplete`, test/discover/setSecret errors keep `requestId`, failed consent answers denied, API key never echoed.
- [x] `test/live/ai-live.test.ts` (new) and `npm run test:ai-live` (`vitest run test/live`). Skipped unless `MIKEDOWN_AI_LIVE=1`; unreachable server or missing key skips that target. Per target: probe, probe without key is `auth` (oMLX), discovery, 20-token completion through `AiEngineService` with real adapters (key from `OMLX_API_KEY`), cancelled completion (cancel on first token or after 4 s) plus a follow-up probe. Model choice: oMLX `/api/status` `loaded_models` (prefers a "flash" build); LM Studio `state: loaded`; never loads a model. Overrides: `MIKEDOWN_AI_LIVE_{OMLX,LMSTUDIO,OLLAMA}_{URL,MODEL}`. `test:unit` only runs `test/unit` and `packages/core/test`, so `test/live` is already excluded.
- [x] Suites green, live run done.

## Files modified

`package.json` (`test:ai-live`), `test/unit/ai-{providers,engineService,protocol}.test.ts`, new `test/live/ai-live.test.ts`.

## Test status

- `npm run compile`: ok. `npm run lint`: 0 errors (1101 pre-existing warnings). `tsc -p tsconfig.json --noEmit`: clean.
- `npm run test:unit`: 131 files, 1941 passed, 2 todo (baseline 1867, +74). One earlier run showed 1 failure among 1940 passed while compile and lint ran just before; I could not catch which test (the next two full runs and 15 repeats of the three AI files were clean). Probably a pre-existing timing flake in another file.
- `npm run test:packages`: 75 passed.
- `npm run test:ai-live` (no env var): `Test Files  1 skipped (1)` / `Tests  13 skipped (13)`.
- `MIKEDOWN_AI_LIVE=1 npm run test:ai-live`, verbatim:

```
 ✓ ... oMLX > probe answers ok with a latency 6ms
 ✓ ... oMLX > probe without the key is auth 2ms
 ✓ ... oMLX > discovery lists models with ids and capabilities 6ms
 ✓ ... oMLX > streams a 20-token completion 2167ms
 ✓ ... oMLX > a cancelled completion rejects cancelled and leaves the server answering 4009ms
 ✓ ... LM Studio > probe answers ok with a latency 3ms
 ✓ ... LM Studio > discovery lists models with ids and capabilities 4ms
 ↓ ... LM Studio > streams a 20-token completion [LM Studio has no chat model loaded; not loading one for a test]
 ↓ ... LM Studio > a cancelled completion rejects cancelled and leaves the server answering [LM Studio has no chat model loaded; not loading one for a test]
 ↓ ... Ollama > (4 tests) [Ollama is not reachable at http://127.0.0.1:11434/v1]
 Test Files  1 passed (1)
      Tests  7 passed | 6 skipped (13)
```

## Issues or blockers

- **LM Studio completion and cancel tests skip**: every model there is `not-loaded` and the brief forbids loading one. To cover it, load a small model (e.g. `nvidia/nemotron-3-nano-4b`) and rerun, or set `MIKEDOWN_AI_LIVE_LMSTUDIO_MODEL=<id>` (LM Studio will JIT-load it).
- oMLX `/api/status` needs the API key (401 without it); the test sends it.

## Notes for orchestrator

- No source bugs found; no changes to `src/ai/`, `src/webview/vsCodeHost.ts`, `packages/core/src/ai/` or `test/ai-fixtures/`.
- A failed `aiRequestCloudConsent` in the bridge answers `aiConsent granted:false` (not `aiError`); consistent with M2's design, now pinned by a test.
- Live feature id must be a known one (`rewrite`); an unknown feature is treated as off ("live is turned off").

## Review Materials

none
