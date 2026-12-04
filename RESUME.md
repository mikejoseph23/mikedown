# MikeDown — Resume Prompt

## Project Overview

MikeDown is a WYSIWYG markdown editor (TipTap/ProseMirror) in an npm workspace. One editor core, `packages/core` (`@mikedown/core`), ships through:

- the VS Code extension (`src/`, thin shell `src/webview/editor-main.ts`);
- **MikeDown Desktop**, Tauri 2 at `packages/desktop/`;
- the npm family `@mikedown/core`, `web-component`, `react`, `vue`, `angular` (lockstep versions, independent of the extension's 2.x);
- the website `website/` (https://www.iadev.net/mikedown/).

See `CLAUDE.md` for critical constraints (never mutate `editor.view.dom` outside a PM transaction; the three-place Settings rule; the `tiptap-markdown` ES alias; the lazy AI chunk; the new **Localization** section) and the release steps.

## Current Status

**Localization built on 2026-12-03, committed on `develop`, not pushed, not released.** 19 commits, `20b0d56` to `eaf7830`. Released versions are unchanged: extension 2.18.1, npm family 0.4.1, Desktop 0.6.2.

- **Plumbing:** every user-visible string goes through `l10n.t('…')` (core, webview shell) or `vscode.l10n.t` (host), English text as the key. `npm run l10n:export` writes `l10n/bundle.l10n.json` (214 strings) and `packages/core/l10n/bundle.l10n.json` (1,553). Contributions are `%key%` in `package.nls.json` (151).
- **Translations:** fr, de, es, ja, zh-Hans, 1,918 keys each, all **drafts marked needs review**. `L check` is clean; nothing rejected.
- **Checks:** unit 236 files pass (same 3 known jsdom errors), edge, `test:packages` (83), lint, both typechecks. English screenshots of the core demo are pixel-identical before and after. German, French and Japanese were looked at in the core demo only; **a VS Code dev host with `--locale=de` was not tried.**
- English with no bundle is unchanged, so this is safe to ship before the review.

## What's Done

1. **2026-11-05/06:** AI Activity panel, documentation bases (chat), inline suggestions; released npm 0.4.0, Desktop 0.6.0, extension 2.18.0.
2. **2026-11-14:** Desktop 0.6.1 (native print and PDF on macOS).
3. **2026-12-01 hotfix:** table-cell copy fix; extension 2.18.1, npm 0.4.1, Desktop 0.6.2.
4. **2026-12-03 localization:**
   - `packages/core/src/shared/l10n.ts` (`t`, `mark`, `lookup`, `setMikeDownStrings`), the `strings` editor option, `@mikedown/core/locales/<locale>.json`, `src/l10nStrings.ts` (host reads the core bundle for `vscode.env.language` and injects it into the webview).
   - About 1,900 strings wrapped by area; the extractor rejects non-literal messages and `l10n.t` at module load.
   - Fixes found on the way: inline suggestions classify route errors by code (`AiError.unusable`), not by English sentence; the AI badge no longer cuts English prefixes off translated text; the Settings tab rail widens for long tab names.
   - `/iadev:localize` set up: `localization.json`, `localization-glossary.md` (never-translate list, a terms table per language), state and review sheets under `localization/`.

## What's Next

1. **Decide how localization ships.** It adds public API to core (`setMikeDownStrings`, `strings`, `locales/*.json`, optional `AiError.unusable`), so it needs an npm minor (0.5.0) and an extension minor. Add CHANGELOG entries (none written yet). Push `develop` when ready.
2. **Look at it in VS Code first:** `npm run dev`, then relaunch the dev host with `--locale=de` (and `ja`). Check the Command Palette titles, Settings UI descriptions, notifications, the Settings modal's VS Code sections and the support card for clipped or odd text. Core demo: `npm run demo:core`, then `/demo/?lang=de&open=settings`.
3. **Native review:** send `localization/review/<locale>.csv` to a reviewer per language; they edit `translation` and set `status` to `reviewed`. Then `L review import <locale>` (dry run), `--write`, re-export, commit. Drafts stay needs review until then.
4. **English strings found wrong, not fixed** (changing one makes a new key; re-run `l10n:export` then `L update`): "1 words" (`src/statusBar.ts:42`), "1 output tokens" (`packages/core/src/ai/stats.ts:89`), "#this heading" fallback in the duplicate-heading warning, "connection failed. the server did not answer." (`ai-engine-form.ts`, lowercased by code), "This path {0}." glued to English reasons from `ai/schema.ts`.
5. **Not localized yet:** callout labels (Note, Tip… live in CSS, `styles/editor.css` `--mikedown-callout-label`), MikeDown Desktop (native menus, `consent.rs`), the website, the web component's CDN bundle (no way to pass strings), the docs coverage note (one string goes to model and user), text inserted into documents (month names, Mermaid starter).
6. **Glossary choices to confirm:** Spanish uses usted; Chinese uses 你; French command titles read "MikeDown : …" (thin space before the colon); font preview pangrams were replaced with native ones.
7. **Carried over:**
   - Try the in-app update on Windows (Help > Check for Updates from 0.6.1 or earlier).
   - Site-only publish if wanted; next is `0.6.2-site.1`.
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

## Recent Git Log (`develop`)

- `eaf7830` Add draft French, German, Spanish, Japanese and Simplified Chinese translations
- `0192d27` Let the Settings tab rail widen for longer tab names, and other localization fixes
- `9f3d02a` Test the extension's language bundle loader
- `61d70fc` Document the localization rules and the core's Languages option
- `deb1e1f` Export the English string bundles and stop parsing translated AI text
- `6b4e6e9` Classify inline suggestion errors by the router's code, not its sentence
- `006d64a` Add the localization plumbing for the extension and the editor core
- `20b0d56` Move the extension's contributed strings into package.nls.json

## Any Other Notes

- **Localize skill:** `L() { python3 -I ~/.claude/skills/iadev/skills/localize/scripts/localize.py "$@"; }`. After English changes: `npm run l10n:export`, commit, then `L update --work <scratch> [--prune]`, draft, `L check`, `L review export <locale>`. Fan-out: one agent per locale and surface, always `--surface` with `update`, each agent in its own scratch subfolder (two shared a helper script and overwrote each other once).
- **New strings:** follow `CLAUDE.md` > Localization. `l10n.t` needs a literal message and must not run at module load; `l10n:check` and a unit test fail otherwise.
- **Commits:** no AI attribution. A PreToolUse hook blocks commands containing the strings.
- **Workers:** small fixes by Sonnet subagents directly; orchestrators get a clipboard kickoff. Tell subagents not to spawn agents. For parallel agents in one tree, have each commit only its own paths (`git commit -- <paths>`).
- **Tests:** `npm run test:unit` exits 1 from 3 pre-existing jsdom `elementFromPoint` errors; judge by counts. Flaky: `ai-engineService.test.ts` "routes a request without a route through core". Run vitest from the repo root. Run `npm run build:core` before Desktop `tsc`.
- **Packaging check without a bump:** `vsce package --out <scratch>/x.vsix` (never `npm run vsix` for a check). The `.vsix` also carries `planning/` (3 files), which predates this work.
- **Release gotchas:** `npm publish` waits at "Press ENTER to open in the browser" per package (passkey; Mike runs it). A stale `packages/desktop/node_modules/@mikedown` fails `vsce package` with `ELSPROBLEMS`. Desktop: `release.sh patch --notes-file <it> --yes --publish`, stops after the Mac half (exit 10) until the bump is pushed, then `--no-bump`; tag `desktop-v<v>`.
- Never run machine-wide `pkill`; kill by PID.
