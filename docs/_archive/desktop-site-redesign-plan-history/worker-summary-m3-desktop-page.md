# Worker summary: M3 Desktop page, feature tour and AI section

**Status:** Completed

- Worktree: `/Users/michaeljosephwork/git/mikedown/.claude/worktrees/agent-ab43e27cc8843cd5a`
- Branch: `worktree-agent-ab43e27cc8843cd5a`
- Commit: `586d787` ("Add a feature tour and an AI section to the Desktop page"), on base `b79b3a6` (the worktree started at `98b5e8c`, clean, so it was reset to `b79b3a6` as the prompt says)
- Start: 2026-10-30 14:50 EDT. End: 2026-10-30 14:56 EDT (wall clock as reported by `date`)
- This file was meant for the main repo's `.orchestrator/` folder. The worktree isolation blocked writes outside the worktree, so it sits in the worktree's own gitignored `.orchestrator/`.

## Work completed

1. **Feature tour** (`#features`, "What's inside"): replaces the three cards. It has six groups in the OQ4 order. Each of the first five is a two-column row (heading and two or three sentences on the left, a short dotted list on the right) that stacks under 720 px. Group 6 is a `.card` with an Experimental badge, linking to `#ai`. C5 wording is "a snapshot on every save in an open folder". C6 wording is "export it to HTML, print it or save it as PDF".
2. **AI section** (`#ai`, "AI writing tools" plus an Experimental badge in the shell's accent tokens, `--accent` and `--accent-soft`). It has four cards in a 2 by 2 grid that stacks under 720 px:
   - What it does
   - Off until you turn it on
   - Local first (uses the `AI_CLOUD_PRIVACY.local` sentence)
   - Cloud, if you opt in (ends with a link to `#privacy`)

   It makes no claims about retention or training.
3. **Screenshot figures:** none added. M4's PNGs don't exist yet, so there are no placeholders.
4. **Meta description and header comment:** both updated. The comment now lists the sections in order with their anchors.
5. **Constraints:** shell blocks untouched, `linux:*` blocks untouched, no Linux mention outside them, `data-*` hooks and script unchanged, no new files or fonts, CSS added inline after the shell block.

Section order is now: Hero, Feature tour, AI, Screenshots, Also for VS Code, Install, Release notes, Privacy. The compare teaser is left to M5 and there is no `/compare/` link.

## Files modified

- `website/mikedown-desktop/index.html`

## Test status

- `npm run check:shell -w website`: pass (run after the edits and again after the final CSS fix).
- `npm run build:site`: pass (exit 0, includes check:shell and the Angular demo).
- `npx vitest run --config website/vitest.config.mjs`: pass, 6 files and 34 tests.
- `render-page.js --version 0.4.0` without `--linux`: pass; "Linux blocks removed", 0 `@@LINUX`, no Linux text outside the header comment and CSS.
- `render-page.js --version 0.4.0 --linux <dummy AppImage>`: pass; 0 `@@LINUX`.
- `pack-for-lymedeploy.sh --site --site-n 1 --dry-run`: pass. The worktree has no `deploy/dist/0.4.0/` artifacts, so the first try failed on the missing AppImage. I passed `--linux` with a copy of the main repo's `dist/0.4.0/MikeDown-0.4.0-linux-x86_64.AppImage` and it passed: package built and verified, nothing pushed.
- **Visual check, 360 px and 1280 px, light and dark:** Claude in Chrome was not connected, so I used headless Playwright Chromium against `vite --port 5187` (the dev:site server) at `/mikedown/`, with `colorScheme` light and dark.
  - Measured: `scrollWidth == clientWidth` (360 and 1280) and no element past the right edge at either width.
  - At 360 px the tour groups and AI cards are one column. At 1280 px the tour is 2fr/3fr and the AI grid is 2 columns.
  - I looked at screenshots of `#features` and `#ai` in both schemes. One spacing bug (list items spreading out in tall rows) was fixed with `align-content: start` before committing.

## Issues or blockers

- **"Copy as rich text" left out of Export.** Core has a `copyAsRichText` command, but Desktop has no menu item, shortcut or context-menu entry for it; only VS Code registers `mikedown.copyAsRichText`. Saying Desktop does it would be wrong.
- **"Nothing is visible until you set up an engine" not used.** With AI off, the toolbar still shows an AI button in `firstRun` mode (`aiToolbarButtonMode` in `packages/core/src/ai-lite.ts`), which opens the first-run panel. The card says instead: "AI is off by default. Nothing is sent anywhere until you set up an engine, and the setup starts only when you ask for it, from the AI button in the toolbar or from Settings."
- **Version pruning wording.** Snapshots are pruned by count (`versioning.keep`, default 25). The size setting (`versioning.maxSizeMB`, default 2) skips large files rather than pruning. The list says so: "Keeps the newest 25 snapshots of each file by default" and "Skips files above a size limit you can change."

## Notes for orchestrator

- **Where M4's figures go:** either a `<div class="shots">` of `<figure class="shot">` entries at the end of `#ai` (after `.ai-grid`, inside its `.container`), or a subheading inside `#screenshots` after the existing `.shots` grid. Both already have the CSS they need (`.shot`, `.shots`).
- M5's compare teaser slots between `#screenshots` and `#vscode`.
- `.section-lede`, `.badge` and `.title-row` are new inline classes in the page's own `<style>`, available for M5.
- `package-lock.json` was changed by `npm install` in the worktree; it was reverted and not committed.

## Review Materials

- **Diff:** `git -C /Users/michaeljosephwork/git/mikedown/.claude/worktrees/agent-ab43e27cc8843cd5a show 586d787`
- **Screenshots** (taken before the `align-content` fix; the only visible difference is the Version history list spacing at 1280 px):
  - `/private/tmp/claude-503/m3/shots/features-light-1280.png`
  - `/private/tmp/claude-503/m3/shots/features-dark-360.png`
  - `/private/tmp/claude-503/m3/shots/ai-dark-1280.png`
  - `/private/tmp/claude-503/m3/shots/ai-light-360.png`
- **Live:** `npm run dev:site` from the worktree, then `http://localhost:5180/mikedown/`. Look at "What's inside" and "AI writing tools" at 360 px, light and dark.
