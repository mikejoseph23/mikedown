# Changelog

All notable changes to MikeDown Editor are documented here.

## [Unreleased]

### Fixed

- Emoticons such as `<3`, `:)` and `;)` stay as you wrote them. Editing a document no longer saves them as `:heart:` and other shortcodes.
- A `*` with spaces on both sides, as in `5 * 3`, is no longer saved as `\*`.

## [2.18.1] - 2026-12-01

### Fixed

- Copying text selected inside a table cell now copies just that text, not a one-cell markdown table.

## [2.18.0] - 2026-11-06

### Added

- Chat with AI (experimental, off by default; turn on `mikedown.ai.enabled`, then **MikeDown: Chat with AI**). The chat panel answers about this document or, with the Active bases scope, from your documentation bases: folders of markdown files read from disk. Answers have numbered citations that open their sections and can be inserted at the cursor. Bases are set on a new Documentation bases page in the Settings modal and stored in user settings only (`mikedown.ai.docBases`, `mikedown.ai.docs`), so a repository cannot add or redirect one. Each base has its own cloud switch, off by default. MikeDown Desktop has the same panel.
- AI Activity panel (experimental, off by default): turn on `mikedown.ai.activityPanel`, then open **AI Activity…** from the AI toolbar menu or the AI tab of Settings. It lists each AI request of this session with the exact messages sent and the raw response. Nothing is stored or sent anywhere; the list is kept in memory, can be copied or saved to a text file, and is cleared when you turn the setting off.
- Inline suggestions (experimental, off by default; turn on `mikedown.ai.enabled`, then **Inline suggestions** on the AI tab of Settings): dim continuation text appears when you pause while writing. Tab accepts it, `Cmd/Ctrl+Right` accepts one word, Escape dismisses it, and `Cmd/Ctrl+Alt+Space` asks on demand. Delay, length, trigger and **Local engines only** are in `mikedown.ai.features.ghostText` and under **Options** beside the switch. Local engines only starts on; with it off, each request sends the text around the cursor to the engine, after the usual consent prompt. Accepted suggestions are listed in AI Activity. The AI toolbar menu has an **Inline suggestions** row that turns the feature on or off at once. MikeDown Desktop has the same feature.

### Fixed

- An AI command or shortcut for a feature that is switched off now says so instead of doing nothing.
- A bare URL at the end of a file's first block is no longer turned into a link when the file loads.

## [2.17.1] - 2026-10-30

### Fixed

