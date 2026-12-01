# M6 Docs and release notes: worker summary

**Status:** Completed (privacy.ts left unchanged, see below)
**Commit:** 20f1dbc on `ai-activity-panel` (not pushed)
**Start:** 13:06 EST, 2026-11-05. **End:** 13:07 EST, 2026-11-05.

## Work completed

- README.md, "AI Writing Help" section, after the MikeDown Desktop bullet: "- **AI Activity (experimental, off by default):** turn on `mikedown.ai.activityPanel` and open **AI Activity…** from the AI toolbar menu or the AI tab of Settings to see each AI request of this session, with the exact messages sent and the raw response. It is kept in memory only, can be copied or saved to a text file, and is cleared when you turn the setting off."
- website/vscode/index.html, AI list item (before the setup paragraph): `<p>Experimental AI Activity panel (setting <code>mikedown.ai.activityPanel</code>): lists each AI request of this session with the exact messages sent and the raw response. It stays in memory, and turning the setting off clears it.</p>`. No images added.
- packages/core/src/ai/privacy.ts: no change. No user-facing privacy line points people to where to look for what was sent; `aiConsentStepNote` only says whether the host asks for consent. Consent text untouched. No privacy tests were run because the file was not changed.
- docs/ai-writing-features-plan.md, Follow-ups: items 11 (redact secrets in the AI Activity panel) and 12 ("Report a problem" export for one AI request, depends on 11), numbered after item 10.
- BACKLOG.md, Features: two bullets with `_From the 2026-11-05 session._` tags, for redaction and the per-request problem export. No transparency item already existed, so none was removed.
- CHANGELOG.md, `## [Unreleased]`, new `### Added` with one entry for the AI Activity panel.
- packages/desktop/deploy/release-notes/0.6.0.md (new file): one bullet in the 0.5.0.md format. No version bumped.

## Files modified

- README.md
- website/vscode/index.html
- docs/ai-writing-features-plan.md
- BACKLOG.md
- CHANGELOG.md
- packages/desktop/deploy/release-notes/0.6.0.md (new)

## Test status

Not run. Only docs changed, and privacy.ts was not touched. The uncommitted `ai-activity-panel-plan.md` was left alone.

## Issues or blockers

None.

Review Materials: none
