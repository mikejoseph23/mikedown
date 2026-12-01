# Worker summary: M6 npm consumers

**Status:** Completed

**Commit:** `1ccdb23` on `ai-engines-m6` (worktree `/Users/michaeljosephwork/git/mikedown-ai-m6`), not pushed. Based on `74f9a08`.

**Start:** 2026-10-25 16:06 · **End:** 2026-10-25 16:20

No changes to `packages/core/src/ai/`, `test/ai-fixtures/`, `editor.ts` or `binding.ts` (binding already spreads `host`, so `host.ai` passes through; a test now proves it).

## Work completed

- [x] **Pass-through.** One real bug: React's `stableHost` dropped every non-function host entry, so `host.ai` never reached the core. It now passes `ai` through as is (methods inside it are not wrapped). Vue and `bindMikeDownValue` already passed it. Web component: new `ai` property (getter/setter, in `UPGRADE_PROPS`, no attribute, wins over `host.ai`, rebuilds the editor). Angular: new `[ai]` input, carried by `AngularMikeDownHost.ai`, read once at creation. Tests in each wrapper plus core `binding.test.ts` check the AI tab opens with `ai` and not without.
- [x] **Docs.** `packages/core/README.md` "Bring your own AI" (tier 1 proxied `complete`, tier 2 Ollama registry using `@mikedown/core/ai` helpers, consent note, no provider SDK statement, wrapper bindings; host table and Privacy lines updated). Both examples type-check against the built `dist`. Same section on the developers hub (`website/developers/index.html`, `#byo-ai`, linked from the header). One line each in the React, Vue, Angular and web component READMEs.
- [x] **Website demo.** `website/developers/common/stub-ai.ts`: tier-2 stub host (`complete` streams canned text word by word and honours abort; `listEngines`/`testEngine`/`discoverModels` return one healthy local engine named "Demo stub (canned text, no server)") plus `stubAiSettings`. Wired into the hub, web component, React, Vue and Angular demos. Every stage shows "The AI here is a stub" with a link to the section. Needs only `host.ai` and `settings.ai`; nothing for M5's popover.
- [x] **Package shape.** `test/packages/package-shape.test.ts`: `./ai` export maps to existing files, `ai/index.d.ts` declares the host contract and its relative imports resolve, main `index.d.ts` exposes the AI host types, `ai/index.js` has no network calls, and no public package depends on a provider SDK or HTTP client.
- [x] `test:packages` and `test:wrappers` green.

Extra: `website/test/stub-ai.test.ts` (stub routing, streaming, abort; built pages carry the stub label and the hub section).

## Files modified

`packages/{react,vue,web-component,angular}/{src,test,README}`, `packages/angular/test-app/src/mikedown-editor.component.spec.ts`, `packages/core/README.md`, `packages/core/test/binding.test.ts`, `test/packages/package-shape.test.ts`, `website/developers/{index.html,hub.js}`, `website/developers/common/{stub-ai.ts,samples.js,developers.css}`, `website/developers/{react/Demo.tsx,vue/Demo.vue,web-component/form.js}`, `website/developers-angular/src/app/demo.ts`, `website/test/stub-ai.test.ts`.

## Cross-worker touches

None.

## Test status

- `npm run build:core`, `npm run compile`: ok. `npm run lint`: 0 errors (1101 warnings, none in my files; I touched nothing under `src/`).
- `npm run test:unit`: 134 files, 1912 passed, 2 todo (baseline 1911, +1).
- `npm run test:packages`: 79 passed (baseline 75, +4).
- `npm run test:wrappers`: web component 49, React 24, Vue 12, Angular 26 (karma). Each gained its `ai` test.
- `npm run build:site`: ok, including the Angular demo. `npm run test:site:built`: 32 passed (27 before plus 5 new).
- Angular tests needed `npm ci` in `packages/angular` and `packages/angular/test-app` in this worktree (node_modules only; nothing committed).

## Issues or blockers

None.

## Notes for orchestrator

- The stage note says "select text and choose Rewrite to watch the text stream in". That is true only once M5 merges; until then the AI tab works and Rewrite does not exist.
- Consent wording: the docs say a host without `requestCloudConsent` is treated as having consented (the Allow cloud switch still applies). Core does not call `requestCloudConsent` yet (M5's job); check M5 matches that sentence.
- Wrapper CHANGELOGs were not touched (versioned entries belong to M7).
- The stub engine uses `http://localhost/stub/v1`, so it counts as local and needs no consent.

## Review Materials

- `cd /Users/michaeljosephwork/git/mikedown-ai-m6 && npm run dev:site`, open `http://localhost:5180/mikedown/developers/`: stage note under the editor, Settings gear, AI tab shows the stub engine; scroll to "Bring your own AI" (anchor `#byo-ai`). Same note on `/react/`, `/vue/`, `/web-component/`; Angular needs `npm run build:site` then preview.
- `/Users/michaeljosephwork/git/mikedown-ai-m6/packages/core/README.md` ("Bring your own AI").
