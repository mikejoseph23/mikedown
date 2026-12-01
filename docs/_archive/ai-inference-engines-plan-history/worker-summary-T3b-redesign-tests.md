# Worker summary: T3b Settings redesign tests and screenshots

**Status:** Completed

**Start / end:** 2026-10-25 19:46 / about 20:10 (local)
**Worktree:** `/Users/michaeljosephwork/git/mikedown-ai-t3b`
**Branch:** `ai-engines-t3b` (started at `6f2b7e2`)
**Commits:** `e236b7f` (tests), `85305c8` (demo stub host). Not pushed.

## Work completed

- [x] `packages/core/test/ai-express-form.test.ts` (new, 62 tests), driven through the DOM by mounting the page: field set per family (cloud key and no URL; local URL, key only for `needsKey`/Custom, else under Advanced); Advanced collapsed with `aria-expanded="false"`, reveals the full models table, remembered per engine; cloud auto-fetch once per settled key (fake timers, 599 ms vs 600 ms), `setSecret` before `discoverModels` (call order), Enter settles at once, emptied key fetches nothing; a second paste drops the first discovery's result; local fetch on URL `change`, not again for the same address, and on first open of a never-probed (or `ok: null`) engine, never for cloud or `discovery: manual`; no discovery on Done; failure copy for unreachable (oMLX, LM Studio, Custom as "the server", hand-made by its own name), auth (host named, `aria-invalid`, focus back in key), empty, host error, Retry paths, typed id still accepted; typed id becomes a manual model; OPEN-12 cloud (disabled except auto-pick, earlier picks kept) vs local (all enabled, first chat model becomes default route); Popular group from pattern rules and auto-picked Default model (and another engine's default route left alone); picking a chat model sets `routing.default` when none exists; Default model select limited to enabled models and writing `routing.default` only for the default engine; Thinking per kind (Anthropic no Off, local Off via `chat_template_kwargs`, cloud Off as `none`, LM Studio On/Off, unknown kind hidden), round trip through `thinkingLevelFrom`, unrelated keys kept; combobox roles, Up/Down wrap, Enter, filter, Escape layering, loaded-first and missing-last; quick-start cards grouped and labelled; `onDiscarded` drops an unsaved engine's key, the early-saved engine is taken back, `dispose()` counts as a discard, Done keeps both.
- [x] `packages/core/test/ai-engines-page.test.ts` (4 to 31 tests): page mounts into a detached or arbitrary container with no document side effects, two pages independent, `dispose` clears timers and listeners; Escape = Back with `stopPropagation`; clean vs dirty Back, Keep editing, Discard; Done emits only changed keys (empty patch, engines, routing); routing round trip; narrow class, push/Back, Escape steps out of a pushed detail, widening restores both panes, narrow open on an engine; status dots; in the editor: dialog semantics, Tab trap both ways (stubbed `getClientRects`), focus restore on Back and Done, Escape leaves the modal open, closing the modal or destroying the editor closes the page unsaved; summary tab (route line, dots, switches, no forms), Manage engines…, engine name, Change… lands on routing, empty-state Add engine…; `openAiSettings` with/without `{ page: true }`, chip opens tab vs page (also with no engines); tier 1 sees no list, route line or button and `{ page: true }` falls back to the tab.
- [x] `packages/core/test/ai-settings.test.ts` (30 to 38): no M3 assertion needed changing (all still hold; none lost since the M3 commit, the two removed test names were renamed to the page versions). Added tests for the M3 controls now under Advanced: capability chips, context size, request overrides editor, Thinking column, add by hand and remove, missing rows, display name, Default model after a model is turned off. `ai.spec.ts`: Tab/Shift+Tab stay inside the page (small loop), and a new test that a pasted cloud key is stored (`ai_set_secret`) before `ai_discover_models` and the picker shows models with Advanced collapsed.
- [x] Lint, unit, packages, Desktop e2e green (below).
- [x] Three screenshots.

## Files modified

- `packages/core/test/ai-express-form.test.ts` (new)
- `packages/core/test/ai-engines-page.test.ts`, `packages/core/test/ai-settings.test.ts`
- `packages/desktop/test/e2e/ai.spec.ts`
- `website/developers/common/stub-ai.ts`, `website/test/stub-ai.test.ts` (demo stub host, see screenshots)

## Test status

- `npm run lint`: 0 errors (1102 warnings, pre-existing; eslint covers `src/**` only).
- `npm run test:unit`: 2164 passed, 2 todo (baseline 2067). Needs `npm run build:core` first (one test reads `packages/core/dist/styles.css`; it failed once before the build, passed after).
- `npm run test:packages`: 79 passed.
- Desktop `npm run test:unit`: 559 passed. Desktop `npm run test:e2e`: 56 passed (baseline 55, +1 new).
- `website` vitest: `stub-ai.test.ts` passes (5, 1 skipped without a build); `links.test.ts` fails only because `website/dist` is not built (same on the untouched tree).
- Sanity check: setting the key settle delay to 100 ms made two of the new tests fail; reverted.

## Screenshots: how the data got there

All light theme, Playwright (scratch script outside the repo, not committed) against `npm run dev:site` (killed by PID afterwards) at `http://localhost:5180/mikedown/developers/`, web component demo, real clicks and typing only, no DOM injection.

- `ai-summary-tab.png`: gear, AI tab. Two engines from the stub settings (local "Demo stub" with a status dot from the stub's `listEngines`, and the cloud "Anthropic", never probed, so a hollow dot) and the default route is the stub's seeded one. Modal cropped; Features are cut off at the bottom by the modal's own scroll.
- `ai-engines-page-cloud-express.png`: Manage engines…, selected Anthropic, clicked the key field, typed a fake key. After the 600 ms settle the page stored it and fetched; the list (12 ids) comes from the stub's new `discoverModels` for cloud engines, then the real auto-pick ran (sonnet picked and set as Default model, Popular group). Advanced collapsed, focus blurred. The first engine in the list shows the star because the stub's default route points at it.
- `ai-engines-page-narrow.png`: new page at a real 640 px viewport, same steps; the page reports `is-narrow`, `data-view=detail` (list first, detail pushed by selecting Anthropic).

## Demo stub change (committed, `85305c8`)

`website/developers/common/stub-ai.ts` now seeds a second engine (`demo-cloud`, kind anthropic, no models) and `discoverModels` returns a provider-shaped list for cloud engines (a dozen ids for Anthropic, a dozen for OpenAI-shaped ids for cards added on the page; any other engine still gets the one canned model). `setSecret` only remembers that a key was set. All demos (hub, React, Vue, Angular, web component) now show two engines in the AI tab. The Anthropic row reads "blocked by Allow cloud" until Allow cloud is on, which is the real behavior. `stub-ai.test.ts` updated for the second engine and the new discovery.

## Bugs found

None in product code. Two observations, no change made:

- A page disposed while a first-open discovery is still starting still issues that one `discoverModels` call afterwards (the result is dropped). Harmless.
- For a hand-made engine (no preset), the unreachable copy reads "Is <engine name> running?" rather than "the server"; only the Custom preset says "the server".

## Review Materials

- `/Users/michaeljosephwork/git/mikedown/.orchestrator/ai-inference-engines-plan/screenshots/ai-summary-tab.png`
- `/Users/michaeljosephwork/git/mikedown/.orchestrator/ai-inference-engines-plan/screenshots/ai-engines-page-cloud-express.png`
- `/Users/michaeljosephwork/git/mikedown/.orchestrator/ai-inference-engines-plan/screenshots/ai-engines-page-narrow.png`
