# MikeDown Backlog

Ideas and feature requests for future versions. Not a roadmap — just a parking lot. Pull from here when planning a release.

## Features

- **Desktop site redesign (do soon).** AI section, full feature tour and a where-is-each-feature comparison chart. Plan: `docs/_archive/desktop-site-redesign-plan.md`. Ships as a site-only release after Desktop 0.4.0. _From the 2026-10-30 session._
- **Review the local AI blog post before linking it.** "Your own computer can run AI" is drafted at `website/blog/local-ai/` (blog index at `website/blog/`). It isn't linked from the footer or any page yet. Mike may edit it or split it into a few posts. Check the claims not backed by the code: "using it for months," the speed wording, 30B vs 8B, the LM Studio/Ollama steps, and the 4-bit download size. Then add the footer link back (`website/shared/partials.js` `renderFooter`, then `npm run sync:shell -w website`). The site-only pack still uploads `blog/`, so the page is reachable by URL. _From the 2026-10-30 session._
- **Blog post: "Why Markdown? Why MikeDown?"** Start with an interview with Mike (one question at a time), then write the post. Why Markdown:
  - it's the de facto language for talking to AI
  - it reads fine in any plain text editor
  - it's lighter on tokens than Word, HTML or other markup
  - it's a standard many tools read (MikeDown among them)

  Why MikeDown:
  - free and open source, where much of the competition isn't
  - possibly that a major competitor is a Chinese entity, a concern for sensitive documents (Mike is undecided whether to mention it; check the facts first)
  - anything else the interview turns up

  Touch on local AI and link the local AI post. _From the 2026-10-30 session._
