# Worker summary: M5 Links from the VS Code and Developers pages

## Status

Done. Committed `06f5ea2` (branch `worktree-agent-a813dcaf80180e1e0`).

## Work completed

- `website/vscode/index.html`: closing band ("Also as a desktop app") has a "Compare the four" link to `/mikedown/compare/` beside the Desktop button. The "What you can do in it" lede gained one sentence: the optional AI writing tools are in the extension too, with a link to the README's "AI Writing Help" section (`#ai-writing-help-experimental-off-by-default`) for what they do and send. No new AI section.
- `website/developers/index.html`: under "Which package do I need?", a link "How the packages compare with the apps" to `/mikedown/compare/` (reuses `.readme-link`). In "Bring your own AI", one sentence: the apps ship their own engines while the packages take a host. No retention or training claims.
- `website/mikedown-desktop/index.html`: compare teaser section (`#compare`, "The same editor, four ways", button "Compare the four") above "Also for VS Code", with inline CSS (`.compare-teaser*`) after M3's styles; nothing in `shell:*` or `linux:*` blocks, no `data-*` hooks reused, no Linux mention. Header comment's section list updated. The footer "Compare" link from M2 is present (line ~532 of the source).
- OQ2 chose no nav entry, so the header verification task does not apply. `partials.js` and `shell.css` untouched; `sync:shell` not needed (`check:shell` passes inside `build:site`).

## Files modified

- `website/vscode/index.html`
- `website/developers/index.html`
- `website/mikedown-desktop/index.html`

## Test status

- `npm run build:site`: passes (check:shell, Vite pages, Angular demo).
- `npx vitest run --config website/vitest.config.mjs`: 7 files, 42 tests pass (includes `links.test.ts` 26 and `compare.test.ts` 5).
- Visual: headless Chromium (Playwright) against `npm run dev:site`, Desktop, VS Code and Developers pages at 360 and 1280 px, light and dark: `scrollWidth == clientWidth` on all 12 combinations (no horizontal scroll). Looked at the 360 px dark teaser screenshot. Light teaser not eyeballed (it uses the same tokens). Claude in Chrome was not used. Dry-run pack not run (not in this milestone's acceptance).

## Issues

- The worktree was at `98b5e8c`, not `4f40903`; tree was clean so I ran `git reset --hard 4f40903` as instructed.
- `npm install` modified `package-lock.json`; reverted, not committed.

## Notes for orchestrator

- The VS Code page already had an AI item in its feature list (Writing group); the new lede sentence just points at the README anchor. The GitHub anchor depends on the README heading `### AI Writing Help *(experimental, off by default)*`.
- Compare teaser reads: "MikeDown is also a VS Code extension and a set of web component, React, Vue and Angular packages. See which features each one has."

## Times

Start 15:00, end about 15:12 (EDT, 2026-10-30).

## Review Materials

`npm run dev:site`: http://localhost:5180/mikedown/ (the "The same editor, four ways" band above "Also for VS Code"), http://localhost:5180/mikedown/vscode/ (features lede and closing band), http://localhost:5180/mikedown/developers/ (below the chooser list, and the Bring your own AI lede).

Worktree: /Users/michaeljosephwork/git/mikedown/.claude/worktrees/agent-a813dcaf80180e1e0
Branch: worktree-agent-a813dcaf80180e1e0
Commit: 06f5ea2
