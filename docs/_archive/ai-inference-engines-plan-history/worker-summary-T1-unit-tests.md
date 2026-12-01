# Worker summary: T1 Unit tests

**Status:** Completed

**Commit:** `ea462de` on `ai-engines` (worktree `/Users/michaeljosephwork/git/mikedown-ai-engines`), not pushed.

**Start:** 2026-10-25 15:35 · **End:** 2026-10-25 15:43

## Work completed

- [x] `packages/core/test/ai-schema.test.ts` (34 tests): defaults, unknown keys preserved on every object and through serialize/parse, engine ids generated once and stable across parse/serialize/parse (second parse never calls the generator), duplicate ids, malformed entries dropped with a warning and never thrown, flat/nested/wrapped input, model capability handling, patch keys.
- [x] `packages/core/test/ai-router.test.ts` (67): all 19 fixture scenarios (strict match plus `reason` present exactly when `viaFallback`), master/feature switches, route choice, every unusable code, capability gating (vision, summarize context incl. null window, JSON tasks, `requiresAny` for continue, feature-level requirements), all four fallback modes, cloud gate (`allowCloud`, consent unknown/granted/refused, pinned locality, `localNetworks`), `viaFallback`/`reason`, disabled and `missing` models skipped, purity. Mutation-checked: removing the local-to-cloud guard or the consent-refused check fails tests.
- [x] `packages/core/test/ai-locality.test.ts` (21): loopback, link-local, IPv6, IPv4-mapped, RFC 1918 edges, `.local` and the other suffixes plus look-alikes, WireGuard range via `localNetworks`, suffix and exact-host entries, public hosts, unparsable input, pinned override, `localityMismatch`.
- [x] `packages/core/test/ai-capabilities.test.ts` (28): heuristics for ids from `~/git/home-lab/local-ai/model-catalog` (read fine): Qwen VL vs non-VL, Qwen 3.5+/3.8 Flash Next, Qwen3 Coder Next, Gemma 4/3/2, MiniMax M3, DeepSeek V4 Flash, Nemotron, nomic-embed, whisper; Anthropic/OpenAI tables; endpoint values beat heuristics; user edits survive re-discovery (and a settings round trip); missing/manual/new-model bookkeeping.
- [x] `packages/core/test/ai-sse.test.ts` (33): `SseParser` (CRLF/CR/LF, split lines, BOM, comments, multi-line data, `end()` flush), OpenAI and Anthropic readers (deltas, usage, finish/stop mapping, `[DONE]`, truncated stream gives `finishReason: 'error'`, error events), every stream split at every character, all 5 fixtures also split char by char.
- [x] `packages/core/test/ai-requests.test.ts` (30): endpoints per kind, auth headers, body per kind (`max_tokens` vs `max_completion_tokens`, Anthropic system lifting, no `temperature`, default `max_tokens`), `format: 'json'` per kind, image parts for both shapes, `requestOverrides` (win, deep merge, arrays replace, no mutation), embeddings, base64 helpers (vs Node `Buffer`).
- [x] Suites run green (below).

## Files modified

New only: `packages/core/test/ai-{schema,router,locality,capabilities,sse,requests}.test.ts`. No source or fixture files changed.

## Test status

- `npm run test:unit`: 128 files, 1823 passed, 2 todo (1610 before, plus 213 new).
- `npm run test:packages`: 5 files, 75 passed.
- ESLint is configured for `src/**` only (existing tests are not linted either); the new files were not linted.

## Issues or blockers

None.

## Notes for orchestrator

- Source bugs fixed: none. The tests found no defects in `packages/core/src/ai/`.
- Behaviour worth knowing (documented in the tests, not bugs): `SseParser` holds a trailing lone CR until the next chunk or `end()` (it may be half of a CRLF), so a CR-only stream's last event dispatches on `end()`. A cloud engine nobody was asked about is returned usable with `needsConsent: true` also from the fallback scan under `any`, so the caller must always honour `needsConsent` before sending.
- `ai-fixtures.test.ts` untouched and still green.

## Review Materials

none
