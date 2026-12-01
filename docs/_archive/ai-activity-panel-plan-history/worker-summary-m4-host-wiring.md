# Worker Summary: M4 Host wiring (VS Code and Desktop)

## Status

Completed. Commit `7d184de` on branch `worktree-agent-a353eff37a4cef872`.

Note: the harness refused a write to the main repo's `.orchestrator/` path from this worktree, so this summary lives at `<worktree>/.orchestrator/ai-activity-panel-plan/worker-summary-m4-host-wiring.md` (gitignored). Copy it to the main repo path.

## Work completed

- Worktree setup: the branch started at 98b5e8c without b321fbe or 53c5cd8 (tree clean), so I ran `git reset --hard b321fbe` per the prompt, then `npm ci`.
- VS Code setting: `mikedown.ai.activityPanel` registered in `package.json` (boolean, default false, description says Experimental and in-memory only). `src/settings.ts#effectiveAiRaw` now reads it (normal precedence, like `showToolbarButton`), so `parseAiSettings` yields `activityPanel`. The Settings modal save path needed no change: `saveAiSettingsPatch` (`src/ai/vscodeAi.ts`) filters on `AI_SETTINGS_KEYS` (already has `activityPanel` from M1) and `serializeAiSettings` emits every field; it is not in `USER_ONLY_KEYS`, so it goes to the workspace if set there, else Global.
- VS Code `saveTextFile`: `VsCodeHost.saveTextFile(name, text)` posts `{ type: 'saveTextFile', requestId, name, text }` and settles on `saveTextFileResult { requestId, saved | cancelled | error }` (cancelled resolves, error rejects). Protocol documented at the top of `src/webview/editor-main.ts`. Provider handler `handleSaveTextFile` in `src/markdownEditorProvider.ts`: `showSaveDialog` defaulting to the document's folder (first workspace folder for non-file docs) plus the sanitised suggested name, `workspace.fs.writeFile` UTF-8, always replies.
- Desktop setting: `'ai.activityPanel': false` in `DESKTOP_KEY_DEFAULTS` (`schema.ts`), `activityPanel` in `AiStoreSettings` and the defaults (`desktopSettings.ts`). Not app-wide-only, matching `showToolbarButton`.
- Desktop `saveTextFile`: `TauriHostDeps.app.saveTextFile?` becomes `host.saveTextFile` when supplied (`tauriHost.ts`); `main.ts#saveTextFileViaDialog` uses `dialogs.saveFile` (tauri dialog `save`, default folder = the document's) then `fsApi.writeText` (`write_text`, lf, no BOM), toast on success, error dialog on failure; cancel is a no-op.
- Scope check: `write_text` calls `ensure_allowed`, which allows `$HOME/**`, `$APPDATA/**`, files the dialog plugin picked (it extends the fs scope) and any not-yet-existing file whose nearest existing ancestor is allowed. Same path Save As and HTML export use, so no Rust change. `dialog:allow-save` is already in `capabilities/default.json`; no capability change needed.
- Request logs untouched: `src/ai/engineService.ts#logRequest` and `commands/ai/request_log.rs` were not edited (still metadata only).
- Tests added: `vscodeHost.test.ts` (outbound shape, reply settling, advertised-method list, requestId pattern), `ai-engineService.test.ts` (`effectiveAiRaw` and parse for `activityPanel`).

## Files modified

- `package.json`
- `src/settings.ts`, `src/markdownEditorProvider.ts`, `src/webview/editor-main.ts`, `src/webview/vsCodeHost.ts`
- `packages/desktop/src/settings/schema.ts`, `packages/desktop/src/settings/desktopSettings.ts`, `packages/desktop/src/host/tauriHost.ts`, `packages/desktop/src/main.ts`
- `test/unit/vscodeHost.test.ts`, `test/unit/ai-engineService.test.ts`

Nothing under `packages/core/src/` or `editor.ts` was touched.

## Test status

- `npm run compile`: green.
- `npm run lint`: 0 errors (1281 pre-existing warnings). One `no-control-regex` error I introduced was fixed before commit.
- `npm run test:unit`: 3485 passed. The one failure (`packages/desktop/test/unit/standaloneHtml.test.ts`) needed `packages/core/dist/styles.css`, absent in a fresh worktree; after `npm run build:core` it passes (15/15). The `EADDRNOTAVAIL` log lines are sandbox noise from passing tests.
- `packages/desktop`: `npx tsc --noEmit` clean.
- `cargo check` in `packages/desktop/src-tauri` (CARGO_TARGET_DIR pointed at the main tree's cache): finished, one pre-existing dead_code warning.
- Not run: `test:integration` and Desktop e2e.

## Issues or blockers

None.

## Notes for orchestrator

- The branch did not contain b321fbe/53c5cd8 at start (they live on `ai-activity-panel`); reset to b321fbe as instructed. 53c5cd8 is an ancestor of b321fbe, so both are in the log now.
- The `package.json` setting has no `scope` attribute (default window scope), same as `showToolbarButton`. The plan says "user scope"; if Mike wants it strictly user-level, add `"scope": "application"` and drop the workspace branch in `effectiveAiRaw`. It is not a security boundary.
- Desktop `write_text` calls `allow_document`, which widens the fs scope to the chosen file's folder for the session, same as Save As. Acceptable, flagged for awareness.
- The Settings modal toggle (both hosts) and the panel itself are M3's; this milestone only supplies the host side.

## Start and end time

Started about 12:40, finished 12:52 (2026-11-05).

## Review Materials

Review Materials: none (no screens; the Save buttons only appear once M3's panel lands). Code locators: `src/markdownEditorProvider.ts#handleSaveTextFile`, `src/webview/vsCodeHost.ts#saveTextFile`, `packages/desktop/src/main.ts#saveTextFileViaDialog`.
