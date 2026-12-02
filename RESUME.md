# MikeDown — Resume Prompt

## Project Overview

MikeDown is a WYSIWYG markdown editor (TipTap/ProseMirror) in an npm workspace. One editor core, `packages/core` (`@mikedown/core`), ships through:

- the VS Code extension (`src/`, thin shell `src/webview/editor-main.ts`);
- **MikeDown Desktop**, Tauri 2 at `packages/desktop/`;
- the npm family `@mikedown/core`, `web-component`, `react`, `vue`, `angular` (lockstep versions, independent of the extension's 2.x);
- the website `website/` (https://www.iadev.net/mikedown/).

See `CLAUDE.md` for critical constraints (never mutate `editor.view.dom` outside a PM transaction; the three-place Settings rule; the `tiptap-markdown` ES alias; the lazy AI chunk) and the release steps.

## Current Status

**Shipped 2026-12-01 hotfix: extension 2.18.1, npm family 0.4.1, Desktop 0.6.2.** All live and tagged (`v2.18.1`, `desktop-v0.6.2`; `v2.18.0` added on `255735c`). One fix: copying text selected inside a table cell copied a one-cell markdown table (`977e582`).

- **Desktop:** `verify-published.sh` passed on www, apex, edge and origin. Mike confirmed the in-app update to 0.6.2 works on his Mac; Windows not tried.
- **Shipped under-walked, Mike's call:** chat and documentation bases had only checklist 1.1 walked (VS Code). Inline suggestions was accepted as a whole with only its first step reported. All of it is experimental and off by default.
- `develop` and every release tag are pushed.

## What's Done

1. **2026-11-05, built:** AI Activity panel, per-feature AI toggles, documentation bases (chat, 9 security fixes), inline suggestions.
2. **2026-11-06, released:** npm 0.4.0, Desktop 0.6.0, extension 2.18.0 (ghost text M7 accepted by Mike).
3. **2026-11-14, Desktop 0.6.1:** print and Export as PDF through the native print sheet on macOS.
4. **2026-12-01, hotfix:** table-cell copy fix in all three channels; Desktop pins `@mikedown/core` 0.4.1. Root markdown cleanup filed five plans into `docs/` and `docs/_archive/` (`236e38b`).
5. **Backlog added:** spell check toolbar toggle and on by default for new users. Flipping the default also affects existing users who never set it; decide before building.

## What's Next

1. **Try the in-app update on Windows** (Help > Check for Updates from 0.6.1 or earlier). macOS confirmed on 0.6.2.
2. **Site-only publish, if wanted:** the Desktop publish refreshed the download page only. Next site release is `0.6.2-site.1`.
3. **Bump the core pin downstream** (LymeStarter, Quantico Creek) to `@mikedown/core` 0.4.1 when convenient.
4. **npm login:** the token had expired on 2026-12-01, so the first publish only packed tarballs. Run `npm whoami` before `release:npm -- --publish`.
5. **Finish the RAG walk** from 1.2 in `workspace-rag-hands-on.md`, both hosts; bugs now reach users, so fix what it finds as patch releases. Then tick M11, log sign-off, move `workspace-rag-plan.md` to `docs/`, fix the link in `docs/ai-writing-features-plan.md`, and remove the RAG entry from `.orchestrator/active-sessions.json`.
6. **Decisions for Mike** (day-man recommendations in parentheses):
   - RAG: follow-ups see earlier turns? (yes, last few); re-ask consent when base pages first go to an allowed engine? (no); show health immediately on add? (yes); Insert keeps images whose URL is in a cited section? (yes, as built).
   - Ghost: rebind Cmd+Alt+Space if Finder eats it? (Mike has not reported either way); keep the strict choices, 2400-char context and user-only `localOnly`? (yes); reject fim-only models at routing in v1? (yes).
7. **Worktree cleanup:** `git worktree list` shows about 30 stale `agent-*` worktrees under `.claude/worktrees/` plus `linux-appimage`. Prune with `git worktree prune` after checking none has uncommitted work.
8. **Older items:** T4 Desktop half of `ai-setup-privacy-polish-plan.md`; Q8; npm 2FA "disallow tokens"; re-encrypt the updater key; frontmatter YAML undo gap; blog post review and footer link; "Why Markdown?" interview post; settings sync across machines (`BACKLOG.md`).

## Planning Docs

- `workspace-rag-plan.md`: M11 (hands-on) open, walked through 1.1 only; S1 to S13 security table. `workspace-rag-hands-on.md` is the checklist.
- `ghost-text-plan.md`: M7 accepted 2026-11-06; three decisions still open. File into `docs/` when those are settled.
- `ai-setup-privacy-polish-plan.md`: T4 Desktop and Q8 open.
- Filed 2026-12-01: `docs/ai-activity-panel-plan.md`, `docs/ai-inference-engines-plan.md`, `docs/table-editing-improvements-plan.md`, `docs/angular-core-extraction-plan.md` (M10 moved to BACKLOG.md), `docs/_archive/desktop-site-redesign-plan.md`.
- `docs/README.md`: index of finished plans.

## Servers

- **VS Code dev host:** `npm run dev` (opens `test/workspace`).
- **Desktop dev:** `npm run dev` in `packages/desktop`. Quit the installed MikeDown first (single instance).
- **Site:** `npm run dev:site` (port 5180, base `/mikedown/`).
- **AI engines:** oMLX `http://127.0.0.1:8000/v1` (never print the key); LM Studio on `:1234`.
- **Production:** LymeDeploy project `mikedown-downloads`; `packages/desktop/deploy/release.sh`, `pack-for-lymedeploy.sh` (site-only next: `0.6.2-site.1`).

## Key File Paths

- `packages/core/src/`
  - `ai-activity.ts`, `ai-activity-panel.ts`: the Activity recorder (hooked in `ai-request.ts#runAiCompletion`) and panel.
  - `ai/docs/`, `ai-docs-run.ts`, `ai-docs-page.ts`, `ai-chat-panel.ts`, `ai-insert-guard.ts`: documentation bases.
  - `ai-ghost.ts`, `ai-ghost-plugin.ts`, `ai-ghost-session.ts`, `ai/ghostContext.ts`, `ai/ghostTrim.ts`, `ai/prompts/continue.ts`: ghost text.
  - `ai/privacy.ts` + `test/ai-fixtures/consent/`: consent copy shared with Desktop's `consent.rs` (scopes now include `docsBase` and `cursor`).
  - `test/ai-fixtures/docs/`: cross-host contract for ids, slugs, ranking; TS and Rust must match byte for byte.
- `src/ai/docsHost.ts`, `docsVsCode.ts`, `webviewBridge.ts`; `src/settings.ts#fenceGhostLocalOnly`.
- `packages/desktop/src-tauri/src/commands/docs.rs`, `commands/docs/`; `packages/desktop/src/host/docsHost.ts`.
- `.orchestrator/<plan>/processed/`: worker summaries (gitignored); `.orchestrator/workspace-rag-plan/processed/worker-summary-security-audit.md` has F1 to F9.

## Recent Git Log (`develop`)

- `35d22d5` Record the 2.18.1, 0.4.1 and Desktop 0.6.2 hotfix in RESUME
- `9108384` MikeDown Desktop 0.6.2
- `49ba6b9` Release 2.18.1 and @mikedown/* 0.4.1
- `236e38b` Archive processed working docs from the repo root
- `977e582` Copy text selected inside a table cell as plain text, not a one-cell table
- `98d7ba0` MikeDown Desktop 0.6.1

## Any Other Notes

- **Commits:** no AI attribution. A PreToolUse hook blocks commands containing the strings, even in a grep in the same command.
- **Workers:** Mike wants small fixes done by Sonnet subagents directly, no clipboard; orchestrators get a clipboard kickoff for a fresh Opus context. Tell subagents not to spawn agents. Stop idle subagents.
- **Tests:** `npm run test:unit` exits 1 from 3 pre-existing jsdom `elementFromPoint` errors (mousedown in table tests); judge by counts. Flaky: `ai-engineService.test.ts` "routes a request without a route through core" (log regex misses `~N tok/s`). Run vitest from the repo root, not `packages/core`. Run `npm run build:core` before Desktop `tsc`.
- **Chat is read-only:** Insert at cursor is the only write. "Proposed edits" is in the RAG plan's Later section.
- **Release gotchas:** `npm publish` waits at "Press ENTER to open in the browser" for each package, and the request expires in about 5 minutes with a 404; the registry shows a new version about 2 minutes after the `202`. Bumping the Desktop pin can leave a stale `packages/desktop/node_modules/@mikedown`, which fails `vsce package` with `ELSPROBLEMS`; delete that folder. `release.sh` and `vsix:minor` can't overlap, since the former refuses a dirty tree. A subagent waiting on a long background build can stall, so check the artifacts yourself. Desktop: write `packages/desktop/deploy/release-notes/<v>.md`, run `release.sh patch --notes-file <it> --yes --publish`; it stops after the Mac half (exit 10) until the bump commit is pushed, then re-run with `--no-bump` and the same flags; tag `desktop-v<v>` afterwards.
- Never run machine-wide `pkill`; kill by PID. Mike's npm 2FA is a passkey (see memory).
