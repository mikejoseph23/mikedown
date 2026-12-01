# Worker summary: T3 wrapper tests

**Status:** Automated block complete. Hands-on pending (Mike). One commit on LymeStarter `develop`, not pushed: `f86e512`.

**Start / end:** 2026-10-22 18:30 / 2026-10-22 18:45 EDT.

## Per automated checkbox

- **Component spec.** writeValue renders an `h1` in `.mikedown-root` and emits no change (control stays pristine). A value written before the editor exists renders. Two quick edits emit exactly one change after 150 ms, none before. Disabling the control makes the editor non-editable, adds `lyme-md--disabled` and sets `inert` on the frame; enabling reverses it. Destroying the fixture removes the editor DOM and leaves no `window` listener (spy on add/remove, matched by type and function). Image paste with no `imageUpload` leaves the markdown unchanged and adds no `img`. With `imageUpload`, the returned `src` appears in the markdown and the control value.
- **FormGroup + `Validators.required`.** Empty is invalid, typed text is valid and dirty, `reset()` gives empty, pristine, invalid again.
- **ngModel (extra, M0 decision).** An edit updates the bound model; changing the model re-renders the editor.
- **`ng test --watch=false`.** Green.

## Test counts

| | Specs |
| --- | --- |
| Before | 549 pass |
| After | 558 pass (9 new) |

## Files

- /Users/michaeljosephwork/git/lymestarter/ng-app/src/app/lymestack-shared/mikedown/mikedown-editor.component.spec.ts

## Issues

- "Toolbar inert" is asserted through the frame's `inert` attribute and the disabled class, since the core does not disable toolbar buttons itself (known from M5).
- The LymeStarter `CLAUDE.md` does not name an API start command or a dev admin account. `/dev` has no guard, so no login is needed for the demo, but the shell fetches `http://localhost:5218/AppConfig`. Start the API however you normally do for LymeStarter (`WebApi/WebApi`, `dotnet run`). Port 5218 was held by another repo's API during M5.
- Specs ran with `--browsers=ChromeHeadless`.

## Review materials

Spec: /Users/michaeljosephwork/git/lymestarter/ng-app/src/app/lymestack-shared/mikedown/mikedown-editor.component.spec.ts

```bash
cd ~/git/lymestarter/ng-app && npm start
```

API: run the LymeStarter WebApi so `http://localhost:5218/AppConfig` answers. No login needed for `/dev`.

URL: http://localhost:4200/dev/markdown-editor (or `/dev`, "Markdown Editor" card). Click path:

1. Type in Notes and watch the `<pre>` update.
2. Click Reset, then Load sample. Dirty stays false.
3. Click Disable. The editor greys out and becomes inert. Enable again.
4. Switch skin and light/dark from the top bar; the editor should recolor.
5. Judge the fit next to the `.form-control` title input.
