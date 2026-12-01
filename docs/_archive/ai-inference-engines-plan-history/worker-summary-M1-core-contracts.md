# Worker summary: M1 Core contracts

**Status:** Completed

**Commit:** `acf4b60` on `ai-engines` (worktree `/Users/michaeljosephwork/git/mikedown-ai-engines`), not pushed.

**Start:** 2026-10-25 15:17 · **End:** 2026-10-25 15:34

## Work completed

- [x] `packages/core/src/ai/types.ts`: every listed type, plus `AiLocality`, `AiCapabilitiesSource`, `AiServedBy`, `AiUsage`, `AiFinishReason`, `AiEngineStatusModel`, `AiDiscoveredModel`, `ProviderAdapter` (the host adapter shape, so M2 and M4 share one contract), constants `AI_ENGINE_KINDS`, `AI_CAPABILITY_FLAGS`, `AI_FALLBACK_MODES`, `AI_ERROR_CODES`, `DEFAULT_CONTEXT_TOKENS = 8192`.
- [x] `schema.ts`: `parseAiSettings(raw, { generateId?, onWarning? })`, `serializeAiSettings`, `defaultAiSettings`, `generateAiId`, `isKnownEngineKind`, `AI_SETTINGS_KEYS`.
- [x] `features.ts`: `AI_FEATURES` (rewrite available; ghostText, chat, summary, frontmatter, altText `planned`), `getAiFeature`, `resolveAiFeature`.
- [x] `tasks.ts`: `AI_TASKS` (the ten tasks), `getAiTask`, `combineRequirements`, `missingCapabilities`.
- [x] `locality.ts`: `detectLocality`, `engineLocality`, `localityMismatch`, `hostOfUrl`, `DEFAULT_LOCAL_NETWORKS`.
- [x] `capabilityHeuristics.ts`: family regex table, `ANTHROPIC_MODEL_TABLE`, `OPENAI_MODEL_TABLE` (longest prefix wins), `detectCapabilities`, `completeCapabilities`, `mergeDiscoveredModels`.
- [x] `router.ts`: `resolveRoute(settings, statuses, consent, { feature, task? })`, `isRouteUsable`.
- [x] `sse.ts` (`SseParser`, `createOpenAiStreamReader`, `createAnthropicStreamReader`, `createCompletionStreamReader`) and `requests.ts` (`engineEndpoints`, `buildAuthHeaders`, `buildCompletionBody`, `buildEmbeddingsBody`, `parseEmbeddingsResponse`, `mergeRequestOverrides`, base64 helpers).
- [x] `errors.ts`: `AI_ERROR_COPY`, `aiErrorCopy`, `makeAiError`, `toAiError`, `isAiError`, `aiErrorCodeFromHttp`.
- [x] `host.ts` `ai?: MikeDownAiHost`; `types.ts` `MikeDownSettings.ai?: AiSettings` and `MikeDownFeatures.ai` (default true, inert without `host.ai`); `./ai` export in `packages/core/package.json` and the `ai/index` tsup entry. Host-facing AI types are also re-exported (type only) from the main entry.
- [x] `@mikedown/core/ai` alias in `tsconfig.json` (paths plus include), `webpack.config.js` (both bundles), `vitest.config.ts`.
- [x] `test/ai-fixtures/`: 5 SSE streams, 5 discovery responses, 19 routing scenarios, `README.md` describing each shape.

