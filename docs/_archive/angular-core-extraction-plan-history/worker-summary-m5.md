# Worker summary: M5 Angular wrapper in LymeStarter

**Status:** Complete. Three commits on LymeStarter `develop` (its working branch per the global rules), not pushed. `ng build` green. The template has no `ng lint` target, so angular-eslint's recommended and accessibility rules were run ad hoc on the new files: clean.

**Start / end:** 2026-10-22 18:15 / 2026-10-22 18:27 EDT.

## Commits (`~/git/lymestarter`, branch `develop`)

| SHA | Step |
| --- | --- |
| `3574592` | Vendor `@mikedown/core` tarball and peers; load core CSS from `styles.scss`; `--mikedown-*` to `--ls-*` token mapping |
| `1ad8b86` | `lyme-markdown-editor` component, `AngularMikeDownHost`, barrel, README |
| `ec75b35` | `/dev/markdown-editor` demo page, route and Dev landing card |

## Work completed per checkbox

- **resolveImageSrc.** Two inputs: `imageBaseUrl` (relative paths join onto it; root-relative paths resolve against its origin) and `imageSrcResolver` (wins). The host defines `resolveImageSrc` only when one is set, so with neither the core shows its placeholder. Verified: `./floor-plan.png` renders as `img.broken-image`.
- **Install and styles.** Tarball vendored at `ng-app/vendor/mikedown-core-0.1.0-rc.1.tgz` as a `file:` dependency; M7 swaps it for the registry version. Peers installed from the core's ranges (npm resolved TipTap 3.32, CodeMirror 6.4x, mermaid 11.17, katex 0.16). `styles.scss` (core block, after the skin library) uses `lymestack-shared/mikedown/_mikedown-theme.scss`, which pulls in `@mikedown/core/styles.css` and maps the tokens. `tokens.css` is not imported separately because `styles.css` already contains it. The bare KaTeX `@import` resolves under the Angular 19 application builder; no `angular.json` fallback needed.
- **Component.** Standalone, `selector: 'lyme-markdown-editor'`, CVA through `NG_VALUE_ACCESSOR`, OnPush. Inputs `theme`, `features`, `readOnly`, `placeholder`, `minHeight`, `imageUpload`, plus the two image inputs. Output `ready` (emits the handle). Created in `ngAfterViewInit` inside `runOutsideAngular`; `onChange` re-enters the zone; 150 ms debounce, flushed on focus-out and destroy. `writeValue` calls `setMarkdown(value ?? '', { pristine: true })`, cancels any pending debounced change, and skips identical text. `setDisabledState` calls `setReadOnly` and makes the frame `inert`. `ngOnDestroy` calls `destroy()`.
- **AngularMikeDownHost.** `onChange` to the CVA. `openLink` sends qualified URLs to `window.open` (or `location.assign` for `navigateCurrentTab`), ignores `javascript:`, and sends relative paths to `Router.navigateByUrl`. `uploadImage` wraps the input callback in the zone and is absent when the input is absent. Settings: the core has no `loadSettings` hook, so the component reads `localStorage['mikedown.settings']` into `options.settings`, and `saveSettings` merges into the same key.
- **Chrome.** The frame uses `--ls-input-border` and `--ls-radius`, hover `--ls-border-strong`, and the same focus treatment as `.form-control:focus` (primary border, 0.2rem ring). Invalid uses `--ls-danger`. Disabled is dimmed and inert, read-only greys the toolbar, and the frame resizes vertically from `minHeight`. The wrapper defaults the content to the app font (Roboto 15px) at full width; the core's serif 18px looked foreign in a form.
- **Demo.** `/dev/markdown-editor` (standalone page, routed in `dev.routes.ts`, card on `/dev`). It has a reactive form with a required `title` input and a required `notes` editor, Load sample (`patchValue`), Disable/Enable, Reset, a blob-URL `imageUpload` stub, a state row (ready, valid, dirty, touched, disabled) and a live `<pre>` of `form.value.notes`.
- **Barrel and README.** `index.ts` and `README.md` in the folder.
- **Ownership manifest.** No new path needed: `lymestack-shared` and `lymestack-dev` are already core folders, and `styles.scss` is already a merge file. See the sync gap under Issues.
- **Build and lint.** `ng build` succeeded with only the template's existing budget warnings plus Mermaid/nspell CommonJS notices. Lint was clean, run as above.

## Deviations from the plan

- **No Angular Material in LymeStarter.** The template is Bootstrap 5 (`MaterialModule` is an empty stub). The editor therefore matches `.form-control` and `.form-label`, and the demo uses a plain `.form-control` input instead of `mat-input`. Installing Material was out of scope.
- **No `ng lint` target.** Adding ESLint to the template was out of scope, so lint ran ad hoc from the scratchpad.

## Verification (headless Chromium, Playwright, `ng serve` with a mocked `/AppConfig`)

Port 5218 was held by another repo's API (lymedeploy, no database), so the shell's `AppConfig` fetch was mocked in the browser and the real API was not touched. All of these passed, with no console errors:

- Debounce: nothing after 60 ms, the value after 310 ms.
- Load sample after Reset leaves the control pristine.
- An `h1` renders. KaTeX and Mermaid render.
- The image placeholder shows for the relative path.
- Reset, then blur, gives touched + invalid with the danger border.
- Disable makes the editor read-only and inert. Enable makes it editable again.
- Border, radius and background match `.form-control` in classic light, dark (`data-mode` flip, followed live) and airy (10px radius).
- Focus ring matches `.form-control:focus`.
- Cmd/Ctrl+/ opens source mode.
- Navigating away leaves zero `.mikedown-root` and `.mikedown-portal` elements.

