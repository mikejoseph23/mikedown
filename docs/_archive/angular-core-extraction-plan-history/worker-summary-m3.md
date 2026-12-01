# Worker Summary: M3 — Theme tokens and CSS packaging

## Status

Complete. Every M3 checkbox is done. Compile, unit, edge, lint and integration are green. There are five commits on `main` plus one plan-update commit, none pushed.

**Start:** 2026-10-22 17:10 · **End:** 2026-10-22 17:41 (about 31 min)

One deviation from the plan: the token set has 54 names, not 25 to 35. See "Issues" below.

## Commits

| SHA | Step |
|---|---|
| `a87d302` | Token inventory and `tokens.css` (`tokens.md` mapping table) |
| `ff9a5aa` | VS Code theme bridge `src/webview/vscode-theme.css`, loaded after the core CSS |
| `d0adda1` | CSS rewrite to tokens, scoping, overlay portal, and editor state moved off `<html>`/`<body>` |
| `801b539` | `build:css` concat script and an order-parity unit test |
| `33d16e5` | Demo stub and the density fix (toolbar dropdown clamping) |

The CSS rewrite and the body-state move share one commit. Scoped selectors only work once the state classes live on the root, so the two could not be split and stay green.

## Work completed per checkbox

- **Inventory and mapping.** The 81 `--vscode-*` names map to 54 `--mikedown-*` tokens. `packages/core/src/styles/tokens.md` has the full table: token, use, VS Code source, merged sources, and light and dark defaults.
- **`tokens.css`.**
  - Light defaults sit on `:where(:root)`. Dark defaults sit on `:where([data-mikedown-theme="dark"])`, and `auto` gets them through `prefers-color-scheme`.
  - Every rule has zero specificity, so hosts override by setting tokens on `.mikedown-root`.
  - The look is a white page with warm grays, 1px hairlines, softer radii (6, 8 and 12px) and an indigo accent next to Material indigo/pink. There is no pure black.
- **Rewrite, scope and concatenate.**
  - No `--vscode-` remains in `packages/core/src` (code or CSS).
  - Every core selector is scoped under `:is(.mikedown-root, .mikedown-portal)`. The universal reset uses `:where()` so KaTeX and CodeMirror keep winning where they did. Keyframes are prefixed `mikedown-`.
  - `npm run build:css -w packages/core` writes `dist/tokens.css` and `dist/styles.css`, in the plan's order with `theme.css` inlined.
- **Overlay portal (new, needed for scoping).** Popups that used to be appended to `<body>` now go into one `<div class="mikedown-portal">` (`display: contents`) via `getPortal()` in `packages/core/src/portal.ts`. That covers 11 modules and the editor dialogs. The portal mirrors the focused editor's `data-mikedown-theme` and inline variables.
- **VS Code bridge.**
  - `src/webview/vscode-theme.css` sets every token from its `--vscode-*` source. It also holds the page reset, the forced light and dark palettes, and the high-contrast rules moved out of the core.
  - Loading: the provider loads the individual core files plus `vscode-theme.css`, and does not use the concatenated file. That keeps the CSP unchanged. `src/webview` was added to `localResourceRoots`, and `.vscodeignore` now ships `vscode-theme.css` (checked with `vsce ls`).
  - Fallbacks: tokens whose VS Code source can be undefined (input and button borders, contrast border, high-contrast tab background, and others) have no bridge fallback, so each rule's own fallback applies as before.
- **Verified "looks unchanged".** I did not open VS Code by hand. Instead, a headless-Chrome harness booted the real webview bundle in five theme setups (Dark, Light, high contrast, forced light, forced dark) and eight scenarios. It compared the computed styles of every element before and after, about 30k elements per run. What remains is the deliberate merges listed in `tokens.md`, plus the fixes below.
- **KaTeX.** `styles.css` starts with `@import 'katex/dist/katex.min.css'`, and Vite resolves it in the demo. VS Code still loads its own copy.
- **Density audit.** The demo at 14px and 16px, light, dark and auto, covered the toolbar, the Aa and Insert dropdowns, settings, slash menu, emoji picker, find bar and link dialog.
  - Fixed: toolbar dropdowns now clamp to the editor box, so they no longer hang off an embedded editor's left edge.
  - Fixed: the font quick-picker had hard-coded dark colors; it now uses tokens.
  - Fixed: `features.toolbar: false` left a 40px gap; the views now start at the top.
  - The chrome sizes are all in px, so the host's base size does not change the toolbar or the modal.
- **M2 handover.**
  - Font, width and sidebar variables and the `cmd-held`, `mikedown-readonly` and `mikedown-outline-*` classes now live on the root.
  - The theme is `data-mikedown-theme` on the root, and `setTheme` and `editorTheme` both set it. The shell passes `theme: 'auto'` and mirrors the attribute onto `<body>` for the VS Code-only rules and the support card.
  - The dialogs and the CodeMirror theme read tokens.
  - The layout (toolbar, views, sidebar, find bar, toast) is `position: absolute` inside a `position: relative` root.

## Final token list (54)

