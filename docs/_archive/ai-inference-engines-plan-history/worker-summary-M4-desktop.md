# Worker summary: M4 Desktop

**Status:** Completed

**Commit:** `f000f82` on `ai-engines-m4` (worktree `/Users/michaeljosephwork/git/mikedown-ai-m4`), base `dd91eee`, not pushed.

**Start:** 2026-10-25 15:41 · **End:** 2026-10-25 15:59

## Work completed

- [x] `Cargo.toml`: `reqwest` 0.12 (`json`, `stream`, `rustls-tls`, no default features), `futures-util`, `tokio` (`sync`, `macros`, `time`), `keyring` 3 per OS (`apple-native` on macOS, `windows-native` on Windows, bare elsewhere). Dev-dependency `tokio` with `net`/`io-util`/`rt-multi-thread` for the loopback test server. `Cargo.lock` updated.
- [x] `commands/ai.rs`: `ai_complete(request) -> channel id` (streams `ai-token:<id>`, `ai-done:<id>`, `ai-error:<id>` to the calling window with `emit_to`), `ai_cancel(id)`, `ai_list_engines`, `ai_test_engine(id)`, `ai_discover_models(id)`, `ai_set_secret(id, key)`, `ai_request_cloud_consent(id)` (dialog plugin, native), all registered in `lib.rs`. Plus pure ports in `commands/ai/`: `sse.rs`, `requests.rs`, `discovery.rs`, `locality.rs`, `errors.rs`, `model.rs`, `secrets.rs`.
- [x] `commands/ai/providers/{openai_compatible,lmstudio,ollama,anthropic,openai}.rs` behind a `ProviderAdapter` trait (`list_models`, `probe`, `complete`), dispatch in `providers/mod.rs`. LM Studio falls back from `/api/v0/models` to `/v1/models`; Ollama runs `/api/tags`, `/api/show` per model (4 at a time) and `/api/ps` for `loaded`; Anthropic pages `/v1/models`. `embed` is not implemented (not in the checklist; `host.ai.embed` is optional).
- [x] Secrets: keychain service `net.iadev.mikedown`, account = engine id. Lookup order stored key, then `apiKeyEnv`, then none (a locked keychain still allows the env fallback). The Dock-launch sparse environment is documented in `secrets.rs` and the Desktop README; surfacing it in the AI tab is M3's.
- [x] Consent: `ai.consent.<engineId>: true` in the window's folder `.mikedown/settings.json` (other keys kept; a damaged file is not overwritten); lone-file windows and "Not now" are remembered for the session only. `allowCloud` read from the global file only. The Rust side runs the cloud gate itself (`cloudBlocked`, `consentDenied`).
- [x] `settings/schema.ts`: `ai.enabled`, `ai.allowCloud`, `ai.engines`, `ai.routing`, `ai.features`, `ai.localNetworks` in `DESKTOP_KEY_DEFAULTS`. `APP_WIDE_KEYS` (`ai.engines`, `ai.allowCloud`, `ai.localNetworks`) are dropped from folder files with a banner reason, and a "Save for this folder" save writes them to the global file (OPEN-4). `settings/aiSettings.ts` builds typed `AiSettings` (`settings.ai`) for every editor and new editors; the store, `desktopSettings.ts` and `store.ts` carry it. Engines deleted in a save trigger `ai_set_secret(id, null)`.
- [x] `host/aiApi.ts` (invoke and event wrapper), `host/aiHost.ts` (`MikeDownAiHost` tier 2: listeners registered before the invoke, unlistened on done/error/abort/failed invoke), wired as `TauriHost.ai` when `deps.ai` is given and in `main.ts`. The checklist said to put it in `tauriHost.ts`; it lives in `aiHost.ts` (testable with a fake api) and `TauriHost` exposes it.
- [x] `capabilities/default.json`: description says AI network calls go through `commands/ai.rs` only. No new permissions (custom commands need none; `core:event:allow-listen` already present).
- [x] Multi-window: in-flight requests are keyed per window; `ai_cancel` only cancels the caller's own; `WindowEvent::Destroyed` in `lib.rs` calls `ai::cancel_window`. `WindowRegistry::folder_of` added so consent uses the window's reported folder, not a webview argument.

Also: `packages/desktop/README.md` section, `test/e2e/fixtures.ts` stub for `ai_list_engines`, `@mikedown/core/ai` alias in desktop `tsconfig.json`, `vitest.config.ts` and the dev source plugin in `vite.config.ts` (it now resolves folder entries such as `ai/index.ts`).

## Files modified

New: `src-tauri/src/commands/ai.rs`, `src-tauri/src/commands/ai/{model,errors,sse,requests,discovery,locality,secrets,tests}.rs`, `src-tauri/src/commands/ai/providers/{mod,openai_compatible,lmstudio,ollama,anthropic,openai}.rs`, `src/host/{aiApi,aiHost}.ts`, `src/settings/aiSettings.ts`, `test/unit/{aiHost,aiSettings}.test.ts`.

