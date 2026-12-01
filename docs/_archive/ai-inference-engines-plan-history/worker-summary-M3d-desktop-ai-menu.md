# M3d Desktop "AI Engines…" menu item

- Status: complete
- Worktree: /Users/michaeljosephwork/git/mikedown-ai-menu, branch ai-engines-menu
- Commit: 58a7192
- Start/end: 2026-10-25 19:46 to ~19:52 EDT

## Work completed

- New app command `openAiSettings` ("AI Engines…", `when: always`, no accelerator) in `shortcuts.ts`; placed right after Settings… in the macOS app menu and the Windows File menu (`menuSpec.ts`).
- `main.ts` action sends the active editor `openAiSettings` with `{ page: true }`; with no open document it toasts, like Settings….
- Tier gating: not needed. Desktop's AI host always provides `listEngines` (tier 2 per `aiHostTier`), so the item is never hidden. No Rust change (menu is built from the page's spec; the fixtures are read by cargo test).
- No shortcut added (avoids clashing with Cmd+Alt+K and the rest).
- Fixtures regenerated, unit test updated (platform order, row, welcome-window enablement), README line added.

## Files modified

packages/desktop: src/main.ts, src/menu/menuSpec.ts, src/menu/shortcuts.ts, test/unit/menu.test.ts, test/fixtures/menu/menu-mac.json, menu-windows.json, README.md

## Test status

- build:core ok; lint 0 errors (1102 warnings, pre-existing)
- desktop typecheck ok; test:unit 559 passed (42 files); test:e2e 55 passed; cargo test 0 failures
- No e2e menu spec exists (native menus are mocked), so none added.

## Issues

None. Not verified in the running app (tauri dev not launched per instructions).

## Review Materials

none
