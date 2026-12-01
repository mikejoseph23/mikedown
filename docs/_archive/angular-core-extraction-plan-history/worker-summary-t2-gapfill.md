# Worker summary: T2 gap fill (Editor B blank in the demo)

**Status:** Done. Fix, regression test and demo fixes committed on `main` (`01979dd`, `87087c2`). Not pushed.

**Start / end:** 2026-10-22 17:58 / 2026-10-22 18:03 EDT.

## Root cause

Not a shared singleton. Every child of `.mikedown-root` is absolutely positioned, so the root's height comes only from its container. The demo gave `#editor` a 560px height but not `#editor-b`, so Editor B's root measured 0px and its `overflow: hidden` clipped the toolbar and content. Reproduced in Playwright Chromium: Editor B container 0px, toolbar and ProseMirror present in the DOM, no console errors (only a favicon 404 and two round-trip warnings).

## Fix

- **Core** (`packages/core/src/styles/editor.css`): `.mikedown-root` gets `min-height: var(--mikedown-min-height, 240px)`, so a host that forgets a height still sees a usable editor. Verified in Chromium: an unsized Editor B renders at 240px.
- **VS Code** (`src/webview/vscode-theme.css`): sets `--mikedown-min-height: 0`, so the webview keeps filling small panes exactly as before.
- **README**: documents the floor and the variable.
- **Demo** (`packages/core/demo/index.html`): Editor B gets the same 560px height; grid column minimum is `min(420px, 100%)` and the top bar uses `min-height` so the page fits at 400px.

## Hands-on items (Chromium, Playwright, port 5200)

- **Two editors render, distinct content:** pass at base 16 and 14, light and dark. Both 560px, toolbar and H1 present, markdown separate.
- **Theme toggle on both:** pass. Both roots switch `data-mikedown-theme` and background (light #fff, dark rgb(31,31,33)).
- **Image paste (synthetic ClipboardEvent on Editor B):** pass. An `<img src="blob:...">` is inserted and appears in `getMarkdown()`.
- **Cmd+/:** fails as a keystroke in the standalone page. Core strips `Mod-/` from CodeMirror and has no WYSIWYG binding; in VS Code the shortcut is a VS Code keybinding that posts `toggleSource`. The toolbar button and `handle.command('toggleSource')` toggle source mode and back correctly. Follow-up for the orchestrator: add a core `Mod-/` binding gated off when the host owns the shortcut (an option on the host or factory) to avoid a double toggle in VS Code. Not done here (out of this bug's scope).
- **`/` menu:** pass. Slash menu opens with 28 items.
- **Settings modal, core sections only:** mostly pass. No image-paste folder or support sections. Two leaks of VS Code wording: the Check spelling description says "VS Code turns off the browser's own spell checker", and the Tags description mentions workspace tags and Cmd/Ctrl+click to find documents, which need host support. Follow-up: make both descriptions host-neutral or gate Tags on the host.
- **400px width:** pass after the demo fix (page scrollWidth 400 of 400; was 436). The toolbar condenses rather than wraps, by design.

Note: Mike's own Vite server on 5199 kept serving the old `dist/styles.css` to the page's `<link>` after the rebuild. Restart `npm run demo:core` (or hard reload) before re-checking.

## Tests

| Suite | Before | After |
| --- | --- | --- |
| Unit | 916 / 2 todo | 920 / 2 todo |
| Edge | 22 | 22 |
| Integration | 47 | 47 |
| Core package | 7 | 7 |
| Lint | 0 errors | 0 errors |

Compile green. `dist/` rebuilt; tarball repacked to `.orchestrator/angular-core-extraction-plan/artifacts/mikedown-core-0.1.0-rc.1.tgz` (contains the floor). No automated demo-level browser test was added: the suite has no browser runner, so the check was done with playwright-cli by hand.

## Files modified

- `packages/core/src/styles/editor.css`
- `packages/core/README.md`
- `packages/core/demo/index.html`
- `src/webview/vscode-theme.css`
- `packages/core/test/two-editors.test.ts` (new)

## Review materials

- Demo: `cd ~/git/mikedown && npm run demo:core`, then http://localhost:5199/demo/ (restart the server first).
- New test: /Users/michaeljosephwork/git/mikedown/packages/core/test/two-editors.test.ts
