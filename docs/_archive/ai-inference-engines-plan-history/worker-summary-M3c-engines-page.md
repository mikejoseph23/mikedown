# Worker summary: M3c AI Engines page and summary tab

**Status:** Completed

- Worktree: `/Users/michaeljosephwork/git/mikedown-ai-page`
- Branch: `ai-engines-page` (started at `9f7c5e0`)
- Commit: `8997559` (one commit, not pushed or merged)
- Start: 2026-10-25 19:19 EDT. End: 2026-10-25 19:58 EDT.

## Work completed

- [x] **`packages/core/src/ai-engines-page.ts`**: `mountAiEnginesPage(container, ctx, opts)` returns `{ dispose(), focus() }`. Standalone: it renders only into `container`, with no modal, editor or `document.body` reference. `opts` extends the session options (`ai`, `settings`, `statuses`, `getHostSettings`, `saveNow`, `waitForSettings`, `onStatuses`, `subscribeStatuses`) with `initial`, `keyOverride?`, `onDone(patch, settings)` and `onCancel()`. `onDone` gets a second argument, the resulting settings. `dispose()` without Done or Back counts as a discard.
- [x] **Shared state logic**: `ai-settings-session.ts` (`createAiSettingsSession`) holds the draft, `collect`, `dirty`, `setKey`, `ensureSaved`, `savesFirst`, add/delete bookkeeping, `discard` (takes back added engines and their keys) and `commit` (drops deleted engines' keys). It also has `fork`/`absorb`: the page started from the tab forks the tab's draft, and the tab absorbs the result on Done. Routing moved to `ai-routing-section.ts`. The status badge and locality pills moved to `ai-settings-dom.ts`. The modal's row builders moved to `settings-rows.ts` (`settingsSectionContext`), so the page can open without the modal.
- [x] **Layout**: a header with Back, "AI Engines" and Done. The left list has engine rows (glyph, name, star when default, local/cloud pill, status dot, enabled switch), then Routing (its subline shows the default route), then Add engine (the M3b card grid in the right pane). The engine detail has a header (glyph, name, pills, status, Default toggle, Delete with inline confirm), issues, then the Express form. Under 720 px (container width, via ResizeObserver) the page is one column: the list comes first, choosing an entry pushes its detail, and Back returns to the list. Up/Down/Home/End move through the list.
- [x] **Routing section**: default model, fallback mode and the task table, behavior unchanged. The code moved; the logic did not.
- [x] **Overlay host**: `editor.ts#showAiEnginesPage` renders `#mikedown-ai-page-overlay > .ai-page-frame[role=dialog][aria-modal][aria-labelledby]` with a Tab focus trap and focus restore. If the opener was re-rendered, focus is found again by `data-fk`. Escape is Back and is handled by the page, with stopPropagation so the modal under it stays open. Done sends the patch through `host.saveSettings(patch)` (normal path, not silent) and updates `currentAiSettings` for the saved keys only. Back or Escape with unsaved changes shows an in-page "Discard changes?" sheet (Keep editing / Discard, the rest of the page `inert`). Closing the modal or destroying the editor tears the page down as a discard. `isModalOpen()` and the AI bubble know about the page.
- [x] **AI tab summary**: master switch, Allow cloud, the compact engine list (name, pill, dot, enabled; the name opens the page on that engine), "Default model … Change…" (opens the page on routing), **Manage engines…** ("Add engine…" when empty) and feature toggles (unchanged). Tier 1 hosts get the switch and features only.
- [x] **Entry points**: `MikeDownCommand` `openAiSettings` takes `{ page?: boolean }` (handle `command` args type and docs in `types.ts`). The protocol comment is in `src/webview/editor-main.ts`; `packages/core/src/editor-main.ts` does not exist. The webview forwards `message.page`. `mikedown.openAiSettings` (also used by the status bar item) sends `page: true`. The chip opens the tab, except for `AI: no route`, which opens the page on Routing (or on the cards when there are no engines).
- [x] **Desktop and website**: Desktop has **no AI menu item** today (only Settings… and Spelling Settings…), so nothing there sends the arg. Adding "AI Engines…" would touch `menu/shortcuts.ts`, `menuSpec.ts`, `main.ts` and the menu fixtures; it is left for the orchestrator or Mike to decide. Playwright `ai.spec.ts` is updated: the tab test now opens the page via Manage engines…, checks that it fills the window, tests the connection there and closes it with Escape; the empty test goes through Add engine… to the cards. The page was checked by hand in the developers hub stub host: wide, routing, cards, narrow at 640 px with a pushed detail, light and dark, and the discard sheet.
- [x] **Styles** in `styles/ai.css` (no new CSS file): page tokens on `.ai-page-frame`, shell, header, nav, detail pane (reuses the `settings-content` container name so the modal's narrow rules apply), narrow layout, discard sheet, summary rows, reduced motion. The obsolete add-panel and edit-button rules are removed.
- [x] **Tests**: `ai-settings.test.ts`: the 5 tests that drove the old in-tab form now drive the page, with the same assertions. 6 tests were added: summary contents, Manage engines… over the modal with Done saving only page keys and the tab keeping its own edit, Change… landing on routing, direct `openAiSettings({page:true})` plus tier-1 fallback, clean Back, and the no-route chip opening the page with focus back on the chip. Nothing was deleted without a replacement. A new `ai-engines-page.test.ts` holds 4 smoke tests: mount and dispose leaving the container clean, Done emitting a patch, routing initial section, narrow push and Back.

## Files modified

- New: `packages/core/src/ai-engines-page.ts`, `ai-settings-session.ts`, `ai-routing-section.ts`, `settings-rows.ts`, `packages/core/test/ai-engines-page.test.ts`
- Changed: `packages/core/src/ai-settings.ts` (now the summary), `ai-settings-dom.ts`, `editor.ts`, `types.ts`, `styles/ai.css`, `packages/core/test/ai-settings.test.ts`, `packages/desktop/test/e2e/ai.spec.ts`, `src/extension.ts`, `src/webview/editor-main.ts`

## Test status (all in the worktree, after the last change)

- `npm run build:core` ok, `npm run compile` ok
- `npm run lint`: 0 errors, 1102 warnings. The +1 is `message.page` in the `any`-typed message switch of `src/webview/editor-main.ts`, the same pattern as `message.tab`.
- `npm run test:unit`: 2067 passed, 2 todo (was 2057)
- `npm run test:edge`: 22. `npm run test:packages`: 79. `npm run test:wrappers`: 49 / 24 / 12 / 26.
- `npm run build:site` ok
- Desktop: `npm run typecheck` ok, `npm run test:unit` 559, `npm run test:e2e` 55 passed. `versions.spec.ts` failed once in an earlier full run and passed on rerun and in the final full run; it looks flaky and unrelated.

## Issues or blockers

- Desktop has no AI menu entry (see above).
- `mountAiEnginesPage` is not exported from `@mikedown/core`'s index. It is internal until a VS Code tab or Desktop window host needs it.
- The overlay renders in the shared portal on `<body>`, like the Settings modal, rather than inside `.mikedown-root`. That is what makes it full-window and stack above the modal for embedded (npm) editors. In VS Code and Desktop the two are the same window.

## Notes for orchestrator (T3b)

- Selectors: overlay `#mikedown-ai-page-overlay`, dialog `.ai-page-frame`, page root `.ai-page` (`.is-narrow`, `data-view="list|detail|both"`), title `.ai-page-title`. Buttons `[data-fk="page:back"]`, `[data-fk="page:done"]`. Nav entries `[data-fk="nav:eng:<id>"]` (aria-current), `[data-fk="nav:eng:<id>:enabled"]`, `[data-fk="nav:routing"]`, `[data-fk="nav:add"]`. Detail `.ai-page-detail[data-kind=engine|routing|add]`, `.ai-detail-title`. Discard sheet `.ai-page-confirm` with `[data-fk="page:keep"]` and `[data-fk="page:discard"]`. Summary tab: `.ai-engines--compact [role=listitem]`, `[data-fk="manage-engines"]`, `[data-fk="route:change"]`, `.ai-route-line`, `[data-fk="eng:<id>:open"]`. The Express form keeps the M3b `eng:<id>:*` keys; the star is `eng:<id>:star` and delete is `eng:<id>:delete` in the detail header.
- Narrow in jsdom: stub `ResizeObserver` and call its callback with `contentRect.width < 720` (see `ai-engines-page.test.ts`). A zero width counts as wide.
- The focus trap filters out elements with no client rects, so in jsdom Tab wrapping is a no-op (everything is filtered out). Test it in Playwright, or stub `getClientRects`.
- Screenshot states in the stub host (`npm run build:core && npm run dev:site`, `http://localhost:5180/mikedown/developers/`, gear, AI tab):
  - Summary tab: the AI tab itself. The stub has one engine; a second one needs to be added through the page (cards, then Done).
  - Cloud Express: Manage engines…, Add engine, a cloud card, then paste a key. The stub host's discovery decides whether models arrive.
  - Narrow: the page at 640 px wide, then pick an engine to push the detail. Chrome's window resize did not take on this machine; I narrowed the overlay with `#mikedown-ai-page-overlay { width: 640px; right: auto }` for my own check. A real 640 px viewport is better for the screenshot.

## Review Materials

- Stub host: `npm run build:core && npm run dev:site` in `/Users/michaeljosephwork/git/mikedown-ai-page`, then `http://localhost:5180/mikedown/developers/`, gear, AI tab, Manage engines…
- Code: `/Users/michaeljosephwork/git/mikedown-ai-page/packages/core/src/ai-engines-page.ts`, `ai-settings-session.ts`, `ai-settings.ts`
