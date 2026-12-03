# Localization glossary

Read in full before drafting. The `localize` skill parses two parts of this file: the **Never translated** table (first column) and each **Terms (<locale>)** section's tables (columns English, translation, notes). Everything else is guidance for the translator.

Drafts are marked needs review until a native speaker approves them through the review CSV.

## Never translated

First-party names stay as written in every language; inflect around them, never change them.

| Term | What it is (for translators; never shown in the UI) |
| --- | --- |
| MikeDown | The product name (the editor, the VS Code extension, MikeDown Desktop). |
| Markdown | The format. Never マークダウン, never lower case. |
| VS Code | Visual Studio Code, as Microsoft writes it. |
| GitHub | The site. |
| npm | The package registry, lower case. |

Also kept as-is: Visual Studio Code, GitHub Copilot, Copilot, Git, KaTeX, LaTeX, Mermaid, YAML, HTML, PDF, CSS, JSON, URL, API, Ollama, LM Studio, oMLX, OpenAI, Anthropic, macOS, Linux.

Also never translated, wherever they appear: anything in backticks, a command id (`mikedown.toggleBold`), a setting id (`mikedown.ai.enabled`), an environment variable, a file name or path, a keyboard key (`Ctrl`, `Cmd`, `Shift`, `Enter`, `Esc`, `Tab`), a model or engine name, and markdown syntax (`[!NOTE]`, `==text==`, `[[link]]`).

## Register and style

- Tone matches the source: short, plain, friendly. Do not lengthen it.
- Formal address (vous, Sie, usted) unless a language section says otherwise.
- Sentence case for buttons, menus and headings in languages that use it.
- Placeholders are never altered; with two or more, use positional forms where the format has them.
- Ellipsis is the single character `…`, never three dots.
- Code stays code: text in backticks, option names (`--force`), file names, keys and URLs are copied unchanged.
- A developer's note on a string (its comment) outranks this file for that string.

## Typography

Machine-checked rules live in the skill's `typography.json` (fr, de, ja, zh-Hans and more); a repo adds or replaces a language's rules under `typography` in `localization.json`. Note any house exceptions here.

## Terms (fr)

French. Fill this before drafting so every batch uses the same words.

| English | French | Notes |
| --- | --- | --- |
| <term> | <translation> | <gender, platform wording, why> |

Typography and register: vous; « guillemets » with a narrow no-break space (U+202F) inside them and before ; : ! ?; sentence case (only the first word capitalised).

## Terms (de)

German. Fill this before drafting so every batch uses the same words.

| English | German | Notes |
| --- | --- | --- |
| <term> | <translation> | <gender, platform wording, why> |

Typography and register: Sie; „Anführungszeichen“; no space before punctuation; a spaced en dash, never an em dash.

## Terms (es)

Spanish. Fill this before drafting so every batch uses the same words.

| English | Spanish | Notes |
| --- | --- | --- |
| <term> | <translation> | <gender, platform wording, why> |

Typography and register: tú or usted: <decide once for the product>; opening ¿ and ¡; « » or “ ” quotes; sentence case.

## Terms (ja)

Japanese. Fill this before drafting so every batch uses the same words.

| English | Japanese | Notes |
| --- | --- | --- |
| <term> | <translation> | <gender, platform wording, why> |

Typography and register: です・ます polite form, no honorific excess; full-width punctuation 、。！？： and 「 」 quotes; katakana for established loanwords; no trailing 。 on buttons, menus and labels.

## Terms (zh-Hans)

Chinese (Simplified). Fill this before drafting so every batch uses the same words.

| English | Chinese (Simplified) | Notes |
| --- | --- | --- |
| <term> | <translation> | <gender, platform wording, why> |

Typography and register: 您 or 你: <decide once>; full-width punctuation ，。！？： and “ ” quotes; no 。 on buttons and labels; a space between Chinese and Latin words or numbers: <decide once>.