- **Definition lists** — `term\n: definition` (pandoc / PHP Markdown Extra).
- **Custom containers** — `:::note ... :::` style (VuePress / MkDocs).
- **Image captions** — render alt text or title as a `<figcaption>` under images.
- **PDF export bookmarks** (#11). Exported PDFs should carry a bookmark outline from the headings. Export goes through Chromium print today, which doesn't reliably emit an outline, so this likely means post-processing the PDF or generating it ourselves.
- **Inline footnotes** — the `^[text]` form (reference footnotes shipped in 2.14.0).
- **PlantUML / D2 diagram** support (less common than Mermaid).
- **AI Recipes (user-defined prompt templates).** Let users define a recipe that takes a kind of document, asks the model for a specific structure back, and runs a follow-up action. A recipe is a markdown file with frontmatter (name, document-type hint, prompt, output template as headings or a JSON shape), stored per user or per workspace (e.g. `.mikedown/recipes/*.md`). Run it from the AI menu or `/recipe` through the existing router and `documentBudget`. Follow-up actions come from a fixed list only: insert at cursor, replace selection or document, append a section, set frontmatter properties, save as a new file (no shell, no URLs). A workspace recipe can only change the prompt, never the endpoint, and may need a first-run confirmation. Ship a few built-ins (meeting notes to action items, bug report triage) as examples. Properties Suggest (`ai/json.ts` plus apply chips) is the existing pattern to generalize. _From the 2026-10-29 session._
- **Redact secrets in the AI Activity panel.** The panel shows the exact messages and raw responses of each AI request, unredacted. API keys never appear in them today, but a redaction pass (keys, tokens and user-defined patterns) is needed before the panel's output is shared or saved in a bug report. _From the 2026-11-05 session._
- **"Report a problem" export for one AI request.** A per-request action in the AI Activity panel that bundles the engine, model, settings and messages into a file to attach to an issue. Depends on the redaction item above. _From the 2026-11-05 session._
- **Sync settings across machines.** Let a user sync MikeDown settings (engines, documentation bases, preferences) to a location they choose: a local or NAS folder, Dropbox, Google Drive, GitHub. Mainly for user-level settings that don't travel with a repo, such as documentation bases. API keys never sync; they stay in each machine's secure storage. Folder paths may differ per machine, so bases need a way to remap them. _From the 2026-11-05 session._
- **Spell check toolbar toggle, and on by default for new users.** A toggle button for spell check, hidden by default and addable through Customize Toolbar. Also turn spell check on by default for new users. `mikedown.spellCheck.enabled` defaults to `false` today; just flipping that default also turns it on for existing users who never set it, so decide whether that's acceptable or whether only fresh installs get it. _From the 2026-11-06 session._

## Polish

- **Buy Me A Coffee link in Settings → About tab.** Needs a final BMAC URL. The About tab (`src/webview/vsCodeSettingsSections.ts`, copy in `src/supportCopy.ts`) already has GitHub / changelog / issue links — add a BMAC link there once the URL exists.
- **Support card photo avatar.** Replace the "M" initial in the "A note from Mike" support card's avatar slot with a small photo of Mike. Needs an image asset shipped in the bundle (webview `localResourceRoots`, `asWebviewUri`) and a CSP check that `img-src` allows `${webview.cspSource}`. No card redesign needed — the slot is already built for it (`avatar: { kind: 'image', src, alt }` in `src/webview/supportCard.ts`). _From the review appeal follow-ups, 2026-09-26._
- **Review appeal: 30/60 day measurement check-in.** Re-run `npx @vscode/vsce show interapp.mikedown-editor` and record installs, rating, and review count here. Baseline at 2.11.0 release (2026-09-26): 391 installs, 5 reviews, 5.00 rating, 982 lifetime downloads.
  - [x] 30 days (checked 2026-10-28): 448 installs, 6 reviews, 5.00 rating.
  - [ ] 60 days after the 2.11.0 release (2026-11-25)
- **Webview type-safety warnings.** ~945 `no-unsafe-*` / `no-explicit-any` warnings, downgraded from errors in 2.11.0.

## Core extraction follow-ups

- **M8 hands-on** of `docs/angular-core-extraction-plan.md`: Quantico Creek image upload is code-complete, hands-on pass pending.
- **Bot protection for Quantico Creek's AI endpoints** (M10 of `docs/angular-core-extraction-plan.md`, not started). Rate limiting per user or IP with a clear 429, a CAPTCHA (Turnstile or hCaptcha) on anonymous entry points, a daily usage cap with logging, and the Angular assistant app handling the challenge and 429s. Work lives in the Quantico Creek repo.
- **Publish dictionaries separately** (e.g. `@mikedown/dictionaries`) instead of copying them into core `dist`.
- **Content width setting is not persisted by VS Code** (setting round-trip gap in the host).
- **Shared module singletons across two editors**: the portal mirrors the last-focused editor and the Mermaid theme init is global, and turning `math` off in one editor's `features` turns KaTeX off for every editor on the page.
- **Fixed-position overlays under transformed ancestors** misplace when a host wraps the editor in a CSS transform.

## npm packages and wrappers follow-ups

Deferred in `docs/wrappers-decisions.md` (M0 of `docs/wrappers-npm-plan.md`).

- **Provenance via npm trusted publishing.** Publish from GitHub Actions with OIDC (`id-token: write`, npm CLI 11.5.1+, 11.21+ to move dist-tags) so every package gets a provenance statement. Builds on the M1 `ci.yml`; local publishes cannot attest.
- **Trim the CDN bundle's code languages.** lowlight `common` instead of `all` cuts the standalone bundle from about 757 to 511 kB gzipped. Needs a core `codeLanguages` option so the language picker lists the same set.
- **Typedoc API reference** for core and the wrappers, generated from the `.d.ts` and linked from the Developers hub.
- **Blazor wrapper.** The web component already works in Razor pages; a typed Blazor component with `@bind-Value` would be the wrapper.
- **Svelte wrapper** (M10, deferred). The web component covers Svelte.
- **Solid and Preact wrappers.** Covered for now by the web component (Solid) and `preact/compat` with `@mikedown/react`.
- **`@mikedown/core/styles-base.css`** (no KaTeX `@import`), only needed if `katex` ever goes back to an optional peer.
- **Ship the AI stylesheets as a separate export.** `ai.css` and `ai-rewrite.css` (about 130 kB raw) are bundled into the styles every host loads, so a host without AI pays for them. Export them on their own (for example `@mikedown/core/ai.css`) so only a host that uses the AI features loads them. LymeStarter waits on this to put its production initial bundle budget back from 1.75MB to 1.5MB (decided 2026-12-16).

## Dependency advisories follow-ups

From the 2026-12-16 npm audit cleanup (0 critical, 0 high in every lock file). What is left, and the pins to remove later:

- **Move core to prosemirror-markdown's new inline serializer.** Since 0.5.1 core serializes with its own copy of prosemirror-markdown 1.14.0's `MarkdownSerializerState` plus tiptap-markdown's subclass (`packages/core/src/markdownSerializerState.ts`), so output no longer depends on the version an app resolves (1.14.1+ buffers inline text in `inlineContext`, drops `atBlank`, `last` and `atBlockStart`, and flushes a blank line for an empty inline block). The copy does not get upstream's later serializer fixes (emphasis flanking, inserted spaces). To drop it: make `markdownText.ts` (reads `atBlockStart`) and `table-align.ts` (rewrites `out` per cell) work with the buffered inline context, check tiptap-markdown's `trimInline` subclass (it records `out` offsets, which 1.14.1+ no longer moves during inline rendering), skip empty trailing paragraphs, then switch `StableMarkdown` back to `Markdown` and run `test:unit` on the newest prosemirror-markdown.
- **ESLint 8 chain, moderate** (`eslint` 8.57, `file-entry-cache`, `flat-cache`, `rimraf` 3, `glob` 7, `minimatch` 3: minimatch globparts DoS and escape advisories, glob ignore-pattern advisories). Fixed only by ESLint 9 or 10, which needs a flat config. Dev only. Migrate `.eslintrc.json` to `eslint.config.mjs` with typescript-eslint 8 and ESLint 10.
- **typescript-eslint 8 rules downgraded to warnings.** The 6 to 8 bump brought new rules and stricter checks: `only-throw-error`, `prefer-promise-reject-errors`, `no-unused-expressions`, `no-unnecessary-type-assertion`, `no-base-to-string`, `await-thenable` are `warn` in `.eslintrc.json`, and `no-unused-vars` keeps `caughtErrors: none` (the v6 default). About 80 findings; fix them and put the rules back to their defaults.
- **`@vue/test-utils` chain, moderate** (`js-beautify` 2.0.3 pulls `glob` 13 and `editorconfig` 3 with `minimatch` 10). Dev only (`packages/vue` tests). No `js-beautify` release fixes it yet, and root `overrides` did not reach the workspace subtree with npm 11.6.1. Goes away with a `js-beautify` release on `glob` 14.0.6+ and `editorconfig` 4.
- **Root `overrides` for `@vscode/test-cli`** (`glob` `^15.0.5`, `minimatch` `^11.0.13`). test-cli 0.0.16, mocha 12 and c8 11 still ask for `glob` 13 and `minimatch` 10 (moderate advisories). Remove once test-cli depends on fixed versions.
- **`@mikedown/angular` now compiles with Angular 22** (was 17, which has no fixed 17.x for its advisories). Partial declarations still need only 16.1, and the `angular-17`, `angular-19` and `angular-latest` consumer smokes pass, but the "oldest major compiles it" rule in `docs/wrappers-decisions.md` no longer holds. Before the next release, decide whether to keep the `>=17` peers (run `npm run test:consumers -- --only angular-17,angular-19,angular-latest` again) or narrow them.
- **Angular test app overrides** (`packages/angular/test-app`: `http-proxy-middleware` `^4.2.2`, high, and `terser` `^5.51.3`, moderate). `@angular-devkit/build-angular` 22.3.2 pins the vulnerable versions. Remove once a 22.3.x release ships the fixed ones.
- **Karma chain in the Angular test app, moderate** (`karma` 6.4 pulls `glob` 7 and `rimraf` 3). Karma is deprecated with no fix. Move the specs to the Angular 22 unit-test builder (`@angular/build:unit-test` with Vitest) and drop `karma*` and `jasmine*`.
- **`video/` override `semver` `^7.8.6`** (moderate ReDoS). Remotion 4.0.550 pins `semver` 7.5.3 exactly in its CLI and studio packages. Remove once a Remotion release depends on 7.8.6 or later.
- **Desktop's `@mikedown/core` 0.4.1 pin, low** (KaTeX below 0.18.2 through core 0.4.1's peer). Bump Desktop to core 0.5.0 (or the next patch) at its next release.

## Release history

See [CHANGELOG.md](CHANGELOG.md).