Not verified: a real login and API, clipboard image paste, and the skin switcher UI. Skins were set by attribute.

## Issues

- **Downstream sync gap (orchestrator decision).** `lymetools sync` will copy `lymestack-shared/mikedown/` and the new `styles.scss` core-block line into apps. However, `ng-app/package.json` is not a merge file and `ng-app/vendor/` is not a core folder, so a synced app without the dependency fails to build. Options: list `ng-app/package.json` (or a deps fragment) in the manifest, or have the sync or port skill add the dependency. I did not edit `lymestack-ownership.json`. No `core-fix-log.md` entry was added, since this is a feature rather than a fix.
- **lowlight is 1 MB of the 2.63 MB lazy chunk.** The core registers every highlight.js grammar. A core follow-up should use lowlight's `common` set or load grammars lazily. The initial bundle grows only through global CSS: styles go from 437 kB to 576 kB raw (about +15 kB transfer).
- **Mermaid keeps its light theme after a live dark switch.** This is the known core limitation (Mermaid is initialised once). Diagrams re-render correctly on reload.
- **Read-only toolbar.** The core does not make the toolbar inert when read-only. The wrapper greys it out and blocks pointer events with CSS, and the disabled state uses `inert`. A core-side fix would be cleaner.

## Notes for orchestrator (T3 and M6)

- **T3:** the editor DOM is `lyme-markdown-editor .lyme-md__frame .lyme-md__editor .mikedown-root`. The host classes are `lyme-md--disabled`, `lyme-md--readonly` and `lyme-md--custom-placeholder`. Change emission is debounced 150 ms and flushes on `focusout`, so specs need `fakeAsync` + `tick(150)`. `writeValue` before `ngAfterViewInit` is buffered into `initialMarkdown`. `ready` fires on a microtask after creation. Karma runs with only `src/styles.scss` in `angular.json` test styles, so the core CSS loads through it.
- **M6 (Angular 14):**
  - Drop `standalone: true` and declare the component in a module.
  - Replace `inject()` with constructor injection.
  - Replace `@if` in the demo with `*ngIf`. The wrapper templates do not use control flow.
  - Load the CSS through the `angular.json` `styles` array (`node_modules/@mikedown/core/dist/styles.css`), not Sass `@use`.
  - Rewrite `_mikedown-theme.scss` against Quantico's own variables, because there is no `html[data-mode]` and no `--ls-*` tokens. Theme `auto` falls back to the core's OS `auto` when `data-mode` is absent.
  - Change `HostBinding('style.--x')` only if Angular 14 rejects custom properties; Ivy supports them.
  - `color-mix()` needs a 2023+ browser.

## Files created or modified

- /Users/michaeljosephwork/git/lymestarter/ng-app/package.json
- /Users/michaeljosephwork/git/lymestarter/ng-app/package-lock.json
- /Users/michaeljosephwork/git/lymestarter/ng-app/vendor/mikedown-core-0.1.0-rc.1.tgz
- /Users/michaeljosephwork/git/lymestarter/ng-app/src/styles.scss
- /Users/michaeljosephwork/git/lymestarter/ng-app/src/app/lymestack-shared/mikedown/_mikedown-theme.scss
- /Users/michaeljosephwork/git/lymestarter/ng-app/src/app/lymestack-shared/mikedown/angular-mikedown-host.ts
- /Users/michaeljosephwork/git/lymestarter/ng-app/src/app/lymestack-shared/mikedown/mikedown-editor.component.ts
- /Users/michaeljosephwork/git/lymestarter/ng-app/src/app/lymestack-shared/mikedown/mikedown-editor.component.html
- /Users/michaeljosephwork/git/lymestarter/ng-app/src/app/lymestack-shared/mikedown/mikedown-editor.component.scss
- /Users/michaeljosephwork/git/lymestarter/ng-app/src/app/lymestack-shared/mikedown/index.ts
- /Users/michaeljosephwork/git/lymestarter/ng-app/src/app/lymestack-shared/mikedown/README.md
- /Users/michaeljosephwork/git/lymestarter/ng-app/src/app/lymestack-dev/markdown-editor-demo/markdown-editor-demo.component.ts
- /Users/michaeljosephwork/git/lymestarter/ng-app/src/app/lymestack-dev/markdown-editor-demo/markdown-editor-demo.component.html
- /Users/michaeljosephwork/git/lymestarter/ng-app/src/app/lymestack-dev/markdown-editor-demo/markdown-editor-demo.component.scss
- /Users/michaeljosephwork/git/lymestarter/ng-app/src/app/lymestack-dev/dev.routes.ts
- /Users/michaeljosephwork/git/lymestarter/ng-app/src/app/lymestack-dev/dev.component.html

## Review materials

```bash
cd ~/git/lymestarter/ng-app && npm start
```

Start the LymeStarter API per its `CLAUDE.md` (it must answer `http://localhost:5218/AppConfig`). The `/dev` route has no guard. Open http://localhost:4200/dev/markdown-editor, or go to `/dev` and click the "Markdown Editor" card. Click path:

1. Type in Notes and watch the value update.
2. Click Reset, then Load sample. Dirty stays false.
3. Click Disable. The editor greys out and becomes inert.
4. Toggle dark mode and the skin from the top bar.
5. Paste an image to see it inserted as a blob URL.
