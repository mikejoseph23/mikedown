# Worker summary: T4 Quantico Creek hands-on (automated part)

**Status:** Automated block done. Hands-on pass is Mike's.

**Start / end:** 2026-10-22 18:56 / 19:05 EDT.

## Commit

| Repo | SHA | Step |
| --- | --- | --- |
| `~/git/quanticocreek` (`master`, not pushed) | `06af745` | KB article editor spec, CommonJS warnings silenced |

## Spec results

- New `kb-article-editor.component.spec.ts` (TestBed, mocked `RestService`, real `MikeDownModule` and `MaterialModule`, `<markdown>` and the attachments panel ignored via `NO_ERRORS_SCHEMA`).
- Test 1: the field is populated from the loaded article (ProseMirror shows the text, model not dirty).
- Test 2: an edit through the editor handle (`insertContent`, debounce ticked) marks the form dirty, and `onSave` posts `KnowledgeBaseArticle` with the same id and title and the edited markdown.
- The handle is private on the wrapper, so the spec reads it from the component instance (commented in the file).
- `ng test --watch=false --browsers=ChromeHeadless`: 115 before, 117 after, all green.

## Other changes

- `allowedCommonJsDependencies` in `angular.json` (build target) now lists nspell, prismjs, mousetrap, fastdom, dayjs and its plugins, `@braintree/sanitize-url`, and the two cytoscape plugins. `ng build` shows zero CommonJS warnings. The "unused `@tiptap/pm/*/index.ts`" warnings remain (different cause, harmless).
- No `required` validator on the markdown field (per instructions). T4's required-field step does not apply.
- `src/main.ts` (AppConfig pointed at :5117) was already uncommitted; left alone.

## Files

- /Users/michaeljosephwork/git/quanticocreek/quantico-creek-angular-app/src/app/admin/knowledge-base/kb-article-editor/kb-article-editor.component.spec.ts
- /Users/michaeljosephwork/git/quanticocreek/quantico-creek-angular-app/angular.json

## Review Materials: hands-on recipe (about 10 minutes)

1. **SQL:** Docker container `quanticocreek-sql` on `127.0.0.1:14340` must be running (per Quantico `RESUME.md`).
2. **API (port 5117):**

   ```bash
   cd ~/git/quanticocreek/QuanticoCreekApi/QuanticoCreekApi && /usr/local/share/dotnet/dotnet run
   ```

3. **App:** port 4200 may be held by LymeStarter's `ng serve`; stop it or pick another port.

   ```bash
   cd ~/git/quanticocreek/quantico-creek-angular-app && volta run --node 18 npx ng serve --port 4200
   ```

   `src/main.ts` already points AppConfig at `http://localhost:5117/AppConfig`.
4. **Login:** Google only per `RESUME.md` (stated for UAT, not verified for local). The account needs the Admin role.
5. **Click path:** `http://localhost:4200/admin/knowledge-base`, open an article (or go to `/admin/knowledge-base/edit/<id>`).
6. **Checks:**
   - The markdown field shows the saved article rendered WYSIWYG.
   - Add a bullet list and a bold word. The preview on the right updates and "Unsaved changes" appears.
   - Save, reload. The change persisted and the preview renders it.
   - Toggle dark mode in the shell (`ThemeService.setDarkTheme`). Compare the editor frame with the surrounding Material fields in both themes.
   - Skip the empty-required check: markdown has no `required` validator (only Title does). Decide whether it should.
7. **Known cosmetic issues (from M6):** the dark-mode preview card has a hardcoded `#f9f9f9` background and is unreadable; HTML comments show as literal text in the editor; two articles with tables normalize spacing on first save.
