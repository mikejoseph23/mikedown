# MikeDown — Resume Prompt

## Project Overview

MikeDown is a WYSIWYG markdown editor (TipTap/ProseMirror) in an npm workspace. One editor core, `packages/core` (`@mikedown/core`), ships through:

- the VS Code extension (`src/`, thin shell `src/webview/editor-main.ts`);
- **MikeDown Desktop**, Tauri 2 at `packages/desktop/`;
- the npm family `@mikedown/core`, `web-component`, `react`, `vue`, `angular` (lockstep versions, independent of the extension's 2.x);
- the website `website/` (https://www.iadev.net/mikedown/).

See `CLAUDE.md` for critical constraints (never mutate `editor.view.dom` outside a PM transaction; the three-place Settings rule; the `tiptap-markdown` ES alias; the lazy AI chunk; the new **Localization** section) and the release steps.

## Current Status

**npm 0.5.0 (wider peers) is committed and pushed, waiting for the publish: see What's Next 0.** Desktop 0.6.4 shipped for Windows only on 2026-12-09 (print/PDF freeze fix). Localization is pushed to `develop` but not released. Released: extension 2.18.1, npm family 0.4.1, Desktop 0.6.3 (Mac) and 0.6.4 (Windows).

- **0.6.4 fix (`185080e`):** `print_open`, `new_window` and `open_folder_window` are now `async` Tauri commands. As sync commands they built a WebView2 window on the main thread, which deadlocks on Windows (wry#583): menus died, the document still took clicks. Reported by Kevin Phifer; Mike confirmed the fix on a test build before release.
- **Mac still on 0.6.3.** The fix is Windows-specific, so no Mac build was cut; the next full Desktop release carries it to Mac anyway. `latest.json` still says 0.6.3 (split-release rule).
- **Localization** (built 2026-12-03, Spanish switched to es-419 since): every user string goes through `l10n.t` / `vscode.l10n.t`; drafts in fr, de, es, ja, zh-Hans, all needs review. English with no bundle is unchanged, so it is safe to ship before the review.

## What's Done

1. **2026-11-05/06:** AI Activity panel, documentation bases (chat), inline suggestions; released npm 0.4.0, Desktop 0.6.0, extension 2.18.0.
2. **2026-11-14:** Desktop 0.6.1 (native print and PDF on macOS).
3. **2026-12-01 hotfix:** table-cell copy fix; extension 2.18.1, npm 0.4.1, Desktop 0.6.2.
4. **2026-12-03 localization:**
   - `packages/core/src/shared/l10n.ts` (`t`, `mark`, `lookup`, `setMikeDownStrings`), the `strings` editor option, `@mikedown/core/locales/<locale>.json`, `src/l10nStrings.ts` (host reads the core bundle for `vscode.env.language` and injects it into the webview).
   - About 1,900 strings wrapped by area; the extractor rejects non-literal messages and `l10n.t` at module load.
   - Fixes found on the way: inline suggestions classify route errors by code (`AiError.unusable`), not by English sentence; the AI badge no longer cuts English prefixes off translated text; the Settings tab rail widens for long tab names.
   - `/iadev:localize` set up: `localization.json`, `localization-glossary.md` (never-translate list, a terms table per language), state and review sheets under `localization/`.
5. **Desktop 0.6.3:** Windows folders with the Read-only attribute no longer lock the file tree (#13).
6. **2026-12-09, Desktop 0.6.4 (Windows only):** print, Export to PDF and New Window no longer freeze the menus on Windows. Tag `desktop-v0.6.4` (annotated; earlier desktop tags are lightweight).

## What's Next

0. **Publish npm 0.5.0 (started 2026-12-11, for LymeStarter's Angular 22 upgrade, P3 of `~/git/lymestarter/planning/angular-22-upgrade-plan.md`).** Commit `2873728` "npm family 0.5.0: wider katex, mermaid and Angular peers" is on `develop` and pushed. It bumps all five npm packages to 0.5.0: core peers `katex >=0.16.47 <0.20.0` and `mermaid ^11.15.0 || ^12.4.0` (mermaid initialised with `layout: 'dagre', look: 'classic'` so diagrams look as on 11), Angular peers `<24.0.0`. Tests pass on both version sets; on this Mac `test:packages` 83/83 and the `release:npm` dry run lists all five at 0.5.0.
   - **Decide first: 0.5.0 also ships localization.** `develop` carries the unreleased localization work (16 core commits since 0.4.1: `setMikeDownStrings`, the `strings` option, `locales/*.json`, draft translations), and the 0.5.0 entry in `packages/core/CHANGELOG.md` only describes the peers. Recommended: add a localization bullet to that 0.5.0 entry (English with no bundle is unchanged, so it is safe to ship before the native review), commit, push. That settles item 1 below for npm. The alternative, a peers-only release off 0.4.1, needs a branch.
   - **Publish:** `npm whoami` (it returned 401 on this Mac on 2026-12-12, so `npm login` first), then `npm run release:npm -- --publish`. Core goes first, then angular, react, vue, web-component; each waits at "Press ENTER to open in the browser" for the passkey.
   - **Check:** `npm view @mikedown/core@0.5.0 peerDependencies` and `npm view @mikedown/angular@0.5.0 peerDependencies` (`@angular/core: '>=17.0.0 <24.0.0'`).
   - **Then tell LymeStarter:** its P3 milestone closes on the publish; M6 of the Angular plan takes `@mikedown/*` 0.5.0, `katex ^0.19.1`, `mermaid ^12.4.1`.
   - **Desktop:** bump `packages/desktop/package.json` `@mikedown/core` to `0.5.0` before the next Desktop release, or a Desktop build gets mermaid 12 with the old core.
   - **Bug found on the way (pre-existing, also on mermaid 11):** switching light to dark after a diagram has rendered leaves the diagram light, and sequence-diagram text goes nearly invisible. Likely cause: the widget decoration key (`mermaid|n|code`) ignores the theme, so `refreshMermaidTheme` never refills the widget. Loading in dark works. Screenshot on the iMac: `~/git/lymestarter/.orchestrator/angular-22-upgrade-plan/p3-screens/preexisting-bug-switch-to-dark-keeps-light-diagram.png`.
   - `website/developers-angular` still uses katex 0.16 / mermaid 11 (own lockfile); left alone.
1. **Tell Kevin 0.6.4 is out** (in-app update or the download page) and confirm print works for him.
2. **Decide how localization ships.** It adds public API to core (`setMikeDownStrings`, `strings`, `locales/*.json`, optional `AiError.unusable`), so it needs an npm minor (0.5.0, see item 0) and an extension minor. Add CHANGELOG entries (none written yet). It is already pushed.
3. **Look at it in VS Code first:** `npm run dev`, then relaunch the dev host with `--locale=de` (and `ja`). Check the Command Palette titles, Settings UI descriptions, notifications, the Settings modal's VS Code sections and the support card for clipped or odd text. Core demo: `npm run demo:core`, then `/demo/?lang=de&open=settings`.
4. **Native review:** send `localization/review/<locale>.csv` to a reviewer per language; they edit `translation` and set `status` to `reviewed`. Then `L review import <locale>` (dry run), `--write`, re-export, commit. Drafts stay needs review until then.
5. **English strings found wrong, not fixed** (changing one makes a new key; re-run `l10n:export` then `L update`): "1 words" (`src/statusBar.ts:42`), "1 output tokens" (`packages/core/src/ai/stats.ts:89`), "#this heading" fallback in the duplicate-heading warning, "connection failed. the server did not answer." (`ai-engine-form.ts`, lowercased by code), "This path {0}." glued to English reasons from `ai/schema.ts`.
6. **Not localized yet:** callout labels (Note, Tip… live in CSS, `styles/editor.css` `--mikedown-callout-label`), MikeDown Desktop (native menus, `consent.rs`), the website, the web component's CDN bundle (no way to pass strings), the docs coverage note (one string goes to model and user), text inserted into documents (month names, Mermaid starter).
7. **Glossary choices to confirm:** Spanish is Latin American (es-419) with usted; Chinese uses 你; French command titles read "MikeDown : …" (thin space before the colon); font preview pangrams were replaced with native ones.
8. **Carried over:**
   - Try the in-app update on Windows (Help > Check for Updates from 0.6.1 or earlier).
   - Site-only publish if wanted; next is `0.6.4-site.1`.
   - Bump the core pin downstream (LymeStarter, Quantico Creek) to 0.4.1.
   - `npm whoami` before `release:npm -- --publish` (token expired 2026-12-01).
   - Finish the RAG walk from 1.2 in `workspace-rag-hands-on.md`, both hosts; then tick M11, move `workspace-rag-plan.md` to `docs/`, fix the link in `docs/ai-writing-features-plan.md`, remove the RAG entry from `.orchestrator/active-sessions.json`.
   - Decisions for Mike: RAG (follow-ups see earlier turns? re-ask consent for base pages? health on add? Insert keeps cited images?) and ghost text (rebind Cmd+Alt+Space? keep strict choices? reject fim-only models at routing?).
   - Worktree cleanup: about 30 stale `agent-*` worktrees under `.claude/worktrees/`.
   - Older: T4 Desktop half of `ai-setup-privacy-polish-plan.md`; Q8; npm 2FA "disallow tokens"; re-encrypt the updater key; frontmatter YAML undo gap; blog posts; settings sync (`BACKLOG.md`).

## Planning Docs

- `workspace-rag-plan.md`: M11 (hands-on) open, walked through 1.1 only. `workspace-rag-hands-on.md` is the checklist.
- `ghost-text-plan.md`: M7 accepted 2026-11-06; three decisions open.
- `ai-setup-privacy-polish-plan.md`: T4 Desktop and Q8 open.
- `localization-glossary.md` is not a plan: it is the translators' glossary the localize skill reads. Localization has no planning doc; this file and `CLAUDE.md` (Localization) hold its state.
- `docs/README.md`: index of finished plans.

## Servers

- **VS Code dev host:** `npm run dev` (opens `test/workspace`). Add `--locale=de` to the `code` command to see a language.
- **Core demo:** `npm run demo:core` (port 5199); `?lang=fr|de|es|ja|zh-cn`, `&open=settings|slash`, `&find=1`. Vite does not watch `dist`, so restart it after rebuilding core.
- **Desktop dev:** `npm run dev` in `packages/desktop`. Quit the installed MikeDown first.
- **Site:** `npm run dev:site` (port 5180, base `/mikedown/`).
- **AI engines:** oMLX `http://127.0.0.1:8000/v1` (never print the key); LM Studio on `:1234`.
- **Production:** LymeDeploy project `mikedown-downloads`.

## Key File Paths

- `packages/core/src/shared/l10n.ts`: the l10n module (pure; also imported by the host as `@mikedown/core/shared/l10n`).
- `scripts/l10n-export.mjs`: the extractor (`--check`, `--lint`); `packages/core/scripts/build-l10n.mjs` copies bundles to `dist/locales/`.
- `src/l10nStrings.ts`: host side; the webview reads the `#mikedown-l10n` JSON block in `src/webview/editor-main.ts`.
- `package.nls*.json`, `l10n/bundle.l10n*.json`, `packages/core/l10n/bundle.l10n*.json`: source and locale files (`zh-cn` naming; `qps-ploc` is the pseudo-locale, kept out of the `.vsix`).
- `localization.json` (manifest, typography overrides), `localization-glossary.md`, `localization/state/`, `localization/review/`.
- Tests: `packages/core/test/l10n.test.ts` (module, extractor, bundles current), `*-l10n.test.ts` per area, `test/unit/l10nStrings.test.ts`.
- AI, RAG, ghost text paths: see `CLAUDE.md` (Webview section).

## Recent Git Log (`develop`, in sync with origin)

- `2873728` npm family 0.5.0: wider katex, mermaid and Angular peers
- `ad83b43` Refresh RESUME after Desktop 0.6.4
- `32f4506` MikeDown Desktop 0.6.4
- `1b42734` Desktop 0.6.4 release notes
- `185080e` Desktop: build print and new windows from async commands (sync window creation deadlocks the main thread on Windows)
- `e22b3d1` MikeDown Desktop 0.6.3
- `ed86fb8` Desktop 0.6.3 release notes
- `19a68fc` Desktop: stop treating Windows folders with the read-only attribute as locked (#13)
- `aea0b66` Make the Spanish translations Latin American (es-419)
- `eaf7830` Add draft French, German, Spanish, Japanese and Simplified Chinese translations

## Any Other Notes

- **Localize skill:** `L() { python3 -I ~/.claude/skills/iadev/skills/localize/scripts/localize.py "$@"; }`. After English changes: `npm run l10n:export`, commit, then `L update --work <scratch> [--prune]`, draft, `L check`, `L review export <locale>`. Fan-out: one agent per locale and surface, always `--surface` with `update`, each agent in its own scratch subfolder (two shared a helper script and overwrote each other once).
- **New strings:** follow `CLAUDE.md` > Localization. `l10n.t` needs a literal message and must not run at module load; `l10n:check` and a unit test fail otherwise.
- **Commits:** no AI attribution. A PreToolUse hook blocks commands containing the strings.
- **Workers:** small fixes by Sonnet subagents directly; orchestrators get a clipboard kickoff. Tell subagents not to spawn agents. For parallel agents in one tree, have each commit only its own paths (`git commit -- <paths>`).
- **Tests:** `npm run test:unit` exits 1 from 3 pre-existing jsdom `elementFromPoint` errors; judge by counts. Flaky: `ai-engineService.test.ts` "routes a request without a route through core". Run vitest from the repo root. Run `npm run build:core` before Desktop `tsc`.
- **Packaging check without a bump:** `vsce package --out <scratch>/x.vsix` (never `npm run vsix` for a check). The `.vsix` also carries `planning/` (3 files), which predates this work.
- **Release gotchas:** `npm publish` waits at "Press ENTER to open in the browser" per package (passkey; Mike runs it). A stale `packages/desktop/node_modules/@mikedown` fails `vsce package` with `ELSPROBLEMS`. Desktop: `release.sh patch --notes-file <it> --yes --publish`, stops after the Mac half (exit 10) until the bump is pushed, then `--no-bump`; tag `desktop-v<v>`.
- **Tauri on Windows:** any command that builds a window (`WebviewWindowBuilder`) must be `async`; a sync command runs on the main thread and deadlocks WebView2.
- **Windows test builds:** `deploy/remote-build-windows.sh --version <current> --dest <scratch>` builds a signed installer of HEAD on BEAST (commit must be pushed); scp it to `C:/Temp/` on BEAST (`michaeljoseph@192.168.50.39`) or DEVBOX1 (`michaeljoseph-work@192.168.50.42`). Windows-only release: `release.sh patch --windows-only --notes-file <it> --yes`, push, then `--no-bump --windows-only ... --publish`.
- Never run machine-wide `pkill`; kill by PID.
