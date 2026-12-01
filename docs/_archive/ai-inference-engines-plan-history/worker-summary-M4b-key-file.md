# Worker Summary: M4b Key file fallback (oMLX)

**Status:** Complete
**Worktree:** /Users/michaeljosephwork/git/mikedown-ai-keyfile
**Branch:** ai-engines-keyfile
**Commit:** see `git -C /Users/michaeljosephwork/git/mikedown-ai-keyfile log -1` (one commit on top of 80e30fc)
**Start/end:** 2026-10-25 ~17:00 to ~17:15 EDT

## Work completed

- [x] Type, schema, preset: `AiApiKeyFile` / `AiEngineConfig.apiKeyFile` in `packages/core/src/ai/types.ts`; `parseApiKeyFile` in `schema.ts` (trims both parts, drops a malformed value with a warning, keeps unknown keys inside it, round-trips); oMLX preset sets `~/.omlx/settings.json` / `auth.api_key`; `engineFromPreset` copies it. Tests in `packages/core/test/ai-schema.test.ts`.
- [x] VS Code lookup: `src/ai/secrets.ts` `AiSecrets.fileKey`, order stored, env, file. `AiSecrets` constructor gained optional `home` and `log` args (wired in `vscodeAi.ts`). Safety rules as specified (realpath of home and file, must be inside home and a regular file, 64 KB cap, JSON, non-empty string only). Failures log one line per distinct failure per engine (deduped because status polls call it often), never the key or contents. `engineService.ts` fingerprint includes the key file so a change re-probes. `package.json` settings schema documents `apiKeyFile`. Tests: new `describe('AiSecrets key file')` in `test/unit/ai-engineService.test.ts` (order, `~`, absolute, outside home, relative, symlink escape/inside, oversize, directory, bad JSON / non-string / blank / missing path, no leak in log, log dedupe, `hasKey` from file, service sends the file key and reports only `hasKey`).
- [x] Desktop lookup: `packages/desktop/src-tauri/src/commands/ai/secrets.rs` (`read_key_file`, `resolve_key_with_file`, `home_from_env` using HOME then USERPROFILE), `ApiKeyFile` on `EngineConfig` in `model.rs` (malformed value deserializes as absent), `AiState::key_for` uses it and logs once per distinct failure via `eprintln!`. 9 new cargo tests with temp home dirs (order, `~`, outside home, `..` escape, symlink escape/inside, oversize, directory, bad JSON/types, no leak, lenient EngineConfig parse, home env).
- [x] AI tab: "Key file" row (path + JSON path inputs) after "Key variable" in `packages/core/src/ai-settings.ts`; spreads the existing `apiKeyFile` so unknown keys survive; a half-filled pair is not saved (field removed). `engineIssues` (`ai-settings-model.ts`) no longer warns `noKey` when a key file is set; text now mentions the key file; the "Key cleared" note mentions it. Tests in `packages/core/test/ai-settings.test.ts`.
- [x] Live check: new `live oMLX key file` test in `test/live/ai-live.test.ts` (behind `MIKEDOWN_AI_LIVE=1`). Run with `env -u OMLX_API_KEY`: key resolved non-empty from the real `~/.omlx/settings.json`, probe of `http://127.0.0.1:8000/v1` ok. Key not printed.
- [x] Docs: one paragraph in `packages/desktop/README.md`. Root `README.md` has no AI section yet, skipped (M7).

## Files modified

package.json, packages/core/src/{ai-settings.ts, ai-settings-model.ts}, packages/core/src/ai/{types,schema,presets}.ts, packages/core/test/{ai-schema,ai-settings}.test.ts, packages/desktop/README.md, packages/desktop/src-tauri/src/commands/ai.rs, .../ai/model.rs, .../ai/secrets.rs, src/ai/{secrets,vscodeAi,engineService}.ts, test/unit/ai-engineService.test.ts, test/live/ai-live.test.ts.

## Test status

- `npm run build:core`, `npm run compile`: ok. `npm run lint`: 0 errors (1101 pre-existing warnings).
- `npm run test:unit`: 2036 passed, 2 todo (baseline 2021).
- `npm run test:packages`: 79 passed.
- Desktop `npm run typecheck`: clean. Desktop `npm run test:unit`: 559 passed.
- `cargo test`: 185 + 26 + 7 passed (baseline 176 + 26 + 7).
- `MIKEDOWN_AI_LIVE=1 npm run test:ai-live`: 8 passed, 6 skipped (Ollama not running). Key file test also passed alone under `env -u OMLX_API_KEY`.

## Issues or blockers

None.

## Notes for orchestrator

- Deviations: none from the design. Additions: log dedupe per engine; fingerprint and `package.json` schema updated; unknown keys inside `apiKeyFile` are preserved.
- Repo cannot set the field: VS Code `effectiveAiRaw` reads `engines` from `globalValue` only (and the setting is `scope: machine`); Desktop `load_config` reads only the global app-data `settings.json`. Both unchanged.
- The webview only ever learns `hasKey`; no key or file content crosses to it.
- T4 hands-on: test with Desktop launched from the Dock with no `OMLX_API_KEY`, and the oMLX preset added fresh (Key file row prefilled).

## Review Materials

none
