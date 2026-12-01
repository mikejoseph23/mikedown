# Worker summary: M6 Quantico Creek legacy app integration

**Status:** Complete. Four commits on Quantico Creek `master` (its working branch; the repo has no `develop`), not pushed. Production build green, 115 of 115 specs green, eslint adds no new problems. A headless pass against a mocked API covered load, edit, save and theme.

**Start / end:** 2026-10-22 18:41 / 2026-10-22 18:57 EDT.

## Commits (`~/git/quanticocreek`, branch `master`)

| SHA | Step |
| --- | --- |
| `0cc63c4` | Vendor `@mikedown/core` tarball, add peers, mermaid, katex, tiptap-markdown; `package-lock.json` |
| `2db4ce1` | `src/app/shared/mikedown/` (wrapper adapted for Angular 14, `MikeDownModule`, spec, README), Material token mapping, core CSS in `angular.json` |
| `a23f051` | Wrapper fix: `theme="auto"` follows the shell's `.dark-theme` even when the routed view attaches late |
| `58cf5f7` | KB article editor uses `<lyme-markdown-editor>`; `MikeDownModule` imported by `KnowledgeBaseModule` |

## Per checkbox

- **Install and build gate.** Tarball vendored at `quantico-creek-angular-app/vendor/` as a `file:` dependency. Peers use LymeStarter's versions. `tiptap-markdown`, `mermaid` and `katex` are listed directly. The existing `skipLibCheck` was enough, with no `@types` pins. `node_modules` is managed by yarn 1, but `yarn.lock` is gitignored. I installed with `yarn@1 --ignore-engines` because Mermaid's `marked` 16 declares Node 20 and only runs in the browser. I then updated the tracked `package-lock.json` with npm 10 on Node 18. ngx-markdown keeps its own nested mermaid 9 and root `marked` stays 4.0.10. `ng build` passed before any UI work.
- **Copy and adapt.** All seven files were copied with identical names and the `@ f86e512` header comment. `mikedown.module.ts` is new. See the adaptations below.
- **Global styles.** `node_modules/@mikedown/core/dist/styles.css` is in the `angular.json` styles for build and test. `tokens.css` is not added separately because `styles.css` already contains it. KaTeX's bare `@import` resolves and its fonts are emitted. `_mikedown-theme.scss` was rewritten against the Material theme: same palettes as `src/assets/theme.scss`, using `mat-color` and `mat-light-theme`/`mat-dark-theme` foreground and background maps. It is imported from `src/styles.scss`. Sass computes the values, so there is no `color-mix()`.
- **Screen.** On `/admin/knowledge-base/edit/:id` and `/add`, the textarea is replaced by `<lyme-markdown-editor name="markdown" [(ngModel)]="model.markdown">`. The field had no `required` or length validators, so none were added. The save path is untouched. Headless check: the POST body has the same keys and the edited markdown, and the dirty badge works (off after load, on after typing, off after save).
- **Read-only view.** The ngx-markdown `<markdown>` preview stays beside the editor and updates live. It is the only reader of this field in the legacy app. The assistant app reads articles through the API.
- **Build, lint, specs.** Production build green. Initial bundle goes from 2.26 to 2.40 MB, global CSS only. The editor is in the lazy `knowledge-base` chunk at 2.45 MB raw, 632 kB transfer. Mermaid and KaTeX are separate lazy chunks. There is no `ng lint` target, so I ran the repo's `.eslintrc.js` over `src/app`. It reports 1 error, the same pre-existing one in generated `_api/purchase-tax-rate-list.ts`. The new folder is clean. `ng test`: 105 before, 115 after, all green.

## Angular 14 adaptations

