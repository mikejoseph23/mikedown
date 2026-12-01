# Worker summary: AI prompt editor WYSIWYG gap-fill

## Status
Complete. Committed on `master` in quantico-creek-angular-app (not pushed).

## Work completed
- `ai-prompt-form.component.html`: textarea replaced by `<lyme-markdown-editor>` (`name="promptText"`, `required`, `[(ngModel)]`, `(ngModelChange)`). Preview column removed; editor column is `col-md-10`. Token warning/info blocks kept above the editor. Label click focuses the editor.
- `ai-prompts.module.ts`: imports `MikeDownModule`.
- Dead CSS removed (`markdown`, `.prompt-textarea`, `.preview-area`, `.preview-label`, `.preview-card`); added `.prompt-editor`.
- `MarkdownModule` left alone: the ai module never imported it directly (it comes from SharedModule, used elsewhere). Nothing to remove.
- Token round-trip finding: tokens are `[Name]` (see `PromptTokenReplacer`). The editor's markdown serializer escapes literal brackets, so `[PalletCharge]` came back as `\[PalletCharge\]` after any edit. That would break runtime replacement and token validation.
- Fix at wrapper level: new `@Input() preserveBrackets` (default false) on `MikeDownEditorComponent`, plus exported `unescapeBrackets()`. When true, `\[` and `\]` outside fenced code and inline code are written back as `[` and `]` in the value sent to the form (and in the writeValue comparison). The AI prompt form sets it. Token syntax unchanged.
- Required validator: emptied editor emits `''` (verified), form goes invalid with `required`.

## Files modified
- src/app/admin/ai/ai-prompts/ai-prompt-form/ai-prompt-form.component.{html,scss,spec.ts} (spec new)
- src/app/admin/ai/ai-prompts/ai-prompts.module.ts
- src/app/shared/mikedown/mikedown-editor.component.ts, mikedown-editor.component.spec.ts

## Test status
`ng test`: 124 of 124 pass. `ng build` green (pre-existing budget warnings only). eslint clean on touched folders.

## Issues
- The QC wrapper now differs from the LymeStarter original (`Copied from ... @ f86e512`). Orchestrator may want `preserveBrackets` upstreamed to the LymeStarter wrapper.
- Trade-off: a hand-typed plain-text `[text](url)` would reload as a link. Acceptable for prompts.
- The core logs "serialization round-trip mismatch, using original as baseline" for bracket-heavy text. Harmless: the loaded value stays the original until edited.
- Pre-existing uncommitted `src/main.ts` change (config URL) was left out of the commit.

## Notes for orchestrator
- Opening a prompt with tokens and not editing it leaves the stored text untouched. Editing re-serializes the whole text (blank-line and list formatting may normalize).

## Start/End time
Start 2026-10-22 19:20, end 2026-10-22 19:30 (approx).

## Review Materials
`http://localhost:4200/admin/ai/ai-prompts/edit/1` (app on 4200, API on 5117). Open a prompt containing `[PalletCharge]`-style tokens, type a character, and confirm the "Tokens in use" chips still list them and the saved text has no backslashes.