- Edit Link updates the link when only the cursor is in it. Before, the new address (or removing it with an empty URL) was only applied when the link text was selected (#12).
- Level 6 headings look like a smaller level 5 heading, matching HTML and PDF export, instead of grey uppercase text (#12).

## [2.17.0] - 2026-10-30

### Added

- MikeDown Desktop: **New Window** from the Dock icon's menu on macOS and from the taskbar jump list on Windows (right-click the icon), alongside File > New Window.
- MikeDown Desktop: **Open Containing Folder** on a file from outside the window's folder opens that folder in another window (or the window that already has it) and moves the file there, instead of replacing this window's folder.
- AI engines (experimental, off by default): connect MikeDown to the models you already run, or to a cloud provider. Nothing is visible and nothing is sent until you turn on `mikedown.ai.enabled`. The Settings modal gets an AI tab (the last tab, with an Experimental badge and one shared disclaimer), and **Manage engines** opens the AI Engines page, a full-size page for adding, testing and routing engines.
  - Local engines come first: oMLX, LM Studio, Ollama, llama.cpp server, vLLM and any OpenAI-compatible server. Cloud engines are Anthropic and OpenAI (native) and OpenRouter, Google Gemini, Groq, Mistral and DeepSeek through their OpenAI-compatible APIs. Pick a quick-start card, or paste a key and MikeDown fetches the provider's models and picks a sensible default.
  - The Tasks page sends each kind of task (rewrite, summary, titles and so on) to an engine and model that can do it, with a fallback. The status chip shows which engine answers, and a request that cannot run says why.
  - Cloud is opt-in twice: `mikedown.ai.allowCloud` must be on, and the first request a cloud engine would serve in a workspace asks you to allow it, naming the engine, the URL and what is sent. Test connection works either way, because you clicked it.
  - Engines are user settings only, so a repo cannot point MikeDown at an endpoint. API keys are kept in VS Code's secret storage, never in settings and never sent to the editor; an engine can also read a key from an environment variable or, for oMLX, from `~/.omlx/settings.json`. The engine form says which of these a key came from.
  - Tested against real servers: oMLX and LM Studio. The Ollama engine, like every cloud kind, is tested against recorded responses only.
  - There is an AI button on the toolbar (`mikedown.ai.showToolbarButton`; the first click offers to turn AI on and set up an engine). The AI interface is loaded only when AI is on.
- AI writing features (experimental, off by default; turn them on with `mikedown.ai.enabled`, then pick engines in the AI tab of the Settings modal):
  - Rewrite is grouped into Length (Shorter, Longer, Add detail), Tone (Simpler, Fix flow, Formal, Casual) and Audience (a reading level picker). Tone and translate rewrites warn when the document's structure would change.
  - Translate opens a language picker with recent languages. With nothing selected it translates the whole document.
  - Explain gives a read-only explanation of the selection, with Insert below.
  - A thinking level (Default, Off, Low, Med, High) sets how hard the model reasons. Pick it in the AI toolbar menu before a request, or in the result popover's dial; it is remembered until you change it.
  - `/summary` writes a TL;DR callout or an outline of the document. `/title` offers three title candidates: a pick sets `title:` when the document has frontmatter, otherwise it replaces or inserts the H1.
  - The AI menu has Summarize document and Suggest titles. Properties has Suggest, which proposes tags, a title and a description as chips.
  - Each AI edit is one undo step.
  - There is no floating selection bubble: the rewrite actions are in the right-click menu (the AI submenu), the AI toolbar menu and Cmd+Option+K (Ctrl+Alt+K on Windows and Linux).
- AI setup, privacy and polish (experimental, builds on the AI engines above):
  - **Setup:** the toolbar AI button finds a running local server (LM Studio, Ollama, oMLX, llama.cpp, vLLM) and offers one click, for example **Use LM Studio**, which adds it, picks a model and turns AI on. The search runs only when you open the panel or the engine cards, takes at most 1.5 seconds per server, and the cards show Running, Not running or Added with a **Look again** button.
  - **Setup:** with no engines yet, **Set up** opens a three-step wizard: pick a way to run AI, give it a key, confirm the model. A running local server leads; otherwise cloud providers come first, and running models on your own machine is under **Advanced** with a one-line summary of your memory and graphics card and a fits, tight or too large tag on each model size. Skip or Back leaves AI off, and AI turns on only when you finish with a usable default model.
  - **Setup:** GitHub Copilot is an engine on VS Code. With a Copilot plan and the GitHub Copilot Chat extension signed in, setup offers it with no key to paste. It counts as a cloud engine, VS Code shows its own permission prompt the first time, Copilot ignores max tokens and temperature, and MikeDown Desktop does not offer it.
  - **Setup:** the Engines page cloud group has the **Allow cloud engines** switch, and choosing a cloud provider or Copilot in setup turns it on (the first request still asks you). Each provider card links to where you get a key and to its pricing, and a cloud engine added while cloud is off shows a **Turn on cloud engines** note.
  - **Setup:** the AI tab has an **Advanced: local networks** field for `mikedown.ai.localNetworks` (IPv4 ranges or host suffixes such as `.ts.net`, one per line; blank restores the defaults). It saves to your user settings only, never to a workspace.
  - **Setup:** a key already in `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` or a similar variable is picked up when you add the engine, its models are fetched without another click, and the form says where the key came from (and does not offer Clear for it). MikeDown Desktop opened from the Dock or Finder does not see shell variables; the form says to use the key file or paste the key.
  - **Setup:** choosing **Set up** and then Back no longer leaves AI switched on with no engine.
  - **Privacy:** every cloud provider has a link to its own privacy or API data-use page, on the engine form, under **What this means** above the cloud engines, and in the consent prompt (**Read the provider's policy**). The README, the Desktop README and the app say what a cloud engine receives without making claims about any provider's training or retention.
  - **Privacy:** the consent prompt says what that request sends (the selection and the paragraph around it, the whole document, or the document with its frontmatter and tag names), and the toolbar tooltip says the same before you ask.
  - **Privacy:** the prompt has a third answer, **Not for this workspace** (this folder on Desktop), alongside Allow and Not now. Answers are remembered per engine and address, so changing an engine's address asks again, and the new **Cloud consents** list on the AI tab shows them with a **Forget** button.
  - **Privacy:** `mikedown.ai.allowCloud` is a user-level setting now, so a repository cannot turn cloud on; with it off, a cloud request fails with a clear message instead of a prompt. After updating, VS Code users see one more consent prompt for each cloud engine, because the old answers carried no address to check.
  - **Privacy:** MikeDown Desktop keeps cloud consent in its own data folder instead of the folder's `.mikedown/settings.json`, so a shared folder cannot carry consent. Existing consent in a folder file is moved over the first time it is read (an older build on the same folder asks again), and deleting an engine forgets its answers.
  - **Polish:** one list of AI actions everywhere: Rewrite selection, Explain selection, Translate, Summarize document, Suggest titles and Suggest properties appear in the same order in the toolbar AI menu, the right-click **AI** submenu and Desktop's **Format > AI**. Translate with nothing selected works on the whole document, and actions that cannot run are greyed with the reason.
  - **Polish:** the engines page called Routing is now **Tasks**, "Make default" is "Use by default", the chip reads "AI: no model chosen" when no model is set, and the thinking select's first choice reads "Default".
  - **Polish:** an error names the engine ("Anthropic refused the API key") and its button is **Open Anthropic**, which opens the Engines page on that engine; a stopped server or a missing model says which one. Suggest on the Properties panel and the toolbar AI button pulse while a request runs.
  - **Polish:** the AI tab is reordered (switch, engines, cloud and consents, toolbar button, features) with the per-feature task pickers under **Advanced: task per feature**, the first-run panel says in one line that local engines keep your text here and cloud engines send it to the provider, and the thinking dial works with the arrow keys and announces the level you pick. Desktop's AI menu items have access keys on Windows and Linux.
- Customize Toolbar: rearrange the toolbar's buttons. Open Settings (the gear), go to the Toolbar tab and choose Customize Toolbar, or right-click the toolbar. Drag buttons into place, or use the keyboard: arrow keys move between buttons, Space picks one up and drops it, Delete removes it to the tray, and Escape or Done finishes. Separators and flexible spacers come from the tray, so you can group buttons or push the rest to the right. Changes save when you click Done. Reset to Default in the same tab brings back the standard toolbar. The layout is stored in the new `mikedown.toolbarLayout` setting, and Settings Sync carries it to your other machines.
- Font Theme toolbar button: an optional toolbar button that opens the font pairing list (Editorial, Notebook, Technical and more). It is not on the default toolbar; drag it in from the tray in Customize Toolbar.
- npm packages (`@mikedown/*`): `@mikedown/core` takes an optional `ai` group on its host (`MikeDownHost.ai`). A host that implements `complete` alone turns on the writing features; adding the engine registry methods (`listEngines`, `testEngine`, `discoverModels`, `setSecret`, `requestCloudConsent`) also turns on the AI tab and Engines page. The new `@mikedown/core/ai` subpath exports the pure provider layer for hosts that run the requests: settings schema, task routing, request builders, the SSE parser, capability heuristics, thinking levels and the rewrite, summary, title and properties prompts. It has no network, DOM or provider SDK. `@mikedown/core/ai/engines-page` exports `mountAiEnginesPage`, the Engines page as a component you can mount in your own container. Neither is in the editor's main entry. AI is off unless the host provides `ai`. The wrappers pass it through (the `ai` property on the web component, an `ai` input on Angular, `host.ai` in React and Vue).
- Tables: Cmd+Enter (Ctrl+Enter on Windows and Linux) inserts a row below and Cmd+Shift+Enter a row above, with the cursor in the new row; Cmd+Option+Backspace (Ctrl+Alt+Backspace) deletes the row. They work only inside a table, and the Hotkeys tab lists them under **In a table**.
- Tables: **Select Table** in the right-click menu selects the whole table, so copy, cut and Backspace act on all of it.
- Tables: pasting a markdown pipe table or tab-separated text (from a terminal, a text editor or a `.tsv` file) makes a table, keeping the pipe table's alignment and formatting; the first line is the header row. Inside a table it fills the cells from the cursor. Paste Without Formatting (Cmd+Shift+V) still pastes the text as is. Outside a table the first undo turns the table back into the pasted text and a second removes it; inside a table one undo restores the cells.
- Tables: the size picker works from the keyboard. It opens with the grid focused: arrow keys (Home and End too) change the size, Enter inserts, Escape closes and puts the cursor back where it was, and Tab reaches the row and column boxes (Enter there inserts as well). The size is announced as it changes.
- Tables: **Move Row Up**, **Move Row Down**, **Move Column Left** and **Move Column Right** in the right-click menu, the keyboard and touch way to reorder. Each is one undo step and keeps the cursor in the moved cell; they are greyed at the edges, and the header row stays first.
- Tables: a faint **+** appears at the right of the header row and under the last row when the pointer is over a table; clicking adds a column or a row at the end and keeps the cursor in the table. It hides while you type and in source mode.
- Tables: copying a table, or cells of one, puts a markdown pipe table on the clipboard as plain text, so it pastes into Slack, a terminal or a commit message as a table (spreadsheets still get the cells). **Copy Table as Markdown** in the right-click menu copies the whole table.
- Tables: a new setting, `mikedown.tables.padColumns` (off by default; also in the Settings modal under Markdown as **Align table columns**, and in MikeDown Desktop), pads every cell to its column's widest cell and the delimiter row to match, keeping the alignment colons, so the pipes line up in the source. Wide characters and emoji count as two columns. It changes the file text only, on the next edit of a table; copied tables are padded too. With it off, tables are written exactly as before.

### Changed

- npm packages (`@mikedown/*`): the AI UI is no longer in the editor's main bundle. `@mikedown/core` loads it with `import()` only when the host provides `host.ai`, so bundlers split it into its own chunk and editors without AI never download it (about 70 kB gzipped less in core's main entry). The standalone web component is now an entry plus chunks in `dist/` (about 815 kB gzipped up front instead of 863 kB, the AI chunk loads on demand); the CDN `<script type="module">` tag is unchanged, but a self-hosted copy needs every `dist/mikedown-editor.*.js` file.
- Tables: **Toggle header row** and **Merge / split cells** are gone from the table toolbar and the right-click menu. Markdown tables always have a header row and cannot merge cells, and both saved the table as HTML that reopened as literal text.
- Tables: **Insert > Table** in the right-click menu and the Insert Table command open the size picker instead of always inserting 3 x 3.
- Tables: the table toolbar buttons run on click, so Enter and Space work on a focused button.
- Tables: the row and column drag handles are easier to see (grip icons on a raised background, in light and dark themes) and are named for screen readers. The column handles moved from over the first body row to above the header row, and the floating table toolbar sits a little higher to make room for them.
- Tables: the size picker starts at 3 x 3 instead of 1 x 1, matching the row and column boxes.

### Fixed

- AI (experimental): Thinking **Default** now picks per task. Rewrite, Translate, Suggest titles and Suggest properties run with thinking Off (Low on Anthropic), so a reasoning model no longer spends the whole budget thinking on a short edit; Explain and Summarize keep the model's own setting. A level you pick, or one set on the model, still wins. Thinking levels also get more room (2k, 4k and 8k tokens on top of the answer).
- AI (experimental): the VS Code status bar badge shows the new engine as soon as you change the default or the routing, instead of the last engine until the next request.
- LM Studio MTP drafters (`qwen3.8-27b-mtp@8bit`, `@4bit`) are no longer offered as chat models with a tiny size tagged "fits"; they are only the draft head of the 27B model, not a model that can answer.
- oMLX MTP drafters (`Qwen3.8-27B-MTP-8bit`, `-4bit`) are greyed out as "not a chat model" too, like LM Studio's; oMLX reports them as `llm`, so they could be picked before.
- AI (experimental): the sidebar AI chip follows a new default engine or route straight away, like the status bar badge, instead of naming the engine that served the last request.
- AI (experimental): the engine form no longer saves an engine with models listed but none picked; Done stops on it with a "Pick at least one model" message and focuses its list. Models that cannot chat (an MTP drafter, a converter) are greyed out and never become the default model. The default engine shows a **Default** label instead of a button that switched the default off; choose **Use by default** on another engine to move it. Ticking **Enable AI features** on the AI tab and then saving engines on the Engines page now saves the enable too. The local model list groups by size with its "fits" tags on every open, not only the first, and "MoE · fast" shows only on a model that fits this machine.
- `==highlight==` is readable in dark VS Code themes when the editor theme is Auto: a translucent amber instead of bright yellow under pale text.
- The sidebar Outline opens at the top of the document, with the first heading highlighted, instead of scrolled to the last heading.
- AI (experimental): a newly added local engine (LM Studio, oMLX, Ollama) with no model loaded no longer defaults to the first model in its list, which could be a huge one. A loaded chat model is still the default; otherwise nothing is picked and the form asks you to pick a model. Each row shows the model's size when the server reports it, and a **MoE · fast** tag on mixture-of-experts models (active parameters in the name, such as `A3B`, or the server's architecture name).
- Tables: Backspace in a cell deletes one character again. After clicking into a cell, Backspace or Delete emptied the whole cell.
- Tables: the floating table toolbar stays on screen on a table taller than the window (it moves next to the row you are in), instead of sitting above or below the table out of sight.
- Tables: the row and column drag handles follow the table when you type, add or remove rows, resize the window or scroll, instead of drifting away from their rows and columns.
- Tables: a row or column can be dragged to the last position; the drop was ignored before.
- Tables: a table pasted with the cursor in a table fills the cells from the cursor, spreadsheet style, instead of nesting a table in the cell (which saved as HTML).
- Tables: a `|` inside inline code, a wikilink alias or a link in a table cell is saved as `\|`, so the cell no longer splits in two when the file is reopened.
- Tables: a table pasted from a spreadsheet or web page with merged cells keeps a merged cell's text once and leaves the cells it covered empty, instead of repeating the text across a merged row or shifting the cells below a merged column one place left. Column alignment (left, center, right) from the pasted cells now reaches the saved table.

## [2.16.0] - 2026-10-28

### Added

- Table of contents: Insert > Table of Contents (or `/toc`, or typing `[toc]` on its own line and pressing Enter) adds a linked list of the document's headings, saved between `<!-- toc -->` and `<!-- tocstop -->` markers so it works on GitHub too. It updates itself as headings are added, renamed or removed, and TOCs written by markdown-toc and similar tools are picked up as is. A TOC left stale by edits in another editor is refreshed when the file opens. A `[toc]` or `[[toc]]` line also shows as a live TOC and is saved as that line; the new `mikedown.tocStyle` setting picks which style Insert creates.
- Sidebar outline headings fold: click the chevron beside a heading to hide or show its subheadings, or use Fold all / Unfold all in the Outline header. Folds survive edits; a heading inside a folded section highlights its nearest visible parent.

### Fixed

- Checkboxes in table cells save as `[ ]` / `[x]` again. Toggling one (or any edit in the document) used to write them as `\[x\]`, which other Markdown renderers show with the backslashes.
- Completed task text is easier to read: it uses the muted text color instead of fading, so it keeps at least 4.5:1 contrast in light and dark themes while still looking done (struck through and dimmed).
- Task checkboxes are named after their item for screen readers (checkboxes in table cells read "Task done"), and each one now has a 24 by 24px click and touch target. The box looks the same size as before.
- Toolbar buttons that show text (the "Aa"/"H1" text format menu and the font size readout) now have screen reader names that start with that text, so voice control users can say what they see. Toolbar icons are hidden from assistive technology.
- The floating table toolbar no longer appears when a document that ends with a table is opened. It shows only once you click or type in a table.
- The toolbar fits narrow editors and phone screens. Buttons that don't fit move, from the right, into a More (⋯) menu at the end of the toolbar instead of being cut off, and come back as the editor widens. The floating table toolbar wraps to a second row on a phone instead of running off the screen.

## [2.15.0] - 2026-10-24

### Added

- Zoom control in the toolbar: Zoom Out, the current font size, and Zoom In. Click the size to reset it to the default (15px). It shares the same font size as Ctrl/Cmd + scroll and the Settings slider.

### Fixed

- Toolbar hover tooltips are no longer cut off below the toolbar. The toolbar clipped its own overflow, which could also clip the tooltips that hang beneath it; the editor container already hides off-screen buttons, so the toolbar no longer clips at all.
- Callout body text no longer duplicates when a note, tip or other callout is parsed. This bug shipped in 2.14.2, so the fix is for the next release.
- Typing within half a second of a save is no longer lost. Those keystrokes joined the undo step that was just saved, so the editor thought the document was unchanged and the next save could drop them.
- Saving after an edit keeps the document's markdown as you wrote it: a final newline stays (and isn't added to a file without one), hard breaks written as a trailing `\` or two trailing spaces keep that form, a new break from Shift+Enter saves as a trailing `\` (so it survives in other Markdown renderers) while plain soft wraps stay bare newlines, tight task lists no longer gain blank lines between items, and a code fence with no language no longer becomes ` ```plaintext `. Switching back from source mode (Cmd/Ctrl+/) also puts the cursor in the right table cell or task item.
- Toggling to source mode and back without editing no longer changes what the editor treats as the saved text, so undoing your edits afterwards returns the document to its saved state instead of leaving it marked as changed.
- Code blocks in dark themes are one solid surface again. Each line drew its own lighter band, so the block looked striped.
- The document sidebar no longer squeezes the text in a narrow editor group. When docking it would leave the text column under 420px it hides, and comes back when the editor is wide enough again; opening it there shows it over the text instead, and a click in the text closes it. Your pin setting is unchanged.
- The editor's text area is now named for screen readers and other assistive technology.
- The font size fallback is 15px everywhere, matching the `mikedown.fontSize` default, instead of differing between the host, the webview and the stylesheet.

