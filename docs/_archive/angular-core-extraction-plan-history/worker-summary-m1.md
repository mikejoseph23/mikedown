# Worker Summary: M1 Workspace restructure

**Status:** Completed
**Start / end:** 15:26 / 15:33 (about 7 min)

## Work completed
- Root `package.json` has `"workspaces": ["packages/*"]`. `packages/core/package.json` created: `@mikedown/core`, private, `type: module`, MIT, placeholder `main/module/types/exports`, TipTap/CodeMirror/lowlight peers, mermaid/katex optional peers, `tiptap-markdown` and markdown-it/nspell as dependencies (per decisions sections 1 and 4). Added a `./shared/*` export pointing at `src/shared`.
- `git mv src/webview packages/core/src` (history verified with `git log --follow`). `.css` files moved to `packages/core/src/styles/`. The 7 host-shared modules (`anchoring`, `frontmatterYaml`, `headingNumbering`, `imageDisplayPath`, `tagExtract`, `tagSyntax`, `wordCount`) moved to `packages/core/src/shared/`. The host imports them as `@mikedown/core/shared/<name>` via aliases in `tsconfig.json` (paths), `webpack.config.js` and `vitest.config.ts`.
- `src/webview/editor-main.ts` recreated as a one-line import of the moved entry. `tsconfig.webview.json`, provider CSS paths (`getWebviewContent` and `localResourceRoots`), `.eslintrc.json` overrides and the `lint`/`test:unit` scripts updated. The webpack webview entry is unchanged because the thin file keeps the same path.
- Webview-only dependencies moved to the core package. Root keeps `katex` so the `.vsix` still ships `katex.min.css` and fonts (it was the only way vsce collects them).
- 19 core-only tests moved to `packages/core/test/` with relative imports; host tests stay in `test/unit/`. Vitest include extended.
- `.vscodeignore` ships only the CSS from `packages/`. `.vsix` built: 4,490,338 bytes vs 4,463,889 for 2.14.2 (+0.6%). Contents checked: 21 CSS files under `packages/`, no `.ts`, no workspace `node_modules`. Version bump reverted, new `.vsix` deleted.
- `CLAUDE.md` and `README.md` (new "Repository layout" section) updated.

## Test status (before / after)
| Check | Before | After |
|---|---|---|
| compile | ok | ok |
| unit | 859 passed, 2 todo | 859 passed, 2 todo |
| edge | 22 passed | 22 passed |
| lint | 0 errors, 1230 warnings | 0 errors, 1230 warnings |

Integration tests (`test:integration`) not run; not required by the prompt.

## Commits
Restructure, test move, packaging and docs (3 commits), plus the tracker commit. SHAs in the orchestrator report.

## Notes for orchestrator
- The first line of the prompt's session override named `worker-summary-m0.md`; I used `worker-summary-m1.md` per the second, duplicate block.
- `test/harness/webviewHarness.ts` and `slugParity.test.ts` reference core file paths; both updated.
- Tests that build their own TipTap editor without importing project code (formatting, tables, footnotes, smartpaste) stayed in `test/unit/`. Move later if wanted.
- Plan checkboxes in M1 left unticked per the "do not edit the plan" rule.
- No review materials beyond the tree layout.
