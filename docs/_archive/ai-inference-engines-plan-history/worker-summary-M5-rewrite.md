# Worker summary: M5 Proof feature: selection rewrite

**Status:** Completed

**Commit:** `ea80385` on `ai-engines-m5` (worktree `/Users/michaeljosephwork/git/mikedown-ai-m5`), base `74f9a08`, not pushed.

**Start:** 2026-10-25 16:08 · **End:** 2026-10-25 16:36

No change to the shared contracts (`packages/core/src/ai/*.ts`, `test/ai-fixtures/`). The new prompt builder lives in `packages/core/src/ai/prompts/` (owned by M5) and is not re-exported from `@mikedown/core/ai` yet.

## Work completed

- [x] **Feature registry entry `rewrite`:** M1's entry already matches (default enabled, task `rewrite`, requires chat + stream). No duplicate added.
- [x] **Entry points:** selection bubble ("Rewrite" pill with Shorter, Longer, Fix flow, Custom prompt…), the same submenu at the top of the text context menu (and the spelling menu, which appends it), `mikedown.ai.rewrite` command, hotkey, `aiRewrite` core command. Hidden while there is no `host.ai`, AI or the feature is off, or the editor is read-only; disabled with the router's reason as tooltip when AI is on but nothing can serve. The hotkey/command on a disabled route opens the popover with the reason and "Open AI settings".
  - **Hotkey collision:** `Mod-Shift-K` is VS Code's Toggle Inline Code, so the chord is **`Mod-Alt-K`** (Cmd+Option+K / Ctrl+Alt+K). It is in `package.json` keybindings (when AI is enabled) and `hotkeys.ts`, so it shows in the Hotkeys tab and remaps through "Customize in VS Code". Core binds it itself only when `hostOwnsShortcuts` is false (same pattern as `Mod-/`); VS Code and Desktop bind it on the host side. The existing Cmd+K link handler now ignores Alt (Ctrl+Alt+K on Windows would otherwise open the link dialog).
