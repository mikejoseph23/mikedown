# Worker Summary: T2 Core package tests (Automated block)

## Status

Automated block complete. Hands-on block is Mike's and untouched.

## Automated checkboxes

| Item | Result |
| --- | --- |
| `package-shape.test.ts` | 7 tests pass. Skips with a console warning if `dist/` is missing. |
| Consumer smoke test | Packed tarball installed in a clean scratchpad project. `import('@mikedown/core')` resolves and exports `DEFAULT_FEATURES`, `NoopHost`, `createMikeDownEditor`. |
| Bundle budget | `dist/index.js` is 495,777 bytes raw, **115,029 bytes (112.3 KB) gzipped**, budget 400 KB. |
| All suites | compile green; unit 916 / 2 todo; edge 22; integration 47; lint 0 errors (1058 warnings, unchanged). |

## TS 4.7 check

Fixture (scratchpad `t2/consumer/fixture.ts`) imports the public API and types, then runs `tsc` 4.7.4 with `moduleResolution: node`, `skipLibCheck`, `strict`, `types: []`. It passes. `--listFiles` shows no mermaid, katex, nspell or `@types/d3` files. `dist/*.d.ts` has no imports or references to those packages. The fixture lives only in the scratchpad (the M0 fixture was gone), not in the repo.

## Other checks (inside package-shape.test.ts)

- `index.js` has no `require(`, `acquireVsCodeApi` or `--vscode-`; ESM `export {` present.
- Mermaid and KaTeX appear only as `import("mermaid")` / `import("katex")`, no static import.
- `styles.css` and `tokens.css` have no `--vscode-`.
- Every `styles.css` selector (postcss walk, keyframes skipped) is under `.mikedown-root` or `.mikedown-portal`.
- `index.d.ts` declares `createMikeDownEditor`, `MikeDownHost`, `MikeDownEditorHandle` and exports them.

## Files modified

- `/Users/michaeljosephwork/git/mikedown/packages/core/test/package-shape.test.ts` (new)
- `/Users/michaeljosephwork/git/mikedown/package.json` (script `test:core-package`: builds core, then runs the shape test)
- Repacked tarball (gitignored): `.orchestrator/angular-core-extraction-plan/artifacts/mikedown-core-0.1.0-rc.1.tgz`

## Test counts

| Suite | Before | After |
| --- | --- | --- |
| unit | 909 / 2 todo | 916 / 2 todo |
| edge | 22 | 22 |
| integration | 47 | 47 |
| lint errors | 0 | 0 |

## Issues

None blocking.

## Notes for orchestrator

- **Scoping deviation from the plan wording.** "Every selector under `.mikedown-root`" is relaxed in two documented ways: `.mikedown-portal` counts as scoped (floating UI mounted outside the root, e.g. the `body.td-dragging` rule), and the three `:where(:root)`, `:where([data-mikedown-theme=...])` blocks are allowed because they contain only custom property declarations at zero specificity. Say if you want those tightened.
- tiptap-markdown resolved fine from Node ESM in the consumer, so no switch to `noExternal` is needed.
- Not covered by T2 automation: KaTeX CSS `@import` under Angular 14 CLI and Mermaid chunks under a real consumer bundler. Both belong to M6.
- The `test:core-package` script is separate from `test:unit`; `test:unit` also runs the shape test and will skip it if `dist/` is absent.

## Start and end time

Start 17:52, end 17:57 (2026-10-22, machine clock).

## Review materials

- /Users/michaeljosephwork/git/mikedown/packages/core/test/package-shape.test.ts

Hands-on checklist: start with

```bash
cd ~/git/mikedown && npm run demo:core
```

then open `http://localhost:5173` (use the URL the command prints).

- Two editors render with distinct content; typing in one does not affect the other.
- Toggle theme: dark tokens apply to both.
- Paste an image: it appears (object URL).
- `Cmd+/` source mode works.
- Slash menu opens with `/`.
- Settings gear opens the modal with only core sections (no image paste folders or support prompt).
- Resize to 400px wide: toolbar wraps, no horizontal scroll.
- Judge the look: spacing, borders, focus ring, dark mode.