Extras beyond the list (all pure, all in `@mikedown/core/ai`): `discovery.ts` (parsers for each discovery response, so M2 and M4 parse the same fixtures), `wire.ts` (`toWireCompletionRequest` / `fromWireCompletionRequest`: image bytes as base64 over postMessage, like `savePastedImage`), `presets.ts` (`AI_ENGINE_PRESETS` for M3's Add engine picker).

## Files modified

New: `packages/core/src/ai/{types,schema,features,tasks,locality,capabilityHeuristics,discovery,router,sse,requests,wire,errors,presets,index}.ts`, `packages/core/test/ai-fixtures.test.ts`, `test/ai-fixtures/**` (11 JSON files plus README).

Changed: `packages/core/src/host.ts`, `packages/core/src/types.ts`, `packages/core/src/index.ts`, `packages/core/package.json`, `packages/core/tsup.config.ts`, `tsconfig.json`, `webpack.config.js`, `vitest.config.ts`, `test/packages/package-shape.test.ts` (new `@mikedown/core ai subpath` suite: built ESM with no imports, no AI runtime dependency, `ai?: MikeDownAiHost` in `index.d.ts`).

## Test status

- `npm run build:core`: success (`dist/ai/index.js`, `dist/ai/index.d.ts`).
- `npm run compile`: both bundles compiled.
- `npm run lint`: 0 errors (1066 warnings, all pre-existing; the new `ai/` files have none).
- `npm run test:unit`: 122 files, 1610 passed, 2 todo (baseline 1579 plus 31 new fixture smoke tests).
- `npm run test:packages`: 5 files, 75 passed.
- `tsc --noEmit` on `tsconfig.json` and `tsconfig.webview.json`: clean.

## Issues or blockers

None.

## Notes for orchestrator

Open Decisions applied: OPEN-1 (pure parts in core), OPEN-2 (anthropic and openai kinds native, the rest via presets), OPEN-5 (consent is a per-engine map the caller supplies), OPEN-6 (`requestOverrides` merged last, deep for nested objects), OPEN-10 (id heuristics, else 8192).

Contract details M2, M3, M4 and T1 need:

- **Patch keys.** `serializeAiSettings` returns flat `ai.<key>` keys (`ai.enabled`, `ai.allowCloud`, `ai.engines`, `ai.routing`, `ai.features`, `ai.localNetworks`, plus any unknown top-level key). VS Code writes them as `mikedown.ai.<key>`, Desktop stores them flat. `parseAiSettings` accepts the nested object from `getConfiguration('mikedown.ai')`, a flat `ai.*` store, or `{ ai: {...} }`. `localNetworks` is a sixth top-level key; the plan says "five", but its own schema lists six.
- **Unknown keys** are kept at runtime on every object (top level, engine, model, route, feature entry). They are not in the TS types, so UI code must spread objects (`{ ...engine, name }`) rather than rebuild them.
- **Unknown engine kinds** (a newer version's) are kept on save but never routed (`engineUnsupported`).
- **Malformed entries** are dropped with `onWarning` (default `console.warn`), never thrown: an engine without `baseUrl`, a model without `id`, a duplicate model id, a route missing either id. A duplicate engine id gets a fresh id.
- **Model flags.** `AiModelConfig` adds `manual?: boolean` (hand-added models stay unmarked when discovery omits them) next to `missing?`. Models saved without capabilities get them from the heuristics (`capabilitiesSource: 'heuristic'`).
- **Router result.** OK: `{ engineId, modelId, viaFallback, reason?, task, isLocal, needsConsent }`. Unusable: `{ unusable: AiUnusableCode, reason (tooltip copy), task? }`. A cloud engine nobody has been asked about yet comes back usable with `needsConsent: true`. The caller then calls `requestCloudConsent`, records true or false in the consent map and resolves again; `false` makes the fallback run. A tier-1 host with no `requestCloudConsent` should treat `needsConsent` as granted. A failed probe (`status.ok === false`) is unusable; a missing status means never probed, which counts as usable.
- **Fallback.** `default` and `anyLocal` never hop from a local primary to a cloud engine; a cloud primary can fall back to local. `any` tries cloud last, and only through the gate.
- **Anthropic requests** never send `temperature` (API version `2026-10-21`, exported as `ANTHROPIC_API_VERSION`, rejects sampling parameters); `max_tokens` defaults to 4096; `format: 'json'` adds a system line. LM Studio's JSON mode is `json_schema` with a permissive object schema; the other OpenAI-style kinds use `json_object`. `openai` uses `max_completion_tokens` and `stream_options.include_usage`.
- **SSE readers.** `push(decodedText)` returns text deltas and `finish()` returns `{ text, finishReason, usage?, stopReason?, error? }`. A missing `[DONE]` or `message_stop` is `finishReason: 'error'`. oMLX `reasoning_content` and Anthropic thinking deltas are ignored. Hosts decode bytes with a streaming `TextDecoder` first.
- **Endpoints.** `engineEndpoints` derives LM Studio and Ollama native URLs by stripping a trailing `/v1`, and the Ollama preset base is `http://127.0.0.1:11434/v1`. Anthropic's base may be given with or without `/v1`.
- **Heuristics.** Qwen 3.5 and later (and `qwen4`) count as vision-capable, per the model catalog. Gemma 4 context is 131072 and MiniMax 196608; these are guesses the user can edit.
- **Fixtures.** M1 owns `test/ai-fixtures/`; `packages/core/test/ai-fixtures.test.ts` checks every fixture against the TS modules, so any change to a fixture must keep that test green.

## Review Materials

none
