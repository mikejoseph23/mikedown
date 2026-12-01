# Worker summary: M8 image upload for Quantico Creek

## Status
Done, with one gap: the authenticated POST could not be curl-tested (login is Google SSO only, no token available without a browser). Paste/save/reload check is left to the orchestrator in Chrome.

## Work completed
- `POST /api/markdown-images` (authenticated, multipart field `file`). PNG, JPEG, GIF, WebP only, 10 MB cap. Stores under `ApiConfig:dataDirectory/MarkdownImages/yyyy-MM/<guid>.<ext>`, returns `{ src }` as an absolute URL.
- `GET /api/markdown-images/{yyyy-MM}/{name}` is anonymous (an `<img>` tag cannot send the JWT reliably cross-origin). Access control is the 128-bit random name; only image MIME types are served; month and name are strictly validated (traversal returns 404).
- KB article editor: `imageUpload` function posts the file via HttpClient with credentials and maps to `{ src }`; bound as `[imageUpload]`.
- AI prompt form: NOT wired. Prompt text goes to the model as text, so an image URL in it is useless and the file would be orphaned. Orchestrator can decide otherwise.

## Files
- QuanticoCreekApi/QuanticoCreekApi/Controllers/MarkdownImagesController.cs (new)
- QuanticoCreekApi/QuanticoCreekApi.Tests/MarkdownImagesControllerTests.cs (new)
- quantico-creek-angular-app/src/app/admin/knowledge-base/kb-article-editor/kb-article-editor.component.{ts,html,spec.ts}

## Tests
- dotnet test (solution): 958 passed, 0 failed (10 new). Needs `/usr/local/share/dotnet` first on PATH so dotnet-typegen loads (arch issue with the Homebrew dotnet).
- ng test: 125 passed. ng build green (only the existing budget warnings). eslint clean on src/app/admin/knowledge-base.

## curl results (API on :5117, restarted with the new code)
- POST without auth: 401.
- GET of a PNG placed by hand in the storage folder: 200 image/png, bytes identical.
- GET missing file: 404. GET with `..%2f..%2fappsettings.json`: 404.
- Non-image and oversize rejection are covered by unit tests only (400).

## Notes for orchestrator
- Fixed a 500 found during curl: relative dataDirectory (`C:/AppData/...` on macOS resolves inside the API folder) broke PhysicalFile; controller now uses GetFullPath.
- On macOS dev, files land in `~/git/quanticocreek/QuanticoCreekApi/QuanticoCreekApi/C:/AppData/QuanticoCreekApp/MarkdownImages/<yyyy-MM>/` (already untracked/ignored; I removed my test file).
- src="" is absolute and built from the request host, so behind a proxy make sure forwarded headers are set.
- No orphan cleanup of images removed from articles (follow-up).

## Review materials
http://localhost:4200/admin/knowledge-base, open any article (or New), click in the editor, paste a screenshot. Expect the image to appear, Save, reload, and it still shows. Network tab: POST http://localhost:5117/api/markdown-images returns `{ src }`.

Commits: 99d7e30 (API), 3274bbb (SPA). Times: not tracked.