- **Type and shape:** `font-ui`, `font-mono`, `font-size-ui`, `radius-sm`, `radius`, `radius-lg`.
- **Surfaces:** `surface`, `surface-raised`, `surface-toolbar`, `input-bg`, `code-bg`, `quote-bg`.
- **Text:** `text`, `text-ui`, `text-muted`, `icon`.
- **Lines:** `border`, `divider`, `input-border`, `button-border`, `quote-border`, `contrast-border`.
- **States:** `hover`, `active`, `selected-bg`, `selected-text`, `line-highlight`, `selection`, `focus-ring`.
- **Accent and buttons:** `accent`, `accent-hover`, `accent-text`, `button-bg`, `button-text`, `button-hover`.
- **Links:** `link`, `link-hover`, `wikilink`.
- **Status:** `success`, `danger`, `warning`, `info`.
- **Find:** `find-match`, `find-current`, `find-current-border`.
- **Chrome:** `scrollbar`, `scrollbar-hover`, `shadow`.
- **Syntax:** `syntax-keyword`, `syntax-string`, `syntax-number`, `syntax-type`, `syntax-function`, `syntax-variable`.

`--mikedown-scheme` (`light` or `dark`) is also set, for the script to read.

## Files modified

- **New:**
  - `packages/core/src/styles/tokens.css`
  - `packages/core/src/styles/tokens.md`
  - `packages/core/src/portal.ts`
  - `packages/core/src/theme.ts`
  - `packages/core/scripts/build-css.mjs`
  - `packages/core/demo/index.html`
  - `packages/core/demo/main.ts`
  - `src/webview/vscode-theme.css`
  - `test/unit/cssOrder.test.ts`
- **Core CSS:** all 21 files in `packages/core/src/styles/`.
- **Core TS:**
  - `editor.ts`, `mermaid.ts`, `outlineSidebar.ts`, `toolbar-dropdown.ts`, `tablepicker.ts`
  - the portal callers: `contextmenu`, `emojiautocomplete`, `emojipicker`, `languagepicker`, `linkautocomplete`, `slashcommands`, `tabledrag`, `tagautocomplete`, `wikilinkautocomplete`
- **Core package:** `packages/core/package.json` (`build:css` and `demo` scripts).
- **Shell:**
  - `src/webview/editor-main.ts`
  - `src/webview/supportCard.ts`
  - `src/markdownEditorProvider.ts`
  - `.vscodeignore`
- **Tests:** `test/unit/toggleSidebarVisible.test.ts` (root class instead of body).

## Test status

| Gate | Before | After |
|---|---|---|
| `npm run compile` | OK | OK |
| `npm run test:unit` | 906 passed, 2 todo | 907 passed, 2 todo (+ CSS order test) |
| `npm run test:edge` | 22 | 22 |
| `npm run test:integration` | 47 | 47 |
| `npm run lint` | 0 errors | 0 errors |
| `tsc -p tsconfig.webview.json` | 25 existing errors | 24 |

## Issues, decisions, deviations

- **54 tokens instead of 25 to 35.** Folding further changes the built-in VS Code themes visibly. Examples: input borders appearing in Dark+, or secondary buttons taking the accent color. The 6 syntax tokens and 3 radii are optional for hosts. The orchestrator can decide whether to merge more.
- **Deliberate visual changes in VS Code.** These are small merges plus some bug fixes:
  - Table borders, the toolbar's bottom border, the h2 rule and `hr` now read `divider` or `border`.
  - Line numbers in source mode use `text-muted`.
  - Inputs use `foreground` instead of `input.foreground`.
  - The caret uses the text color.
  - The forced-dark theme now darkens widgets and the settings modal, which were light before (bug fix).
  - Light VS Code themes in `auto` get the light CodeMirror highlight; before, they used One Dark colors on white (bug fix).
- **Pre-existing bug, not M3 (please route).** A callout with a body duplicates its text on parse. `> [!NOTE]\n> Text` loads as "TextText", and this repeats on save. It reproduces at the M1 tip (`9403e0e`) through the VS Code webview harness and in the demo. The minimal-editor unit tests in `packages/core/test/callout.test.ts` miss it because they don't load the full extension set.
- **Overlays inside the root that are positioned in viewport coordinates** (link tooltip, image popover, code copy and language pills) stay `position: fixed`. They misplace only if a host ancestor has a `transform`. M5 should avoid that, or M4 can move them to the portal.
- **Shared module state remains** (M4 scope): one portal mirrors whichever editor was focused last, and Mermaid's theme init is global.
- **No hands-on run in VS Code itself.** The computed-style harness stands in for it. A quick look at Dark+, Light+ and High Contrast in `npm run dev` is still worth doing.

## Notes for orchestrator (M4)

- Fold `scripts/build-css.mjs` into the package build so that `dist/styles.css` and `dist/tokens.css` ship.
- Replace the demo stub with the real demo.
- Check that the bare `@import 'katex/...'` resolves under the Angular 14 CLI. Vite resolves it.
- Export nothing new for theming beyond the existing `setTheme` and `theme` option. The portal and theme helpers are internal.

## Review materials

- /Users/michaeljosephwork/git/mikedown/packages/core/src/styles/tokens.md
- /Users/michaeljosephwork/git/mikedown/packages/core/src/styles/tokens.css
- /Users/michaeljosephwork/git/mikedown/src/webview/vscode-theme.css
- /Users/michaeljosephwork/git/mikedown/packages/core/demo/index.html

To open the demo (it builds the CSS, starts Vite and opens http://localhost:5199/demo/):

```bash
cd ~/git/mikedown && npm run demo -w packages/core
```