Changed: `Cargo.toml`, `Cargo.lock`, `capabilities/default.json`, `commands/mod.rs`, `commands/multiwindow.rs`, `lib.rs`, `src/host/tauriHost.ts`, `src/main.ts`, `src/settings/{schema,desktopSettings,store}.ts`, `test/e2e/fixtures.ts`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `README.md` (all under `packages/desktop/`).

## Cross-worker touches

None outside `packages/desktop/`. Core contracts (`packages/core/src/ai/`, `test/ai-fixtures/`) were read only.

## Test status

- `npm run build:core`: ok. `npm run compile`: ok.
- `npm run lint`: 0 errors (1066 warnings, unchanged).
- `npm run test:unit`: 130 files, 1848 passed, 2 todo (baseline 1823; +25 are the new Desktop tests, which the root run includes).
- `npm run test:packages`: 75 passed.
- `cargo build` clean, no warnings. `cargo test` in `packages/desktop/src-tauri`: 166 lib tests passed (46 are new `commands::ai::*`: SSE fixtures, discovery fixtures, requests, locality, secrets, errors, consent, cancel bookkeeping, and the adapters against a loopback HTTP server: OpenAI and Anthropic streams, error mapping, redirect refusal, cancel mid-stream, probe, LM Studio fallback, Ollama and Anthropic discovery), plus the existing 26 + 7 integration tests, 0 failed.
- `packages/desktop`: `npm run typecheck` clean; `npm run test:unit` 42 files, 559 passed (was 534 + 25 new).
- Not run: Playwright e2e (needs browsers), `tauri dev`, a live engine or the real keychain.

## Issues or blockers

- **Dist-mode `vite build` of Desktop fails on `@mikedown/core/ai`** (`vite build` without `MIKEDOWN_CORE=source`; source mode builds). Cause: the Desktop pin is `@mikedown/core` `0.1.0` (registry copy in `packages/desktop/node_modules`), which has no `./ai` export, while workspace core is `0.2.0`. This is the existing pin mechanism, not a bug in M4: before a Desktop release (M7) core with `./ai` must be published and the Desktop pin bumped. `RELEASE=1` builds will fail until then. `@mikedown/core` main-entry types (`MikeDownAiHost`, `AiSettings`) are also needed from the same version.

## Notes for orchestrator

- **Contracts unchanged.** Open Decisions applied: OPEN-4 (engines, `allowCloud`, and also `localNetworks` app-wide only; the last one is my addition because a folder file could otherwise re-label a public host as local and bypass the cloud gate), OPEN-5 (per-folder consent keyed by engine id), OPEN-6 (`requestOverrides` deep-merged last).
- **Split of work.** Rust returns only what the host knows: `EngineInfo` (`ok`, `isLocal`, `hasKey`, `latencyMs`, `error`) and discovered models with the endpoint's partial capabilities. The webview (`aiHost.ts`) owns the saved model list, completes capabilities with core's `mergeDiscoveredModels`, and persists via `ai.engines` (`saveEngines`, silent). `discoverModels` therefore saves settings as a side effect; a failure resolves as a status with `ok: false` and `error`, not a rejection.
- **Request ids.** The Rust channel id is the request id with characters outside `[A-Za-z0-9_-]` replaced by `_` (Tauri event names); `aiChannelId` in `aiApi.ts` does the same so listeners exist before the invoke. `complete` rejects with `{ code, message }` objects (`AiError`).
- **Cancel** from the webview rejects `cancelled` immediately and also calls `ai_cancel`; the Rust side emits a final `ai-error` that is ignored. A truncated stream with text returns `finishReason: 'error'` with the text; without text it rejects `unreachable`.
- **Rust does not check `ai.enabled`** (the master switch); core hides the surfaces, and the host gate is only the cloud one. No `AiErrorCode` exists for "disabled".
- **Folder `ai.enabled`, `routing`, `features`** follow the normal folder-wins merge and reach core as `settings.ai`; M3's modal must send `ai.engines` / `ai.allowCloud` through the normal patch (Desktop routes them to the global file even when "Save for this folder" is on).
- **Consent store is in a repo-writable file** (per the plan). A repo cannot guess an engine id, and it cannot add engines or enable the cloud, so the exposure is limited to pre-granting consent for an id it knows; worth a line in M7 docs if that matters.
- **T3 should cover** the Playwright side: the settings modal AI tab on Desktop once M3 merges (the e2e mock returns `[]` for `ai_list_engines` and `null` for other AI commands), the consent dialog, and a live oMLX/LM Studio run (`MIKEDOWN` dev host, `npm run dev -w packages/desktop`). M5 only needs `host.ai.complete`; `embed` and `transcribe` are not provided on Desktop yet.
- `cargo test` needs no keychain access (an in-memory `SecretStore` stands in); the first real `ai_set_secret` on macOS will show the usual Keychain prompt for an unsigned dev build.

## Review Materials

none (no UI of its own; the AI tab is M3's). To exercise the commands once M3 is merged: `npm run build:core && npm run dev -w packages/desktop`, open Settings (gear), AI tab, add an engine, Test connection.
