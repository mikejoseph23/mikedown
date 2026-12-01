# Worker Summary: M0 — Decisions and compatibility spike

**Status:** Completed (gate open: Mike must approve `core-extraction-decisions.md` before M1)

**Start:** 2026-10-22 14:50  **End:** 2026-10-22 15:00

## Work completed

- **Package name:** `@mikedown/core` scope is free (404 on package, "Scope not found" on org). Publish public under a new `mikedown` npm org. Mike must `npm login` and create the org before M4. Fallback (npm pack tarballs on the Storage share) recorded.
- **Angular 14 / TS 4.7 spike:** compatible with `skipLibCheck`. Build and headless-Chrome runtime both pass. Two TS 5-syntax parse errors that `skipLibCheck` does not suppress: fresh `@types/node` 26 (via rxjs, not MikeDown; Quantico pins 18.19.130) and `@types/d3-dispatch` 3.0.7 (via mermaid types). Avoided if the core's public `.d.ts` never imports mermaid/nspell/katex types.
- **Angular 19 spike:** builds clean with no pins. Initial bundle +0.55 kB transfer; lazy route chunk 1.88 MB raw / 464 kB transfer. Runtime load blocked by the LymeStack shell needing its API.
- **Build tool:** tsup. TipTap/CodeMirror/lowlight peers; mermaid/katex optional peers via dynamic import; tiptap-markdown a plain dependency, not bundled (both spikes resolved its ES build via its exports map with no alias). Exports map recorded.
- **Feature split:** full host↔webview message table with dispositions (both directions, cross-checked against call sites and both switches).
- **Settings ownership:** table of every `mikedown.*` setting, core vs VS Code only; modal design via `extraSettingsSections`.
- **Quantico Creek target:** KB article editor (`/admin/knowledge-base/edit/:id`), uses `ngModel`.

## Files modified

- `core-extraction-decisions.md` (new)
- `angular-core-extraction-plan.md` (M0 tracker row, one Progress Log entry)
- this summary

No extension code changed.

## Test status

n/a for M0. `npm run compile` passes (run before the commit).

## Issues or blockers

None blocking. Found along the way:

- Host posts `setReadOnly` but the webview never handles it (dead send).
- Host switch has dead cases `printReady`, `copyRichText`, `showDiff` (never sent by the webview).
- Content width is sent in `saveSettings` but never persisted (no `mikedown.contentWidth` setting).

## Notes for orchestrator

- Plan deviations to decide: tiptap-markdown not bundled (plan suggested bundling); handle and host interfaces grow beyond the plan's sketch (listed in section 5 of the decisions file); M6 targets an `ngModel` screen, so T3 should add an `ngModel` spec.
- M6 needs Node 18 (Volta) for the Angular 14 CLI.
- VS Code webview must keep Mermaid in one chunk once the core uses dynamic `import()` (CSP).

## Review Materials

- `~/git/mikedown/core-extraction-decisions.md`
- Angular 14 spike: `/private/tmp/claude-503/-Users-michaeljosephwork-git-mikedown/ed16b267-e627-406a-8c11-a6c3c7d23644/scratchpad/ng14/spike/` (logs `build-1-as-is.log` … `build-6-lazy-mermaid.log`, runtime dump `/private/tmp/claude-503/-Users-michaeljosephwork-git-mikedown/ed16b267-e627-406a-8c11-a6c3c7d23644/scratchpad/ng14/runtime-dom.html`)
- Angular 19 spike: `/private/tmp/claude-503/-Users-michaeljosephwork-git-mikedown/ed16b267-e627-406a-8c11-a6c3c7d23644/scratchpad/ng19/ng-app/` (branch `spike-mikedown`; logs `build-1-baseline.log`, `build-2-spike.log`)
