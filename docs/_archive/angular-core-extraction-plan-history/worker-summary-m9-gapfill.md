# M9 gap-fill: lead notes editor feature flag

Start 18:47, end 18:49.

- **Flag:** `leadNotesEditor` (boolean) in the Angular environment files (`environment.ts`, `environment.api.ts`, `environment.development.ts`), the app's existing config pattern. `false` in all three.
- **Turn on:** set `leadNotesEditor: true` in the environment file used. No code change.
- **Behavior:** `lead-panel.component.html` renders the "Notes for our team" editor and hint only when the flag is on. Store field `customerNotes` and the MikeDown wrapper are untouched.
- **Docs:** one paragraph in the assistant app README (flag off because the API has no notes field yet).
- **Tests:** new `lead-panel.component.spec.ts` checks hidden when off, shown when on. `ng build` green, `test:ci` 45 of 45 pass.
- **Commit:** in quanticocreek on master (see status line for SHA). Not pushed.
- **Follow-up:** add the API field, then flip the flag.
