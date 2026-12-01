# Worker summary: M3 Settings UI

**Status:** Completed

**Commit:** `0612550` on `ai-engines-m3` (worktree `/Users/michaeljosephwork/git/mikedown-ai-m3`), not pushed.

**Start:** 2026-10-25 15:43 · **End:** 2026-10-25 16:05

## Work completed

- [x] Core tab `ai` (`tabLabel: 'AI'`, after Spelling, or after Markdown when spell check is unavailable), built by `packages/core/src/ai-settings.ts` only when `features.ai && host.ai`. Tier 1 (no `listEngines`) shows only the master switch and feature toggles.
- [x] Master switch with explainer; Allow cloud with the "each cloud engine asks once per workspace" line.
- [x] Engines list: kind glyph tile, name, local/cloud pill (dashed when the pin disagrees with the URL), "blocked by Allow cloud" pill, status dot (never tested / ok with ms / failed with tooltip / pulsing while busy), default star, enabled switch, Edit, Delete with inline confirm. Add engine menu groups the presets into local and cloud. Inviting empty state with oMLX / LM Studio / Ollama quick buttons.
- [x] Inline engine editor: name, kind, base URL (validated), locality (Auto shows the detected value, mismatch warning), write-only API key (Store / Clear, "Stored" placeholder), key variable (with the Dock/Start menu note), enabled, model list mode, Test connection and Discover models with inline result.
- [x] Models table: enabled, editable label (id shown under it), capability chips (toggle flips `capabilitiesSource` to `user`), source tag (guessed / from server / edited), editable context (accepts `32k`), loaded tag, missing rows greyed, remove for manual or missing rows, "Add model" by id, per-model `requestOverrides` JSON (collapsed, validated live).
- [x] Routing: default model picker, fallback mode, one row per task. Pickers list every pair grouped by engine; pairs that cannot serve are disabled with the reason; cloud pairs stay selectable while Allow cloud is off but say so. Unknown routed tasks get their own rows. `transcribe` shows "Handled by the app". Routing hides while there are no engines.
- [x] Features: one row per registry entry with a switch and (tier 2) a task override; planned ones greyed with "Coming later".
- [x] Validation: cloud engine with no key and no variable warns; a task routed to a model that cannot serve it warns with the reason and its fallback (or "fallback is off"); ids are generated unique and never editable; duplicate names allowed.
- [x] Save: `collect()` returns only the `ai.*` keys whose JSON changed (an untouched Save writes no AI keys). Secrets go through `host.ai.setSecret` immediately.
- [x] Sidebar footer chip (`outlineSidebar.ts`): `AI: off`, `AI: local · oMLX · Qwen…`, `AI: cloud · …`, `(fallback)`, `AI: no route`, `AI: on` (tier 1). Click opens the AI tab.
- [x] Every control labelled; probe and key results announced through a polite live region; menu and delete confirm handle arrows/Escape without closing the modal; busy buttons stay focusable (`aria-disabled`).
- [x] `packages/core/src/styles/ai.css`, added to `build-css.mjs` ORDER (so the core `styles.css`, Desktop's Vite virtual stylesheet and the website all pick it up) and to the CSS list in `markdownEditorProvider.ts#getWebviewContent` (the `cssOrder` test keeps them equal).

## Files modified

New: `packages/core/src/ai-settings.ts` (UI), `packages/core/src/ai-settings-model.ts` (pure helpers: route pickers, engine issues, task route notes, patch diff, indicator state), `packages/core/src/styles/ai.css`, `packages/core/test/ai-settings.test.ts` (19 tests).

Changed: `packages/core/src/editor.ts` (AI section, settings/status cache, `openAiSettings`, chip wiring, handle methods), `packages/core/src/outlineSidebar.ts` (chip), `packages/core/src/types.ts` (command and handle methods), `packages/core/scripts/build-css.mjs` (ORDER), `src/markdownEditorProvider.ts` (one CSS line).

## Cross-worker touches

- `src/markdownEditorProvider.ts`: added `'ai.css'` after `'settings-modal.css'` in `cssFiles`. Nothing else.
- No changes under `packages/core/src/ai/`, `test/ai-fixtures/` or `packages/desktop/`.

## Test status

- `npm run build:core`: success.
- `npm run compile`: both bundles compiled.
- `npm run lint`: 0 errors, 1066 warnings (same as baseline; the new files have none).
- `npm run test:unit`: 129 files, 1842 passed, 2 todo (baseline 1823 plus 19 new).
- `npm run test:packages`: 5 files, 75 passed.

## Issues or blockers

None.

## Notes for orchestrator

- **New handle API (types.ts):** `setAiServed(served: AiServedBy | null, opts?: { viaFallback?: boolean })` drives the chip; `setAiEngineStatuses(statuses)` lets M2 push its `aiEngines` broadcast. M5 should call `setAiServed` from each `AiCompletionResult` (plus the route's `viaFallback`). M2's `vsCodeHost` can call `handle.setAiEngineStatuses` on `aiEngines`; without it core still refreshes via `host.ai.listEngines()` after every `settings.ai` change (150 ms debounce).
- **`openAiSettings` is a `MikeDownCommand`.** VS Code's existing `{ type: 'command', command }` route already calls `handle.command`, so M2 needs no webview change. Desktop could add it to its menus if wanted.
- **Test/Discover on an unsaved engine:** when the engine's connection fields differ from what the host has, the tab calls `saveSettings({ 'ai.engines': … }, { silent: true })` first and waits up to 4 s for the host's `settings.ai` echo. Hosts (M2, M4) must broadcast `settings` with `ai` after an `ai.*` save for this to be immediate; otherwise it proceeds after the timeout. The editor shows "Testing saves this engine first" when this applies.
- **Deleted engines** call `host.ai.setSecret(id, null)` when the modal saves (not at the click), so Cancel never loses a key. A key stored for a new engine that is then abandoned without saving stays orphaned until the host's orphan sweep; M2/M4 may want to sweep secrets whose id is in no engine on startup.
- **Ship dark (OPEN-8) vs the Indicator spec:** the chip is hidden while AI is off and no engine exists, so a dark release shows nothing new; `AI: off` appears once engines are configured.
- **Before anything is served** the chip shows the route the `rewrite` task would take (tooltip says nothing has been sent yet); after a `setAiServed` it shows what served.
- **Copy:** the AI tab says "workspace" in the Allow cloud note; the existing `settings-copy` test only bans that word for a host without `ai`. Desktop consent is per folder; if Mike wants host-neutral wording, change the one string in `ai-settings.ts`.
- **Tier detection:** tier 2 = `host.ai.listEngines` exists. Individual controls hide when their method is missing (`testEngine`, `discoverModels`, `setSecret`).
- T2/T3: nothing new to test host side. T4: the hands-on steps in the plan match the UI labels (Add engine → preset, Test connection, Discover models, star for default, "blocked by Allow cloud" pill, "Stored" placeholder).

## Review Materials

- Dev host: `npm run dev` in the merged tree, open `test/workspace/sample.md` with MikeDown, toolbar gear, **AI** tab (needs M2's host `ai` group to show engines; without it the tab is absent).
- Standalone harness used during this work (stub tier-2 host, no server needed): `/private/tmp/claude-503/-Users-michaeljosephwork-git-mikedown/2a066234-ed66-4da9-bd97-e4258b92a952/scratchpad/ai-harness/` — from the worktree run `npx vite --config <that dir>/vite.config.mjs`, open `http://localhost:5199/` (`?empty`, `?tier1`, `?theme=dark` variants).
- Screenshots from the harness: `/private/tmp/claude-503/-Users-michaeljosephwork-git-mikedown/2a066234-ed66-4da9-bd97-e4258b92a952/scratchpad/s1.png` (engine list), `s5.png` (task routing with warnings), `s7.png` (models table after discover), `s9.png` (dark empty state), `s10.png` (tier 1), `s12.png` (delete confirm), `s14.png` (sidebar chip), `s15.png` (narrow), all in that scratchpad folder.

## Follow-up: `7556187` (M2 host details folded in)

- **Cancel cleanup:** new optional `MikeDownSettingsSectionBuild.onDiscarded()` (types.ts) runs when the modal closes unsaved (close button, Escape, backdrop, reopen, destroy). The AI tab calls `setSecret(id, null)` for keys it stored on engines the host's settings still lack.
- **Status pushes:** core subscribes to `host.onAiEngines(listener)` when the host object has it (VsCodeHost, outside the contract). Pushes and `handle.setAiEngineStatuses` update the chip and the open tab's dots and pickers in place. `listEngines` still re-runs on every `settings.ai` change.
- **Discovery:** already handled in `0612550`; the tab merges the returned `AiEngineStatus.models` into its draft, so a later modal save keeps the host's discovery.
- Tests: `npm run test:unit` 1845 passed (22 in `ai-settings.test.ts`), `test:packages` 75, lint 0 errors, `build:core` and `compile` OK.