- [x] **Prompt builder** `packages/core/src/ai/prompts/rewrite.ts`: system prompt keeps structure, links, code, inline formatting, wikilinks, tags, math; context is the selection plus the rest of its top-level block and one block on each side (1600 chars per side cap); custom prompt is quoted in `<instruction>` under the same rules; closing tags inside user text are neutralised. Output cleanup strips `<think>` blocks (also while streaming), a wrapping fence or quotes, and restores the selection's own outer whitespace.
- [x] **`packages/core/src/ai-rewrite.ts`:** popover anchored below (or above) the selection, side picked once so streaming never flips it; streaming preview with a slow-fading caret (static under reduced motion); old and new side by side only for multi-line selections; header badge `local · oMLX (Mac Studio) · Qwen 3.8 Flash Next` plus `(fallback)`, showing the route before the result and what served after; Accept (Enter), Retry (aborts the running request), Copy; Esc, the close button or click-away abort. Target marked by a PM inline decoration / CM mark field while open. Accept is one `tr.replaceRange` of the slice parsed from the markdown result (paste semantics, so inline results stay inline and block results replace whole blocks without leaving an empty paragraph), with `closeHistory` so one undo restores the original.
- [x] **Source mode:** same commands and popover next to the CodeMirror selection; Accept is one CM transaction with `isolateHistory('full')`. An empty selection takes the line (source) or text block (rich).
- [x] **Errors:** `AiErrorCode` copy from `errors.ts`, host detail underneath, "Open AI settings" on every error (primary when the copy's action is settings), Retry where it makes sense, `contextOverflow` adds the selection length. Router-unusable routes map to `cloudBlocked`, `consentDenied`, `unreachable` (probe failed), `modelNotFound` or the router reason.
- [x] **Indicator:** every completion calls the internal `setAiServed` path (sidebar chip); the VS Code status bar is already driven by `aiDone` host side.
- [x] **Telemetry:** none. No logging in the webview; the M2 output channel line is the only log.

Orchestrator notes applied:

- **Router and consent** (`packages/core/src/ai-request.ts#runAiCompletion`): `resolveRoute` on every request; `needsConsent` calls `host.ai.requestCloudConsent` (absent means granted) and resolves again. Grants go into a per-editor session map. A refusal applies to that request only, so the fallback runs now and the next explicit attempt asks again (matches M2 not storing "Not now" and T4's "second attempt with Allow"). With nothing to fall back to it rejects `consentDenied`.
- **Retry once on `unreachable` before the first token:** the failed engine is overlaid as `ok: false` for the re-resolve, so the fallback runs on the first attempt (badge shows "(fallback)"). Not after a token, never twice.
- **Engine status push:** `src/webview/editor-main.ts` wires `host.onAiEngines` to `handle.setAiEngineStatuses`.
- Tier-1 hosts (no `listEngines`) get no `route` and are always enabled.

## Files modified

New: `packages/core/src/ai-rewrite.ts`, `packages/core/src/ai-request.ts`, `packages/core/src/ai/prompts/rewrite.ts`, `packages/core/src/styles/ai-rewrite.css`, `packages/core/test/ai-rewrite.test.ts` (32 tests).

Changed: `packages/core/src/editor.ts` (wiring, keymaps, CM extension, `aiRewrite` command, Cmd+K Alt guard), `packages/core/src/contextmenu.ts` (`aiRewrite` action, item `title`), `packages/core/src/types.ts` (`aiRewrite` command), `packages/core/src/hotkeys.ts`, `packages/core/scripts/build-css.mjs` (ORDER), `packages/core/README.md` (one sentence in Shortcuts), `package.json` (command, keybinding, palette entry), `src/extension.ts`, `src/markdownEditorProvider.ts` (`cssFiles`), `src/webview/editor-main.ts`.

## Cross-worker touches

- `packages/desktop/src/menu/shortcuts.ts` (M4/T3 area): `'aiRewrite'` added to `EDITOR_COMMANDS` and one `keyOnly` row `CmdOrCtrl+Alt+K` (no menu item), because Desktop passes `hostOwnsShortcuts: true` and core therefore does not bind the chord there. Desktop typecheck and its 559 unit tests pass.
- `packages/core/README.md` (M6 edits other sections): one sentence appended to the existing Shortcuts paragraph.

## Test status

- `npm run build:core`: success. `npm run compile`: both bundles compiled.
- `tsc --noEmit` on `tsconfig.json` and `tsconfig.webview.json`: clean.
- `npm run lint`: 0 errors, 1101 warnings (identical per-file counts to `74f9a08`; new files have none).
- `npm run test:unit`: 135 files, 1943 passed, 2 todo (baseline 1911 plus 32 new).
- `npm run test:packages`: 75 passed.
- `packages/desktop`: `npm run typecheck` clean, `npm run test:unit` 559 passed.
- Real-browser check (Playwright, Chromium, stub streaming host): accept then Cmd+Z restores the paragraph; no page errors.

## Issues or blockers

None. Not run: VS Code integration tests, a live engine, Desktop `tauri dev`.

## Notes for orchestrator

- **Hotkey is `Mod-Alt-K`, not `Mod-Shift-K`** (collision with Inline Code). T4's step list does not use the hotkey, but the plan text should say the new chord.
- The VS Code keybinding and palette entry are gated on `config.mikedown.ai.enabled`.
- The selection bubble appears for any non-empty text selection while rewrite is offered (not inside code blocks or table cell selections). Since AI ships dark, nothing shows until the user turns AI on.
- `AI_REWRITE_VARIANTS`, `buildRewriteMessages` etc. are not exported from `@mikedown/core/ai`; if M6 or a later feature wants them public, add `export * from './prompts/rewrite'` to `ai/index.ts`.
- Context is the nearest blocks, not frontmatter or title (constraint 8 mentions both; kept minimal for the proof feature).
- The popover's Esc/Enter use a capture-phase document listener only while open.

## Review Materials

- Screenshots (stub host, Chromium): `/private/tmp/claude-503/-Users-michaeljosephwork-git-mikedown/2a066234-ed66-4da9-bd97-e4258b92a952/scratchpad/rewrite-shots/` — `r1-bubble.png`, `r2-bubble-menu.png`, `r3-streaming.png`, `r4-done.png`, `r6-choose.png` (hotkey choices), `r7-split-done.png` (multi-line side by side), `r8-dark-streaming.png`, `r9-error.png` (contextOverflow), `r10-disabled-bubble.png`, `r11-unavailable.png`, `r12-fallback.png`.
- Harness: from `/Users/michaeljosephwork/git/mikedown-ai-m5` run `npx vite --config /private/tmp/claude-503/-Users-michaeljosephwork-git-mikedown/2a066234-ed66-4da9-bd97-e4258b92a952/scratchpad/rewrite-harness/vite.config.mjs`, open `http://localhost:5198/` (variants `?theme=dark`, `?ms=200` slower stream, `?fail=contextOverflow`, `?down` fallback, `?down&nofallback` disabled). Select text, use the bubble or `handle.command('aiRewrite')` in the console.
- VS Code: `npm run dev` in the merged tree, turn AI on in the AI tab with an engine, select text in `test/workspace/sample.md`, bubble → Rewrite → Shorter; or Cmd+Option+K; or right-click → Rewrite.
