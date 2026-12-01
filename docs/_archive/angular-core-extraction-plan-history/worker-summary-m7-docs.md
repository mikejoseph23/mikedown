# Worker Summary: M7 part 1 (release wiring and docs)

## Status

Complete for the MikeDown repo items. LymeStarter and Quantico Creek version bumps are not part of this worker. Publish was not run.

## Items

- **vsix and release:core.** `npm run vsix` now patch-bumps, runs `scripts/sync-core-version.js` (sets `packages/core` to the root version), `build:core`, `package`, `vsce package`. New `npm run release:core` runs `scripts/release-core.sh`: builds, then publishes with `--access public` (plus `--tag rc` for prerelease versions) if `npm whoami` works, otherwise packs to `/Volumes/Storage/LymeStack/packages/npm/`, falling back to `.orchestrator/angular-core-extraction-plan/artifacts/`, and prints which. Order documented in `CLAUDE.md` ("Releasing": core first, then vsix). Scripts were syntax-checked only, not executed, so no version changed and nothing was packed or published.
- **CHANGELOG.** `[Unreleased]` has a Fixed entry for the callout duplication (f1befc5, affects 2.14.2) and an Internal entry for the `@mikedown/core` package (no VS Code change).
- **RESUME.md and BACKLOG.md.** Updated status, next steps, key paths. BACKLOG has a new "Core extraction follow-ups" section: M8/M9, 2.14.3, React wrapper, separate dictionaries package, content width not persisted by VS Code, module singletons across two editors, fixed overlays under transformed ancestors.
- **Final test run.** All green.

## Test counts

| Check | Result |
| --- | --- |
| compile | green |
| test:unit | 933 passed, 2 todo |
| test:edge | 22 |
| test:integration | 47 |
| test:core-package | 7 |
| lint | 0 errors (1062 warnings) |

## Files modified

`package.json`, `scripts/sync-core-version.js` (new), `scripts/release-core.sh` (new), `CLAUDE.md`, `CHANGELOG.md`, `RESUME.md`, `BACKLOG.md`.

## For the orchestrator to decide

- Syncing core to the root version means the first `npm run vsix` moves core from `0.1.0-rc.1` to `2.14.3`, a stable version that publishes to `latest` and skips the rc tag. Say so if the rc line should be kept instead.
- The backlog wording for "content width not persisted by VS Code" is taken from the task text; I did not investigate the cause.
- The share was not writable from agent sessions earlier (M4); the script falls back automatically.

## Start and end time

2026-10-22 about 18:05 to 18:20 (local).

## Review Materials

- /Users/michaeljosephwork/git/mikedown/CHANGELOG.md
- /Users/michaeljosephwork/git/mikedown/RESUME.md
- /Users/michaeljosephwork/git/mikedown/BACKLOG.md
