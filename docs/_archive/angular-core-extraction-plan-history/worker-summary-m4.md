# Worker Summary: M4 Core package build, demo and publish

## Status

Complete except the registry publish. `npm whoami` returns ENEEDAUTH, so no credentials were tried. The package was packed instead. The share `/Volumes/Storage/LymeStack/packages/npm/` returned "Permission denied" from this session, so the tarball was not copied there.

## Work completed

- **Build tool.** `tsup` added to `packages/core` (`tsup.config.ts`): ESM, `dts`, sourcemap, target es2020. All peers and dependencies stay external. `npm run build -w packages/core` runs tsup, then `scripts/build-css.mjs`, then the new `scripts/build-dictionaries.mjs`. The CSS step from M3 is folded in.
- **tiptap-markdown** is external, per the decisions file (not bundled). README documents the bundler fallback.
- **Lazy loading.** `mermaid.ts` and `math.ts` now use dynamic `import()` with local minimal types. Math shows raw `$...$` until KaTeX loads, then re-renders every live view. The VS Code webpack config already had `dynamicImportMode: 'eager'`, so the extension still ships one bundle.
- **package.json.** `private` removed, version `0.1.0-rc.1`, `files: [dist, README.md, LICENSE.md]`, `publishConfig.access: public`, `prepack` runs the build, repository field added. The `./shared/*` export was dropped (the host reaches shared modules through the tsconfig/webpack alias, not the package).
- **Dictionaries.** Copied to `dist/dictionaries/{en,en-GB}/index.aff|dic|LICENSE`. The task text said `en_US.aff|dic`, but the repo layout and `spellcheck.ts` use `en/` and `en-GB/` with `index.*`, so that layout is kept. The option is `spellcheckDictionaryUrl` on the editor options, not a setting, and the README says so.
- **Demo.** `demo/main.ts` renamed to `demo/demo.ts`. Two editors side by side, theme toggle (both editors), Log markdown button, `uploadImage` stub returning an object URL. It imports from `../dist/index.js`. Verified headlessly with playwright-cli: 2 roots, KaTeX and Mermaid rendered, theme toggle sets dark on both, no errors besides a favicon 404.
- **README.** Install, minimal example, host table, features table, theming, dictionaries, peer list, bundler notes, CSP note, demo and build.
- **Root scripts.** `build:core`, `demo:core`. Webpack webview config gains an `@mikedown/core` alias to `packages/core/src` so the extension never uses `dist` or a published version.
- **Types.** `dist/index.d.ts` contains no `mermaid`, `katex` or `nspell` imports (the only grep hit is the `mermaid: boolean` feature flag).
- **Singletons.** Not fixed. The portal mirrors the last-focused editor and the Mermaid theme init is global. Documented in the README. The demo toggles both editors together, so it is unaffected.

## Files modified

- `package.json`, `package-lock.json`, `webpack.config.js`
- `packages/core/package.json`, `tsup.config.ts`, `LICENSE.md`, `README.md`
- `packages/core/scripts/build-dictionaries.mjs`
- `packages/core/src/mermaid.ts`, `packages/core/src/math.ts`
- `packages/core/demo/index.html`, `packages/core/demo/demo.ts` (renamed from `main.ts`)

## Test status

| Check | Before | After |
| --- | --- | --- |
| compile | green | green |
| unit | 909 / 2 todo | 909 / 2 todo |
| edge | 22 | 22 |
| integration | 47 | 47 |
| lint | 0 errors | 0 errors (1058 warnings, unchanged class) |

`vsce package` output is 4,504,218 bytes (about 4.5 MB, same as before). `packages/`, demo and `dist` stay out of the VSIX, only the core CSS files ship. `npm run vsix` itself was not run because it bumps the version.

## exports map

```json
".": { "types": "./dist/index.d.ts", "import": "./dist/index.js" },
"./styles.css": "./dist/styles.css",
"./tokens.css": "./dist/tokens.css",
"./package.json": "./package.json"
```

Top-level `main`, `module` and `types` also set. `sideEffects: ["*.css"]`.

## dist listing

`index.js` (496 kB), `index.js.map`, `index.d.ts` (17 kB), `styles.css` (150 kB), `tokens.css` (7.7 kB), `dictionaries/en`, `dictionaries/en-GB`.

## Publish / pack outcome

- `npm pack -w packages/core`: 14 files, 805 kB, sha1 2c9eb244e76e9b12461dda2624635b9dd7144255.
- Tarball: `/Users/michaeljosephwork/git/mikedown/.orchestrator/angular-core-extraction-plan/artifacts/mikedown-core-0.1.0-rc.1.tgz` (gitignored).
- Publish is pending Mike's `npm login` and creating the free `mikedown` npm org. Then:

```bash
cd ~/git/mikedown && npm publish -w packages/core --tag rc --access public
```

- Share copy, if wanted: `cp .orchestrator/angular-core-extraction-plan/artifacts/mikedown-core-0.1.0-rc.1.tgz /Volumes/Storage/LymeStack/packages/npm/` from a session that can write there.

## Issues

- Share path permission denied; npm not logged in.
- The demo logs a "serialization round-trip mismatch" warning for the sample (footnote). The same warning appears in the VS Code webview, so it predates M4.
- `npm install -D tsup` added about 1200 lockfile lines.

## Notes for orchestrator (T2)

- Check that the packed tarball installs in a clean project and the ESM imports resolve (tiptap-markdown ES build through its exports map).
- Run the TS 4.7 type-check fixture against `dist/index.d.ts`.
- Confirm the bare `@import 'katex/dist/katex.min.css'` under Angular 14 CLI; README gives the `angular.json` fallback.
- Mermaid and KaTeX are now lazy: confirm Mermaid chunks load under the consumer's bundler.
- M5 cannot `npm install @mikedown/core@rc` until the publish happens; use the tarball with a `file:` dependency meanwhile.

## Start and end time

Start 17:46, end 17:52 (2026-10-22, machine clock).

## Review materials

- /Users/michaeljosephwork/git/mikedown/packages/core/README.md
- /Users/michaeljosephwork/git/mikedown/packages/core/package.json
- /Users/michaeljosephwork/git/mikedown/packages/core/demo/index.html (script: demo.ts)

```bash
cd ~/git/mikedown && npm run demo:core
```
