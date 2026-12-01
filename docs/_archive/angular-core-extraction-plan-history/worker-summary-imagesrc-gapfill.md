# Worker summary: Core image source policy gap fill

**Status:** Done. Three tasks committed on `main`, one commit each. Not pushed.

**Start / end:** 2026-10-22 18:04 / 2026-10-22 18:11 EDT.

## Task results

1. **Image source policy** (`3bd3d9f`). Added optional `resolveImageSrc(src)` to `MikeDownHost`, documented in the host comment and the package README. A new Image extension renders `http:`, `https:`, `data:` and `blob:` as they are, calls the host for anything else, and shows the `broken-image` placeholder (no `src`, tooltip with the raw path) when there is no resolver or it returns null. The stored `src` is never rewritten. A `data-mikedown-src` attribute keeps copy and paste from baking a resolved URL into the markdown. The image popover now reads the raw `src` from the node. VS Code: `VsCodeHost.resolveImageSrc` reuses `resolveSrcForEditor` with the mappings and doc folder from the settings broadcast.
2. **Mod-/ source toggle** (`4f30b74`). Core binds `Mod-/` in the rich editor and in CodeMirror, gated by the new `hostOwnsShortcuts` option (default false). The VS Code shell passes true, so its keybinding stays the only owner. README has a short Shortcuts section.
3. **Host-neutral Settings copy** (`5029d8f`). The Check spelling text no longer mentions VS Code. The Tags text no longer mentions workspaces. Tag suggestions and Cmd/Ctrl+click wording appear only when the host has `getTags` and `openTag`. The Tags row stays, since document tags work without a host. No VS Code-specific replacement text was added.

## Notes for the orchestrator

- In VS Code the extension host still pre-resolves image paths in the markdown it sends and unresolves them on save. Its sources arrive as `https:` webview URIs, so the new resolver is a fallback there and behavior is unchanged.
- The demo has no image in its sample markdown. To see the placeholder, type `![x](./pic.png)`.

## Tests (before / after)

| Suite | Before | After |
| --- | --- | --- |
| Unit | 920 / 2 todo | 933 / 2 todo |
| Edge | 22 | 22 |
| Integration | 47 | 47 |
| Core package | 7 | 7 |
| Lint | 0 errors | 0 errors |

Compile green at every commit. `dist/` rebuilt and repacked to `.orchestrator/angular-core-extraction-plan/artifacts/mikedown-core-0.1.0-rc.1.tgz`.

## Files modified

- `packages/core/src/host.ts`, `types.ts`, `editor.ts`, `imageSrcPolicy.ts` (new)
- `packages/core/README.md`
- `src/webview/vsCodeHost.ts`, `src/webview/editor-main.ts`
- `test/unit/vscodeHost.test.ts`

## Review materials

- New tests:
  - /Users/michaeljosephwork/git/mikedown/packages/core/test/image-src.test.ts
  - /Users/michaeljosephwork/git/mikedown/packages/core/test/source-shortcut.test.ts
  - /Users/michaeljosephwork/git/mikedown/packages/core/test/settings-copy.test.ts
- Demo: `cd ~/git/mikedown && npm run demo:core`, then http://localhost:5199/demo/ (restart the server first). A relative-path image now shows the placeholder.