- `standalone: true` is removed. The component is declared and exported by `MikeDownModule`, which is imported into the feature module rather than `SharedModule` so it stays lazy.
- `inject()` is replaced by constructor injection, with `@Optional()` on `Router`.
- `theme="auto"` follows a `.dark-theme` ancestor (the shell's wrapper) instead of `html[data-mode]`. With no ancestor it is light, never OS auto. It watches class changes on the whole document, because route animations attach the routed view after `ngAfterViewInit`. A snapshot of the ancestors missed the toggle on first load (fixed in `a23f051`).
- The default font is Open Sans, matching the app's global `* { font-family }`.
- Spec: host components are declared rather than standalone, and `RouterTestingModule` replaces `provideRouter`. Self-closing tags are expanded. Each `fakeAsync` test ends with `flush()`, because Angular 14 does not drain timers itself. One new spec covers dark and light following `.dark-theme`. It runs as real async because MutationObserver callbacks are native microtasks.
- The frame's `--ls-*` tokens become `--lyme-md-*` variables, set from the Material theme for light and `.dark-theme`.
- Passed as required: `hostOwnsShortcuts: false` (already in the wrapper). No `imageBaseUrl` or `imageUpload`, so relative images show the placeholder and paste is off.

## Verification (headless Chromium via the app's Playwright, `ng serve` on :4210, API mocked)

Script: `/private/tmp/claude-503/-Users-michaeljosephwork-git-mikedown/ed16b267-e627-406a-8c11-a6c3c7d23644/scratchpad/m6e2e/check.cjs`. Screenshots are in the same folder (`light.png`, `dark.png`).

- The article loads WYSIWYG, the preview renders, and the page is not dirty after load.
- Typing updates the preview. Save posts the same payload shape, and the badge clears.
- The tokens resolve to Material values: accent green 600, link indigo 500, Open Sans. The frame is 4px with a 0.12 divider border.
- A live `.dark-theme` toggle switches the editor and frame. Opening the editor while the shell is dark starts dark.
- Leaving the screen leaves no `.mikedown-root` or `.mikedown-portal` behind. There were no console errors from the editor.
- **Round trip of all 15 shipped KB articles** (`QuanticoCreekApi/KnowledgeBase/*.md`): 13 come back byte-identical, and every `<!-- -->` note is preserved. Two articles with tables normalize spacing (`|---|` to `| --- |`, `| |` to `|  |`).

## Issues

- **Table spacing normalizes on the first save** in `choosing-the-right-grass.md` and `pallets-and-sizing.md`. It is cosmetic, and the rendering is unchanged. It will show once in the revision diff.
- **HTML comments show as literal text** in the WYSIWYG view. They are preserved and editable, but not visually distinct.
- **The dark-mode preview is unreadable.** The ngx-markdown preview card has a hardcoded `#f9f9f9` background, so dark text renders light-on-light. Not touched, since it is out of scope.
- **Build noise.** There are new CommonJS warnings (nspell, Mermaid's deps) and "`@tiptap/pm/*/index.ts` is part of the TypeScript compilation but unused" warnings. Both are harmless. They could be silenced with `allowedCommonJsDependencies` if wanted.
- **Not done by me.** The `src/main.ts` change (AppConfig pointed at Kestrel :5117) was already uncommitted in the working tree. I left it alone.

## Notes for orchestrator (T4 hands-on)

- **SQL:** Docker container `quanticocreek-sql` on `127.0.0.1:14340` (per Quantico `RESUME.md`).
- **API:** from `~/git/quanticocreek/QuanticoCreekApi/QuanticoCreekApi`, run `/usr/local/share/dotnet/dotnet run` (port 5117). The local `src/main.ts` change already points at `http://localhost:5117/AppConfig`.
- **App:** `cd ~/git/quanticocreek/quantico-creek-angular-app && volta run --node 18 npx ng serve --port 4200`. Port 4200 is currently held by LymeStarter's `ng serve`, so stop it or use another port.
- **Login:** Quantico `RESUME.md` says login is Google only (stated for UAT; I did not check whether local differs). Mike's account needs the Admin role.
- **Click path:** `http://localhost:4200/admin/knowledge-base` lists articles; open one, or go straight to `http://localhost:4200/admin/knowledge-base/edit/<id>`. The dark-mode toggle is in the shell (`ThemeService.setDarkTheme`).
- **T4's "required field" check does not apply:** the article markdown field has no `required` validator, only Title has one. Either drop that step or decide that markdown should be required.
- **Possible spec target for T4:** `kb-article-editor.component` has no spec today.

## Files

- /Users/michaeljosephwork/git/quanticocreek/quantico-creek-angular-app/package.json
- /Users/michaeljosephwork/git/quanticocreek/quantico-creek-angular-app/package-lock.json
- /Users/michaeljosephwork/git/quanticocreek/quantico-creek-angular-app/vendor/mikedown-core-0.1.0-rc.1.tgz
- /Users/michaeljosephwork/git/quanticocreek/quantico-creek-angular-app/angular.json
- /Users/michaeljosephwork/git/quanticocreek/quantico-creek-angular-app/src/styles.scss
- /Users/michaeljosephwork/git/quanticocreek/quantico-creek-angular-app/src/app/shared/mikedown/ (README.md, _mikedown-theme.scss, angular-mikedown-host.ts, index.ts, mikedown-editor.component.html/.scss/.spec.ts/.ts, mikedown.module.ts)
- /Users/michaeljosephwork/git/quanticocreek/quantico-creek-angular-app/src/app/admin/knowledge-base/knowledge-base.module.ts
- /Users/michaeljosephwork/git/quanticocreek/quantico-creek-angular-app/src/app/admin/knowledge-base/kb-article-editor/kb-article-editor.component.html
- /Users/michaeljosephwork/git/quanticocreek/quantico-creek-angular-app/src/app/admin/knowledge-base/kb-article-editor/kb-article-editor.component.scss

## Review materials

```bash
cd ~/git/quanticocreek && git show --stat 0cc63c4 2db4ce1 a23f051 58cf5f7
cd quantico-creek-angular-app && volta run --node 18 npx ng test --watch=false --browsers=ChromeHeadless
```

Screenshots: `/private/tmp/claude-503/-Users-michaeljosephwork-git-mikedown/ed16b267-e627-406a-8c11-a6c3c7d23644/scratchpad/m6e2e/light.png` and `/private/tmp/claude-503/-Users-michaeljosephwork-git-mikedown/ed16b267-e627-406a-8c11-a6c3c7d23644/scratchpad/m6e2e/dark.png`.
