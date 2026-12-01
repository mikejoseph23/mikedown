# Worker summary: M9 Assistant app integration

**Status:** Complete. Two commits on Quantico Creek `master`, not pushed. `ng build` green, `ng test` 43 of 43 pass (includes the copied wrapper spec).

**Start / end:** 2026-10-22 18:33 / 2026-10-22 18:45 EDT.

## Commits (`~/git/quanticocreek`, `master`)

| SHA | Step |
| --- | --- |
| `7da3600` | Wrapper copy, vendored tarball, peers, theme mapping, budget bump |
| `ec6eb5e` | "Notes for our team" editor in the lead panel |

## Per checkbox

- **Copy and install.** `lymestack-shared/mikedown/` at LymeStarter `f86e512` copied to `src/app/shared/mikedown/` (component, host, barrel, README, spec, scss) with an origin header comment on each TS file. Tarball vendored at `vendor/mikedown-core-0.1.0-rc.1.tgz` as a `file:` dependency. Peers (CodeMirror, TipTap, lowlight, mermaid, katex) use the exact ranges from LymeStarter's `ng-app/package.json`; `tiptap-markdown` comes in as the core's own dependency. Only `_mikedown-theme.scss` was rewritten: it maps `--mikedown-*` onto the assistant palette in `styles.scss`, which already flips on `prefers-color-scheme`. It also aliases the few `--ls-*` tokens the unchanged component scss reads, so that file stays identical to its origin. Loaded with `@use` at the top of `styles.scss`.
- **Field.** `marked` is only used to render assistant replies, so there was no editable markdown field. The only free-text, never-edited field in the model is `LeadDraft.notes`, so I added a "Notes for our team" editor to the lead panel (shown once a chat has started and before it is confirmed), bound with `ngModel` to a new `ChatStore.customerNotes` signal. It is persisted in the tab's session storage with the rest of the chat snapshot and cleared on reset. `hostOwnsShortcuts: false` (component default), images unresolved (no URL base, no upload).
- **Build and hands-on.** See below.

## Verification

- `ng build`: success. Initial bundle 574.8 kB raw (136 kB transfer), up from the global core CSS (about 143 kB raw, including KaTeX). The editor itself is a lazy chunk through `@defer (on idle)`. I raised the initial budget warning from 450 kB to 600 kB in `angular.json`; the error limit stays 700 kB. Only the known mermaid/nspell CommonJS notices remain.
- Hands-on, headless Chrome against `ng serve` with the mock API: sent a chat message, the editor mounted, typed a heading, bold text and a formula, blurred, the markdown landed in session storage, reload restored the rendered heading and bold. Dark mode (OS scheme) gives the dark surface. No console errors. Not exercised: the real API (notes are not sent anywhere yet), mobile layout, image paste.

## Issues and follow-ups

- **Notes are not sent to the server.** `submitLead` posts only the conversation id and the API has no field for visitor notes. Wiring it needs a backend change (and likely the M10 bot protections in mind). The UI hint says so only indirectly ("Saved in this browser tab"); decide whether to hide the editor until the API supports it.
- **Editor body font.** Content renders in the core's sans (Arial-like), not Montserrat; the UI font token is mapped, the content font token is not.
- **Core CSS is global** (about 143 kB raw). Loading it only with the editor would need a core or wrapper change.
- Same core follow-ups as M5: 1 MB of lowlight grammars in the lazy chunk, Mermaid does not switch theme live.

## Files

- /Users/michaeljosephwork/git/quanticocreek/quantico-creek-assistant-app/package.json, package-lock.json, angular.json
- /Users/michaeljosephwork/git/quanticocreek/quantico-creek-assistant-app/vendor/mikedown-core-0.1.0-rc.1.tgz
- /Users/michaeljosephwork/git/quanticocreek/quantico-creek-assistant-app/src/styles.scss
- /Users/michaeljosephwork/git/quanticocreek/quantico-creek-assistant-app/src/app/shared/mikedown/ (8 files)
- /Users/michaeljosephwork/git/quanticocreek/quantico-creek-assistant-app/src/app/chat/chat.store.ts, lead-panel.component.{ts,html,scss}

## Review Materials

- Start: `cd ~/git/quanticocreek/quantico-creek-assistant-app && npm start` (mock API, no login)
- URL: http://localhost:4200/
- Click path: send any message in the chat, then look in the right panel (or the "Your order request" bar on phones) for "Notes for our team". Type markdown, click elsewhere, reload the tab: the notes return. Switch the OS to dark mode to check the theme.