### Internal

- The editor now lives in a new workspace package, `@mikedown/core` (`packages/core`), which also powers an Angular wrapper. There is no user-facing change in VS Code. The package is now on npm as `@mikedown/core` and is released separately from the extension.

## [2.14.2] - 2026-10-20

### Fixed

- Math formulas now render properly in Print / Export as PDF, Export as HTML, and View in Browser. KaTeX's stylesheet and fonts are embedded in the exported page, so equation tags like `\tag{1}` line up too. (#10)

## [2.14.1] - 2026-10-17

### Fixed

- Line breaks in table cells no longer turn the table into raw HTML on save. Pressing Enter in a cell now saves as `<br>`, and `<br>` in a cell shows as a line break instead of literal text. (#9)

## [2.14.0] - 2026-10-11

### Added

- Per-document image folders: `mikedown.imagePaste.folder` accepts `${docName}`, so `assets/${docName}` saves images pasted into `tutorial.md` to `assets/tutorial/`. (#7)
- Ctrl+scroll (Cmd+scroll on macOS) or a trackpad pinch changes the editor font size, within the `mikedown.fontSize` limits, and the new size is remembered. Turn it off with `mikedown.ctrlWheelZoom` (also in the Settings modal). (#8)
- Footnotes: `[^1]` references render as superscripts and `[^1]: text` definitions as a labelled note. Type `[^1]` to create a reference (and its definition at the end of the document), or use `/footnote`. Cmd/Ctrl+click a reference to jump to its note. Definitions stay where you wrote them and keep your labels.

### Fixed

- Bold, italic, strikethrough, highlight and inline code hotkeys no longer edit the hidden rich-text document while source mode is showing.

## [2.13.0] - 2026-10-02

### Added

- Heading numbering: a toolbar button writes section numbers (1, 1.1, 1.1.1) into heading text and keeps them updated as you add, remove, or move sections. The numbers are ordinary markdown, so they show on GitHub and in every other editor, and in-document links to renumbered headings are updated. Enable it with `mikedown.headingNumbering` (`off` / `fromH1` / `fromH2`, default `off`; also in the Settings modal); the button only appears while it is on. (#6)

### Changed

- Settings modal redesign: clearer spacing and dividers between settings, dropdowns sized to their options, and a stacked layout in narrow editors.

## [2.12.1] - 2026-10-01

### Added

- Heading 4, 5, and 6 in the Text Format dropdown and the right-click Heading menu (previously only reachable via `/h4`–`/h6` or typing `####`). (#6)

## [2.12.0] - 2026-09-28

### Added

- Math rendering with KaTeX: inline `\$...\$` and display `\$\$...\$\$` LaTeX, the same syntax GitHub renders. Click a formula to edit it (Enter to save, Esc to cancel; Cmd/Ctrl+Enter in display blocks). Type `\$x\$` followed by a space, or `\$\$` and a space on an empty line, to create one, or use `/math` and `/inline-math`. Prices like `\$5 and \$10` stay plain text.
- Setting `mikedown.renderMath` (also in the Settings modal) to show formulas as raw source instead.
- Tags: inline `#tag` (nested with slashes, like `#project/active`) and frontmatter `tags:` are highlighted and indexed across the workspace. Cmd/Ctrl+click a tag, or a tag pill in Properties, to pick from every document that carries it. Pure numbers (`#1234`), hex colors (`#2563eb`), headings, URL fragments, wikilink headings, code, and math are never tags.
- Tag autocomplete: typing `#` plus a few letters mid-line suggests existing workspace tags.
- Sidebar Tags section listing every workspace tag with its document count; click one to find its documents.
- Setting `mikedown.tags.enabled` (also in the Settings modal) to turn tags off.

## [2.11.0] - 2026-09-26

### Changed

- The review prompt is now a note inside the editor shown after a real editing session, never at startup (startup toast removed).

### Added

- Support MikeDown command and sidebar link (dismissible, plus the `mikedown.support.showSidebarLink` setting).
- About tab section for supporting the project.
- Slash command menu — type `/` at the start of a line (or after whitespace) to insert blocks: headings (`/h1`–`/h6`), lists, callouts, tables, code blocks, links, images (via an `/image` file picker), properties (`/properties`), and date/time (`/date`, `/datetime`). Includes a "Turn off slash commands" option in the menu itself and a "Type / for commands…" placeholder on empty documents.
- Settings `mikedown.slashCommands.enabled`, `.dateFormat` (`iso` | `long`), and `.timeZone` (`local` | `UTC` | IANA name) to configure the slash command menu.

## [2.10.4] - 2026-08-31

### Fixed

- **`<` and `>` are no longer mangled into `&lt;` and `&gt;`.** The markdown serializer ran every run of plain text through an HTML escaper, so `jobs/<job>/<slug>` was written to disk as `jobs/&lt;job&gt;/&lt;slug&gt;` — and re-rendered that way everywhere else. Angle brackets are now left alone unless a markdown parser would actually consume them (a `<https://…>` or `<name@host>` autolink, or a raw HTML tag when HTML is enabled), in which case they get a proper backslash escape instead of an entity. Inline code and fenced code blocks were never affected and still aren't. (#5)
- **No more stray `\` at the end of soft-wrapped lines.** Every line break inside a paragraph, blockquote, or list item picked up a trailing backslash on save. A bare newline already round-trips as a line break, so the backslash is gone; it's still emitted where it carries meaning (two line breaks in a row, or when `breaks` handling is off). A line break followed by text starting with `-`, `>`, `#`, or `1.` now escapes that marker instead of silently splitting the paragraph into a new list, quote, or heading. (#5)
- **`&amp;` and other character references survive a round-trip.** A literal `&amp;` in the source used to decay to `&` on the next save. (#5)
- **A `|` typed into a table cell no longer breaks the table.** It's escaped as `\|` on save. (#5)
- **Source-mode edits are no longer discarded when you save before switching back.** Saving while in source mode (`Cmd+/` / `Ctrl+/`) rebaselined the editor's copy of the document, so toggling back to WYSIWYG skipped reloading it and quietly restored the pre-edit content — the next keystroke then wrote that stale document over the file. The source/WYSIWYG comparison is now against the text CodeMirror was actually opened with. (#5)

## [2.10.3] - 2026-08-28

### Added

- **Paste Without Formatting (`Cmd+Shift+V` / `Ctrl+Shift+V`).** Drops all clipboard markup and inserts plain text — no links, no bold, no heading levels carried over from a browser copy. Available as `MikeDown: Paste Without Formatting` and remappable from the Keyboard Shortcuts UI. (#4)

### Fixed

- **Bare filenames are no longer autolinked.** `build.sh`, `notes.md`, and `lib.rs` were turned into links because their extensions collide with country-code top-level domains. Text with an explicit scheme, a `www.` prefix, an `@`, or a non-file-extension domain still autolinks as before. (#4)

## [2.10.2] - 2026-08-24

### Added

- **List toggle shortcuts and sidebar keyboard shortcut.** Four new commands available from the keyboard: `Cmd+.` / `Ctrl+.` toggles a bullet list, `Cmd+3` / `Ctrl+3` toggles an ordered list, `Cmd+8` / `Ctrl+8` toggles a task list, and `Cmd+\` / `Ctrl+\` shows or hides the in-editor sidebar. All shortcuts are active when a MikeDown editor tab is focused; list toggles no-op in source mode, and the sidebar toggle works in both modes. Each command is remappable via VS Code's **Keyboard Shortcuts** UI (`Cmd+K Cmd+S` / `Ctrl+K Ctrl+S`, search "mikedown") so you can override the defaults with your own bindings — no custom preference area needed.
- **Hotkeys tab in the in-editor settings.** The settings gear now includes a read-only reference of every MikeDown keyboard shortcut, with a **Customize in VS Code…** button that opens the Keyboard Shortcuts UI pre-filtered to "mikedown".

### Fixed

- **`Ctrl+Tab` no longer indents a list item while switching tabs.** The editor's Tab handling (table cell navigation and list indent/outdent) ignored modifier keys, so VS Code's tab switch also sank an indent into the document. Any Tab combination with Ctrl, Cmd, or Alt now passes through to VS Code untouched.

## [2.10.1] - 2026-08-19

### Fixed

- **The editor loads again in WSL, Dev Container, and other remote sessions.** 2.10.0's remote print fix told VS Code it *preferred* to run MikeDown on the local machine (`extensionKind` order), which handed the editor `vscode-remote://` file URIs. The diff-view detector treated any non-`file://` URI as a git diff, tried to show one, warned "No git history found for this file," and closed the panel — so remote files never opened at all. The extension now prefers running on the remote side again (where the 2.10.0 loopback print fix was designed to operate), and the diff detector only reacts to genuine diff schemes instead of everything non-local. Local sessions are unchanged.

## [2.10.0] - 2026-08-13

### Added

- **Spell checking in the WYSIWYG editor.** Misspelled words now get a wavy underline, and right-clicking one offers up to five corrections plus **Add to Dictionary** and **Ignore**. VS Code turns off the browser's built-in spell checker for every webview, which is why MikeDown's editor never showed squiggles even when the plain text editor did — so MikeDown now ships its own hunspell dictionaries and checks entirely offline. Code blocks (including mermaid), inline code, links, and `[[wikilinks]]` are left alone, and the checker skips the word you're in the middle of typing. Choose US or UK English with `mikedown.spellCheck.language`, keep your own word list in `mikedown.spellCheck.userWords` (words you've already taught the Code Spell Checker extension are honoured too), or turn the whole thing off with `mikedown.spellCheck.enabled`. All four settings live in the new **Spelling** tab of the in-editor settings.
- **First-run prompt to set MikeDown as your default `.md` editor.** VS Code opens `.md` files in its built-in text editor unless told otherwise, so new installs of MikeDown didn't do anything until you found VS Code's **Reopen Editor With…** menu yourself. MikeDown now offers to set itself as the default the first time it activates — "Yes" writes `workbench.editorAssociations` for you, "Not now" and "Don't ask again" leave things as they are. Missed the prompt? Run **MikeDown: Make MikeDown the Default Markdown Editor** from the Command Palette at any time. Documented above the fold in the README.

### Changed

- **The custom dictionary in the Spelling tab now scales past a handful of words.** It was a flat cloud of chips in insertion order, which stopped being usable somewhere around a dozen words and was unreadable at a hundred. The list is now sorted alphabetically (case-insensitively) at display time — the saved `mikedown.spellCheck.userWords` keeps its own order, so opening the settings no longer churns your `settings.json` — and once there are eight or more words a filter box appears above it with a live count (`12 of 87`), so a filtered view never reads as "my words vanished". Past 25 words the chip cloud gives way to a columned list, one word per row, because wrapped chips of varying width defeat an alphabetical scan no matter how well sorted they are — at 100 words that's four columns and about thirteen rows in view instead of twenty rows of ragged pills. Removal is hover-revealed there rather than a hundred always-on × glyphs. Empty results say whether the dictionary is empty or the filter simply matched nothing. Words inherited from the Code Spell Checker extension (`cSpell.words`) are still merged in read-only, now as dashed chips with a tooltip explaining where to edit them. Removing a word after filtering or sorting used to delete whichever word happened to sit at that position in the underlying list — a different word than the one you clicked; removal now goes by value. Keyboard users get labelled filter and remove controls, Escape clears the filter without closing the settings, and focus lands on the neighbouring chip after a removal.
- **Spell checking now ships off by default** (`mikedown.spellCheck.enabled`). Turn it on in the editor's Settings → Spelling tab or in VS Code settings.

### Fixed

- **View in Browser and Print / Export as PDF now work over remote connections.** In a Dev Container, WSL, SSH, or Codespaces session the extension runs on the remote machine, so the page it handed to your browser was a `vscode-remote://` link your local OS couldn't open — Windows answered with "Get an app to open this 'vscode-remote' link" and nothing opened. MikeDown now detects a remote session and serves the rendered page over a forwarded loopback port instead, so the local browser opens it normally and printing behaves the same as it does locally. Images and in-document anchor links resolve through the same channel. If the browser still can't be reached, MikeDown offers to save the HTML and tells you where it landed rather than failing silently. Local sessions are unchanged.

## [2.9.0] - 2026-07-31

### Added

- **`[[Wikilink]]` support with name-based resolution.** Obsidian-style `[[Note]]` links are resolved by filename across the workspace, so they keep working when a file moves. `[[Note]]`, `[[Note|alias]]`, and `[[Note#heading]]` all convert as you type and round-trip cleanly back to `[[...]]` in the markdown source. When several files share a name, the closest one wins (same folder first, then nearest in the tree); genuinely ambiguous links still work but are marked with a dotted underline and a hover hint. Typing `[[` opens inline filename autocomplete, backlinks recognize wikilinks alongside regular markdown links, and the opt-in `mikedown.wikilink.createOnClick` setting lets you Cmd+Click an unresolved link to create that file and open it.

### Fixed

- **Links inside exported HTML and printed PDFs now work.** In-document `#anchor` links — tables of contents, "back to top" links, cross-references between sections — were dead in every export path. Two things were wrong: the exported HTML carried no `id` attributes on its headings, so the anchors had nothing to land on, and every link was stamped with `target="_blank"`, so clicking one opened a blank tab instead of scrolling. Headings now get GitHub-style anchor ids (identical to the ones the editor itself generates), and same-document links open in place. Affects **Export as HTML**, **View in Browser**, and **Print / Export as PDF**.

## [2.8.0] - 2026-06-28

### Added

- **Table column alignment that actually saves.** The table toolbar's Align Left / Center / Right buttons now set alignment for the whole column and write it to the markdown delimiter row (`:---:`, `---:`), so it survives save and reload. Left is the GFM default and stays a plain `---`. The active alignment is highlighted as you move between columns. Previously these buttons were no-ops — the alignment was neither displayed nor persisted.
- **Toggle header row** and **merge / split cells** in the table toolbar and right-click menu. Merged cells can't be expressed in GFM, so a table containing them is saved as an HTML `<table>` block. (That block did not reload as a table; both were removed in a later release.)

### Changed

- **Larger, clearer table toolbar.** Bigger buttons and icons, and fast hover tooltips that name each action, so the table controls are easier to discover and read.

## [2.7.0] - 2026-06-26

### Added

- **Renaming a heading fixes the links that pointed at it.** When you rename a heading, links that referenced its old `#anchor` would silently break. MikeDown now detects the rename and repairs the references: in-document table-of-contents links are fixed automatically inside the editor, and cross-file links in other markdown files are updated too. A new setting, `mikedown.headingRename.updateLinks` (`ask` / `always` / `never`, default `ask`), controls whether cross-file links are fixed automatically or after a prompt that names the affected files. Renames where the heading name is duplicated in the document are left alone (with a warning), since the right target is ambiguous.

## [2.6.2] - 2026-06-15

### Fixed

- **Backlinks no longer come up empty after a window reload.** The workspace backlink scan runs in the background on activation; a reopened editor could finish loading before the scan completed and would then show no backlinks until the next save. The index now refreshes every open editor as soon as the scan finishes.

### Changed

- **Backlinks from the same document are grouped.** A source document that links here more than once now shows as a single collapsible row with a count (e.g. `notes.md (4)`) instead of repeating the filename; expand it to see each individual link. The section badge counts distinct documents.
- **Clicking a backlink keeps your place.** Backlinks now open the source document to the side rather than replacing the current tab.
- **Clicking a backlink jumps to that exact link.** The opened document scrolls its rendered body to the specific link that points back here — including the correct one when a document links back several times — and briefly highlights it.

## [2.6.1] - 2026-06-11

### Fixed

- **Table-of-contents links to headings with special characters now scroll correctly.** The internal anchor-ID generator now matches GitHub exactly: consecutive hyphens are preserved and trailing hyphens are kept. Previously, headings containing stripped punctuation between words (e.g. `Memory & Hardware`, `Instruct / Chat`, `MXFP4 / MXFP8`) generated a single hyphen instead of GitHub's double hyphen, so any GitHub-style `#anchor` link to them silently failed to navigate.
- **First line of a multi-line code block no longer looks indented** ([#2](https://github.com/mikejoseph23/mikedown/issues/2)). The inner `<code>` is inline and carried `0.4em` of horizontal padding, which on an inline element lands only at the start of the first line — nudging it ~one character right of the lines below. Its horizontal padding is now zeroed; the line-highlight background and syntax colors are unchanged.

### Changed

- **Faster anchor-link scrolling in long documents.** Jumping to a heading now eases over a fixed, distance-capped duration instead of the browser's native smooth scroll, whose duration grew with distance and made long-document jumps crawl. Respects `prefers-reduced-motion`.

## [2.6.0] - 2026-05-31

### Added

- **Mermaid diagram rendering.** ```` ```mermaid ```` fenced blocks render as live SVG diagrams in the WYSIWYG view (flowcharts, sequence, class, state, gantt, pie, ER, and more). Click a diagram to reveal and edit its source; click away to re-render. Invalid syntax shows the source with an inline error so nothing is lost. Honors the editor light/dark theme. Toggle via the gear menu (Markdown tab) or `mikedown.renderMermaidDiagrams` (default on). Rendering is fully offline — mermaid is bundled, no network access.

## [2.5.2] - 2026-05-25

### Added

- **Share dropdown in the toolbar.** View in Browser and Print / Export as PDF are now grouped under a single Share button to keep the right-side utility cluster focused. Select All stays standalone — it's a selection action, not export.
- **Periodic "enjoying MikeDown?" toast.** A single low-frequency information toast (Review · Share · Feedback · Stop asking) that only appears after ≥7 days of install and ≥3 documents opened in MikeDown. Dismissal backs off on a 14 → 30 → 60 → 90 day ladder; any call-to-action click resets the schedule to 30 days; Stop-asking is permanent. State persists per-install in `globalState`.

### Removed

- **Inert Diff toggle button** in the toolbar (it had been disabled — opacity 0.3 / no pointer events). The underlying `MikeDown: Show Git Diff` command stays available from the command palette and the editor-title context menu.
- Three orphaned `button[data-action="diffToggle"]` DOM lookups that were running on every diffStatus / diffData broadcast.

## [2.5.1] - 2026-05-24

### Fixed

- **Sidebar auto-collapse on empty Properties.** Opening a document with no frontmatter now correctly initializes the Properties section as collapsed (matching the Backlinks behavior). Previously, a message-order race between `update` and `sidebarState` caused Properties to render expanded with the "+ Add property" affordance visible even on docs with no saved collapse preference. The auto-collapse rule is also now genuinely per-section — toggling Outline no longer silences the empty-state auto-collapse for Properties or Backlinks.

## [2.5.0] - 2026-05-24

### Added

- **Settings modal: five tabs.** The in-editor Settings modal (toolbar gear) is now organized into vertical tabs — **Appearance** (font, content width, sidebar defaults), **Behavior** (default editor, link click behavior, auto-reload, theme toggle scope), **Markdown** (normalization + bold/italic/list/heading marker styles), **Images** (paste + resize), **About** (version, license, GitHub / changelog / issue links) — instead of one long scrolling list. Active tab is remembered for the session.
- **Sidebar pin button.** A pin icon in the sidebar header toggles "pinned open" vs "start hidden." Pinned state shows a filled blue pill background; unpinned shows an outlined/tilted icon. Clicking the pin persists the new default to `mikedown.sidebar.visibility` so newly-opened documents inherit it.
- **Sidebar position toggle in the header.** A small arrow button next to the pin flips the sidebar to the opposite side instantly (per-document; the Settings tab still controls the default for new documents).
- **Sidebar discovery toggle now uses a layout icon.** The collapsed-state toggle in the corner renders as a sidebar-pane SVG (with the active side filled) instead of a hamburger glyph.
- **Sidebar footer is now two lines.** Top line: `Modified … ago`. Bottom line: `N words · N chars · N min read`. Footer text is more legible in light mode.
- **"Apply to open documents" button.** In Settings → Appearance, a subtle button next to the sidebar defaults pushes the saved defaults onto every open MikeDown panel on demand — without reloading them.
- **Selection word/char count in the status bar.** When you select text, a status-bar item shows `N words · N chars selected` alongside the document totals.
- **Editable Properties section.** Frontmatter rows in the sidebar Properties section are now inline-editable — click a key or value to edit, hit Enter to commit, Esc to cancel; a "+ Add property" affordance lives at the bottom. Round-trips to YAML in the document's frontmatter via a shared parser/serializer (`src/frontmatterYaml.ts`), so the source markdown stays clean.
- **Smart section defaults on open.** When a document opens with no saved collapse preference, Properties and Backlinks each auto-collapse if empty and auto-expand if they have content. The moment you manually toggle any section, your preference takes over and persists per-doc.

### Changed

- **Sidebar section order: Outline / Backlinks / Properties / Footer.** Outline anchors the top so its header controls (position toggle, pin, close) sit where they're easy to reach. Properties is always present at the bottom (even with no frontmatter — shows a subtle "No properties." placeholder or the "+ Add property" affordance in editable mode).
- **Source-mode toolbar lockout.** Switching to raw-markdown view (`Cmd+/`) now disables every toolbar action that would mutate the underlying ProseMirror doc — bold/italic/lists/headings/images/etc. — so they don't silently apply to the hidden WYSIWYG view. The `sourceToggle` button itself shows as active in source mode.
- **Status bar stats are always-on again for markdown documents.** Word count, character count, and reading-time items are shown whenever a markdown doc is the active editor (custom or plain text), and follow focus across MikeDown tabs. Earlier in 2.5 development they were briefly removed in favor of the sidebar footer alone, but the sidebar is now per-instance and can be hidden, so the status bar is back as the always-visible fallback.
- **Sidebar state is now per-instance.** Position and width changes made via the sidebar header / resize handle stay local to that document instead of broadcasting to every open MikeDown tab. Persisted settings act as seeds for newly-opened documents.
- **Sidebar visibility went binary.** `mikedown.sidebar.visibility` now accepts `always` | `never` only — the `remember` (per-document last-known) mode and its globalState map were removed because they produced confusing cross-document behavior. Existing user configs storing `remember` are auto-migrated to `never` on first launch.
- **Outline sidebar now defaults to the right side.** Existing installs with no explicit `mikedown.sidebar.position` saved will see the sidebar move to the right on next open — set it back to `left` in the Settings modal if you prefer the previous position.
- **Settings renamed: `mikedown.outline.*` → `mikedown.sidebar.*`.** The sidebar hosts more than the outline now (Properties, Backlinks, footer), so the keys were renamed to match. Existing values (`mikedown.outline.visibility`, `.width`, `.position`) are auto-migrated to the new keys on first launch — no action needed.
- **Marketplace screenshots refreshed for 2.5.** The README and the bundled `.vsix` assets now reflect the redesigned sidebar, toolbar, and status bar — the previous shots were from 1.x.

## [2.3.3] - 2026-05-23

### Fixed

- **Inline images on the same line stay on the same line.** Multiple `![]()` images separated by spaces on one markdown line (e.g. a row of shields.io badges) now render side-by-side in one paragraph, matching GitHub. Previously each image was promoted to its own block — the TipTap Image extension defaults to block-level, and a `display: block` CSS rule reinforced it. Image nodes are now configured `inline: true` and styled `display: inline-block`

## [2.3.2] - 2026-05-23

### Fixed

- **External `https:` images now render.** Shields.io badges, raw GitHub images, and any other remote image referenced with an `https://…` URL render in the editor instead of showing as broken-image placeholders. The webview's Content-Security-Policy only listed `${webview.cspSource} data:` for `img-src`, which is enough for local images (rewritten to the cdn host by `asWebviewUri`) but blocked everything else. CSP now includes `https:`, matching VS Code's built-in markdown preview

## [2.3.1] - 2026-05-21

### Fixed

- **Percent-encoded relative links now resolve.** Clicking a markdown link like `[x](../folder/My%20File%20%28v2%29.md)` opens the file instead of silently failing. The host was passing the encoded href straight to the filesystem, so it looked for a file literally named `My%20File%20%28v2%29.md`. The angle-bracket form `<...>` was the only workaround. The broken-link checker had the same bug and would false-positive on encoded paths

## [2.3.0] - 2026-05-20

### Changed

- **Sidebar consolidation.** Every per-document surface now lives in the in-editor sidebar (the panel you open with the `≡` toggle), in this order top-to-bottom: Properties → Outline → Backlinks → metadata footer
- The dedicated MikeDown activity-bar icon has been removed. The Backlinks tree-view that lived there is gone — the same list now renders inline in the in-editor sidebar. One panel per document, no extra activity-bar real estate consumed

### Added

- **Highlight / mark.** Surround text with `==…==` to render it with a yellow highlight (`<mark>`). New toolbar button (highlighter icon), right-click → **Highlight**, and **Cmd+Shift+H** / **Ctrl+Shift+H** all toggle it on the current selection. Round-trips cleanly to `==text==` in saved markdown so GitHub renders it the same way. Light and dark mode each get a tuned background tint
- **Emoji shortcodes + picker.** Type `:smi` and an inline autocomplete popup shows up to 8 matching shortcodes — arrow keys + Enter inserts; Esc dismisses. A new top-level **Emoji** button on the toolbar (and **Cmd+;** / **Ctrl+;**, and right-click → **Insert Emoji…**) opens a searchable picker with category sections (Smileys, People, Animals, Food, etc.) and a Recents row pinned at the top, persisted in localStorage. Full GitHub shortcode set supported
- **Backlinks section in the in-editor sidebar.** Stacks below the outline as a collapsible section with a header count badge (e.g. `Backlinks (3)`). Click any entry to jump to that file. Updates live as the workspace-wide backlink index changes (save / create / delete) — no manual refresh
- **Properties section** rendered from YAML frontmatter when present. Keys in muted color, values normal; arrays like `tags: [foo, bar]` render as inline pills; dates show literally as written. The section is absent — not just empty — when the document has no frontmatter, placed above the Outline so it mirrors the document order. Collapsed state is persisted per-document
- **Sidebar footer metadata strip** showing relative modified time, word count, and estimated reading time (e.g. `Modified 2 days ago · 1,245 words · 6 min read`). Word count + reading time update live as you type, modified time refreshes on save and ticks once a minute. Reuses the same word-counting helper as the status bar so the numbers always match

## [2.1.0] - 2026-05-20

### Added

- **GitHub-style callouts / admonitions.** Blockquotes whose first line is `> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, or `[!CAUTION]` now render as styled, icon-prefixed panels in WYSIWYG mode. Each kind has its own accent color and icon (light + dark mode); the marker line is hidden from the editing surface so the body reads as normal blockquote content
- Insert a callout from the toolbar **Lists & Blocks** dropdown — a row of color-coded badges lets you pick the kind directly, no need to remember the marker syntax
- Right-click anywhere in the editor and choose **Callout → Note / Tip / Important / Warning / Caution** for the same picker from the canvas
- Round-trips cleanly: opening a file with `> [!WARNING]` parses to a callout, saving writes the canonical GFM marker back. Lowercase markers like `[!note]` are accepted on parse and normalized to uppercase on save. Unknown kinds (`[!FOOBAR]`) fall back to a plain blockquote so no content is lost

## [2.0.0] - 2026-05-20

### Added

- **In-editor document outline sidebar — the headline 2.0 feature.** Click the small `≡` icon in the top-left of any MikeDown tab to reveal a compact, per-document outline that lists every heading in the file. The active section follows your cursor *and* the scroll position (so jumping via an in-document anchor link keeps the outline in sync), with a left accent bar + bold styling for the current heading and auto-scroll inside the sidebar to keep it visible. Click any heading to jump straight to it
- Drag the right edge of the outline to resize it (160–360px, persisted globally so the width sticks across files and themes)
- New **Document Outline** preference in the in-editor settings modal: *Always show* · *Always hide* (default) · *Remember per document*. Also exposed as `mikedown.outline.visibility` and `mikedown.outline.width` in VS Code settings

### Notes

- Why a major version bump? The outline reshapes how you navigate long documents inside MikeDown and is the first surface in the editor that mounts a sibling pane alongside the editing area — it's a genuinely new mode of working with the editor, not a tweak
- VS Code's built-in **Outline** view still can't be populated for custom editors (it binds to `activeTextEditor`, which is `undefined` for webview-based editors — tracked upstream as `microsoft/vscode#105448`). An in-editor sidebar sidesteps the limitation entirely, gives each open document its own outline, and unlocks the per-file scroll-spy and active-item auto-scroll behavior that wouldn't be possible inside VS Code's pane

## [1.8.0] - 2026-05-19

### Added

- Word count, character count, and estimated reading time now appear in VS Code's status bar while a MikeDown editor tab is focused. Stats update live as you type and follow you across panels — reading time assumes a 225 WPM reading pace
- A README "Enjoying MikeDown?" section nudging happy users to tell a friend or co-worker, or [leave a review on the Marketplace](https://marketplace.visualstudio.com/items?itemName=interapp.mikedown-editor&ssr=false#review-details)
- New top-level `BACKLOG.md` capturing future feature ideas (math/LaTeX, Mermaid diagrams, footnotes, callouts, slash commands, wiki-links, and more) so the parking lot is visible to anyone browsing the repo

## [1.7.1] - 2026-05-18

### Added

- Click the language pill in the top-right of any code block to open a searchable language picker. Lists ~190 lowlight-supported languages with a curated top set (json, javascript, typescript, python, bash, etc.), accepts free-text input for any identifier, and offers "Clear language" to remove the fence tag. Round-trips cleanly to source mode
- Right-click inside a code block now shows a tailored menu (Set language…, Copy code, Delete code block) instead of the generic formatting menu — useful for blocks with no language yet (no pill to click)
- Right-click context menu on regular content is now compact: Heading, List, and Insert are grouped into hover submenus so it fits on smaller windows. Submenus mark the currently active heading level / list type and auto-flip when they would overflow the viewport

## [1.7.0] - 2026-05-17

### Added

- Hover over a code block to reveal a **Copy** button in the top-right corner — one click copies the block's contents to the clipboard, with a brief "Copied!" confirmation. Works for every fenced code block regardless of language

## [1.6.0] - 2026-05-06

### Added

- Paste an image (Cmd/Ctrl+V) or drag an image file into the editor to save it next to your document and insert a markdown image link automatically. Closes [#1](https://github.com/mikejoseph23/mikedown/issues/1)
- Seven `mikedown.imagePaste.*` settings to control the destination folder, filename pattern, path style, alt-text behavior, and max size limit. Defaults: save to `images/` next to the document, name as `${docName}-${timestamp}.${ext}`, insert a relative path with empty alt text, reject pastes over 10 MB
- Drag-and-drop image files into the editor uses the same pipeline as paste
- Right-click an image to access Resize 75% / 50% / 25% presets — useful for downscaling Mac high-DPI screenshots that paste in at 2× physical size. Resizes happen client-side via `<canvas>` and write through to disk. SVG and GIF are excluded (canvas can't preserve animation/vector form)
- New `mikedown.imageResize.overwrite` setting (default `true`) controls whether resizes overwrite the original file or write a sibling like `foo-50pct.png` and update the markdown link to point at it. Exposed in both VS Code's Settings UI and the in-editor settings modal
- On save, MikeDown now deletes images that fell out of the document and live inside the configured `imagePaste.folder` — but only if (a) the file was pasted in this session OR its filename matches the configured `filenamePattern` shape (so user-curated assets like `logo.png` are never touched), and (b) no other markdown file in the workspace still references it. Helps keep `images/` folders from accumulating committed-but-unused screenshots. Toggle off with `mikedown.imagePaste.cleanupUnreferenced`

### Fixed

- Image paths in saved markdown no longer leak the session-scoped `https://*.vscode-cdn.net/...` URI used for in-editor display — round-tripping a file with relative image paths now preserves the original `images/foo.png` form on disk
- Cache-bust query strings appended to webview image URIs (used to force the browser to re-fetch an overwritten file after resize) are stripped before path resolution so they never leak into the saved markdown

## [1.5.2] - 2026-05-06

### Fixed

- Email autolinks (`<user@example.com>`) no longer get rewritten as `[user@example.com](mailto:user@example.com)` on open, which had been marking unmodified files dirty
- Email and other non-HTTP scheme links (`mailto:`, `tel:`, etc.) are no longer flagged with a red "Broken link" squiggle — they're handed to the OS instead of validated as relative file paths
- Cmd/Ctrl+Click on a `mailto:` link now opens the user's default mail client; `tel:` links open the dialer
- Right-click menu on email links shows "Send Email" / "Copy Email Address" (with the `mailto:` prefix stripped) instead of generic "Open Link" / "Copy Link"

## [1.5.1] - 2026-05-04

### Changed

- Single newlines inside a paragraph now render as visible line breaks (matches Typora / Obsidian / GitHub-flavored rendering). Previously a single `\n` was treated as a CommonMark soft break and collapsed to a space, so a three-line block like `**To:** … / **From:** … / **Subject:** …` rendered as one wrapped line
- Increased paragraph spacing in the WYSIWYG view from 0.75em to 1em for clearer separation between blocks

### Fixed

- Toggling to source mode on an unmodified file now shows the file's bytes verbatim instead of the round-tripped serialization. Soft-break newlines, trailing whitespace, and other markdown details that don't survive the ProseMirror parse/serialize cycle are preserved
- Toggling source → WYSIWYG with no source-side edits no longer needlessly reloads the WYSIWYG editor when the only difference is round-trip lossiness — preserves PM's undo history and keeps the saved-state baseline intact

## [1.5.0] - 2026-04-22

### Added

- Drag-to-reorder for task-list items — hover a task item to reveal a handle to the left of the checkbox, then drag to reorder within a list or move to another task list. Dropping into a paragraph or bullet list inserts a new task list as a sibling so the task-item type is preserved

## [1.4.0] - 2026-04-22

### Added

- Find & replace now works in source mode — same bar, same options (match case, whole word, regex), highlights and cycles matches inside CodeMirror
- Cursor position is preserved when toggling between WYSIWYG and source mode (snippet-search based mapping handles markdown syntax characters correctly)

### Fixed

- Undo / redo now route to the correct editor based on current mode — previously clicking the toolbar Undo button (or using Cmd+Z in source mode) would target the hidden WYSIWYG state instead of what the user was looking at
- Cmd+/ no longer wraps the current line with `<!-- -->` before switching modes — CodeMirror's default keymap binding for toggle-line-comment was firing alongside the mode toggle
- Pressing Undo immediately after opening a file no longer blanks the document — TipTap's `setContent` and CodeMirror's initial load both added a history entry that the first Cmd+Z would revert through
- Undoing every edit back to the post-open state now correctly clears the "modified" indicator so closing the file doesn't prompt to save

## [1.3.2] - 2026-04-21

### Fixed

- Source view no longer truncates the bottom of long documents — an inline `height:100%` on the source container was combining with its `top:40px` positioning to push the scroller 40px past the viewport, hiding the last lines

## [1.2.1] - 2026-04-14

### Fixed

- Relative-path markdown links like `[Planning](Planning/README.md)` are no longer silently stripped on open — TipTap's default link-URI validator contained a regex bug that rejected any bare `word/word` href, which made in-repo link trees render (and re-save) as plain text

## [1.2.0] - 2026-04-11

### Added

- Custom hover tooltips on all toolbar buttons — every non-dropdown icon now shows a labeled, themed tooltip on hover (VS Code webviews don't reliably render native HTML `title` tooltips, so the labels previously weren't visible)

## [1.1.4] - 2026-04-10

### Fixed

- Find (Ctrl/Cmd+F) in WYSIWYG mode now correctly highlights every match across headings, lists, and other block types — previously, a bug in the text-offset → ProseMirror position mapping caused most matches to collapse onto the last text node so only one garbled highlight was rendered
- Find bar Next / Previous (↑ / ↓ buttons and Enter / Shift+Enter) now scrolls the active match into view instead of moving the editor cursor, so the toolbar no longer flips its "Text Format" indicator to H1/H2/list when stepping through matches
- Clicking the find bar's arrow buttons no longer steals focus from the find input, so keyboard navigation keeps working after a click

## [1.1.3] - 2026-04-10

### Changed

- Expanded the Getting Started section of the marketplace listing with first-time use instructions, how to set MikeDown as the default markdown editor in VS Code, and how to set VS Code as the default `.md` handler in macOS Finder and Windows File Explorer

## [1.1.2] - 2026-04-10

### Changed

- Refreshed marketplace listing copy with a sharper tagline and a more confident "Why MikeDown?" pitch
- Updated marketplace categories (added "Notebooks") and search keywords ("writing", "notes")
- Removed "Preview" badge from the marketplace listing

### Fixed

- Bundled screenshot assets into the published `.vsix` so listing images render even when GitHub is unreachable

## [0.1.0] - 2026-03-01

### Added

- **WYSIWYG Editor** — True live preview editing for Markdown files in VS Code
- **Full GFM Support** — Headings, bold, italic, strikethrough, links, images, tables, task lists, blockquotes, code blocks, horizontal rules
- **Toolbar** — 21-button formatting toolbar with keyboard shortcuts (Cmd+B, Cmd+I, etc.)
- **Source Mode Toggle** — Switch between WYSIWYG and raw Markdown (Cmd+/) with CodeMirror 6
- **Smart Paste** — Converts rich HTML from Google Docs, Word, Slack, and web pages to clean Markdown
- **Find & Replace** — Floating bar with regex, match case, whole word, replace/replace all (Cmd+F/H)
- **Context Menu** — Right-click context menu for text, links, tables, and images
- **Table Grid Picker** — Visual grid dialog for inserting tables of any dimension
- **Table Toolbar** — Contextual toolbar for row/column operations and cell alignment
- **Export** — Export to HTML, print/PDF via browser, copy as rich text
- **Image Handling** — Inline rendering with viewport scaling and click-to-edit popover
- **Link Navigation** — Cmd+Click to open links, internal anchor navigation, GitHub-style anchor IDs
- **Broken Link Detection** — Visual indicators (red underline) for links to missing files or anchors
- **Backlinks Panel** — Explorer panel showing all files that link to the current document
- **Link Autocomplete** — Workspace file and heading anchor suggestions when creating links
- **Frontmatter** — Collapsible YAML frontmatter block preserved through all operations
- **Code Block Highlighting** — Syntax highlighting via lowlight (192 languages)
- **Document Stats** — Word count, character count, and reading time in the status bar
- **Theming** — Full VS Code theme integration (dark, light, high-contrast)
- **Settings** — 10+ configurable preferences (font family/size, link behavior, etc.)
- **Auto-Reload** — Silent reload of unmodified files when external changes are detected
- **No-Modify-On-Open** — Files are never modified by simply opening them in the editor

### Technical Notes

- Built on TipTap v2 (ProseMirror-based)
- Uses `tiptap-markdown` for GFM parse/serialize
- CodeMirror 6 for source mode
- Fully offline — zero network calls, no CDN resources
- VS Code Custom Editor API with webview message passing
