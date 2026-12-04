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

French. Wording follows VS Code's French language pack where it has a term.

| English | French | Notes |
| --- | --- | --- |
| Settings | Paramètres | As VS Code. Never « Réglages ». |
| sidebar | barre latérale | f. |
| toolbar | barre d’outils | f. |
| Outline | Plan | m. The document's headings list. |
| Backlinks | Rétroliens | m. pl. |
| Properties | Propriétés | f. pl. The frontmatter fields. |
| frontmatter | frontmatter | m. Keep the English word; « en-tête YAML » only to explain it. |
| tag | étiquette | f. |
| wikilink | lien wiki | m. |
| link | lien | m. |
| heading | titre | m. « Titre 1 », « Titre 2 ». |
| source mode | mode source | m. |
| slash command | commande slash | f. |
| callout | encadré | m. |
| footnote | note de bas de page | f. |
| table of contents | table des matières | f. |
| table | tableau | m. |
| row | ligne | f. |
| column | colonne | f. |
| cell | cellule | f. |
| header row | ligne d’en-tête | f. |
| task list | liste de tâches | f. |
| bullet list | liste à puces | f. |
| numbered list | liste numérotée | f. |
| blockquote | citation | f. |
| code block | bloc de code | m. |
| inline code | code en ligne | m. |
| Bold | Gras | |
| Italic | Italique | |
| Strikethrough | Barré | |
| Highlight | Surlignage | m. Verb: surligner. |
| Find and replace | Rechercher et remplacer | Infinitive for commands. |
| spell check | vérification orthographique | f. |
| dictionary | dictionnaire | m. |
| theme | thème | m. « clair », « sombre ». |
| emoji | emoji | m., plural « emojis ». |
| image | image | f. |
| paste | coller | |
| export | exporter | |
| print | imprimer | |
| keyboard shortcut | raccourci clavier | m. « Hotkeys » too. |
| word count | nombre de mots | m. |
| engine | moteur | m. An AI engine: « moteur d’IA ». |
| model | modèle | m. |
| AI | IA | f. |
| local | local | « en local » for "locally". |
| cloud | cloud | m. As VS Code and Microsoft. |
| consent | consentement | m. |
| Rewrite | Réécrire | |
| Summarize | Résumer | |
| Translate | Traduire | |
| Explain | Expliquer | |
| chat | discussion | f. As VS Code's Chat. |
| documentation base | base documentaire | f. |
| citation | citation | f. In chat answers: « source » when it names the cited section. |
| inline suggestion | suggestion en ligne | f. |
| Activity | Activité | f. The AI Activity panel. |
| routing | routage | m. |
| thinking | réflexion | f. The model's thinking level. |
| API key | clé API | f. |
| Save | Enregistrer | Never « Sauvegarder ». |
| Cancel | Annuler | |
| Delete | Supprimer | |
| Remove | Retirer | When it only takes something off a list. |
| Open | Ouvrir | |
| Close | Fermer | |
| Copy | Copier | |
| Undo | Annuler | « Rétablir » for Redo. |
| document | document | m. |
| file | fichier | m. |
| folder | dossier | m. |
| workspace | espace de travail | m. As VS Code. |
| selection | sélection | f. |
| task | tâche | f. What an AI request is for (rewrite, summary…). |
| request | requête | f. An AI request. |
| server | serveur | m. |
| provider | fournisseur | m. |
| fallback | secours | « modèle de secours », « itinéraire de secours ». |
| token | jeton | m. |
| context window | fenêtre de contexte | f. |
| Insert | Insérer |  |
| Toggle | Activer/désactiver | In command titles: « Activer/désactiver le gras ». |
| Edit | Modifier | Never « Éditer ». |
| Add | Ajouter |  |
| On / Off | Activé / Désactivé | Agree with the noun when it is named. |

Typography and register: vous; infinitive for buttons, menus and commands (« Enregistrer »), never the imperative; « guillemets » with a narrow no-break space (U+202F) inside them and before ; : ! ?; typographic apostrophe ’; sentence case (only the first word capitalised).

## Terms (de)

German. Wording follows VS Code's German language pack where it has a term.

| English | German | Notes |
| --- | --- | --- |
| Settings | Einstellungen | Pl. |
| sidebar | Seitenleiste | f. |
| toolbar | Symbolleiste | f. As VS Code and Microsoft. |
| Outline | Gliederung | f. |
| Backlinks | Rückverweise | m. pl. |
| Properties | Eigenschaften | f. pl. The frontmatter fields. |
| frontmatter | Frontmatter | n. Keep the English word. |
| tag | Tag | n., plural « Tags ». |
| wikilink | Wikilink | m. |
| link | Link | m. |
| heading | Überschrift | f. « Überschrift 1 ». |
| source mode | Quelltextmodus | m. |
| slash command | Slash-Befehl | m. |
| callout | Hinweisblock | m. |
| footnote | Fußnote | f. |
| table of contents | Inhaltsverzeichnis | n. |
| table | Tabelle | f. |
| row | Zeile | f. |
| column | Spalte | f. |
| cell | Zelle | f. |
| header row | Kopfzeile | f. |
| task list | Aufgabenliste | f. |
| bullet list | Aufzählung | f. |
| numbered list | Nummerierte Liste | f. |
| blockquote | Zitat | n. |
| code block | Codeblock | m. |
| inline code | Inline-Code | m. |
| Bold | Fett | |
| Italic | Kursiv | |
| Strikethrough | Durchgestrichen | |
| Highlight | Hervorhebung | f. Verb: hervorheben. |
| Find and replace | Suchen und Ersetzen | |
| spell check | Rechtschreibprüfung | f. |
| dictionary | Wörterbuch | n. |
| theme | Design | n. As VS Code: « helles Design », « dunkles Design ». |
| emoji | Emoji | n., plural « Emojis ». |
| image | Bild | n. |
| paste | Einfügen | |
| export | Exportieren | |
| print | Drucken | |
| keyboard shortcut | Tastenkombination | f. « Hotkeys » too. |
| word count | Wortanzahl | f. |
| engine | Engine | f. An AI engine: « KI-Engine ». |
| model | Modell | n. |
| AI | KI | f. |
| local | lokal | |
| cloud | Cloud | f. |
| consent | Einwilligung | f. |
| Rewrite | Umschreiben | |
| Summarize | Zusammenfassen | |
| Translate | Übersetzen | |
| Explain | Erklären | |
| chat | Chat | m. |
| documentation base | Dokumentationsbasis | f. |
| citation | Quellenangabe | f. |
| inline suggestion | Inline-Vorschlag | m. |
| Activity | Aktivität | f. The AI Activity panel. |
| routing | Routing | n. |
| thinking | Denkaufwand | m. The model's thinking level; « Denken » for the process. |
| API key | API-Schlüssel | m. |
| Save | Speichern | |
| Cancel | Abbrechen | |
| Delete | Löschen | |
| Remove | Entfernen | |
| Open | Öffnen | |
| Close | Schließen | |
| Copy | Kopieren | |
| Undo | Rückgängig | « Wiederholen » for Redo. |
| document | Dokument | n. |
| file | Datei | f. |
| folder | Ordner | m. |
| workspace | Arbeitsbereich | m. As VS Code. |
| selection | Auswahl | f. |
| task | Aufgabe | f. What an AI request is for. |
| request | Anfrage | f. An AI request. |
| server | Server | m. |
| provider | Anbieter | m. |
| fallback | Fallback | m. « Fallback-Modell », « Fallback-Route ». |
| token | Token | n., plural « Tokens ». |
| context window | Kontextfenster | n. |
| Insert | Einfügen |  |
| Toggle | Umschalten | In command titles: « Fett umschalten ». |
| Edit | Bearbeiten |  |
| Add | Hinzufügen |  |
| On / Off | Ein / Aus |  |

Typography and register: Sie; infinitive for buttons, menus and commands (« Speichern »); „Anführungszeichen“; no space before punctuation; a spaced en dash ( – ), never an em dash; compounds with a product name take a hyphen (Markdown-Datei).

## Terms (es)

Latin American Spanish (es-419), formal usted (decided 2026-12-03 for all the owner's products, see `~/.claude/localization-defaults.json`). Wording follows VS Code's Spanish language pack where it has a term, with Latin American vocabulary where Spain differs: computadora (not ordenador), archivo (not fichero), celular (not móvil), presionar (not pulsar), esta Mac. No vosotros forms.

| English | Spanish | Notes |
| --- | --- | --- |
| Settings | Configuración | f. As VS Code. Never “Ajustes”. |
| sidebar | barra lateral | f. |
| toolbar | barra de herramientas | f. |
| Outline | Esquema | m. |
| Backlinks | Retroenlaces | m. pl. |
| Properties | Propiedades | f. pl. The frontmatter fields. |
| frontmatter | frontmatter | m. Keep the English word. |
| tag | etiqueta | f. |
| wikilink | wikienlace | m. |
| link | enlace | m. Never “vínculo”. |
| heading | título | m. “Título 1”. |
| source mode | modo de código fuente | m. |
| slash command | comando de barra | m. |
| callout | aviso destacado | m. |
| footnote | nota al pie | f. |
| table of contents | tabla de contenido | f. |
| table | tabla | f. |
| row | fila | f. |
| column | columna | f. |
| cell | celda | f. |
| header row | fila de encabezado | f. |
| task list | lista de tareas | f. |
| bullet list | lista con viñetas | f. |
| numbered list | lista numerada | f. |
| blockquote | cita | f. |
| code block | bloque de código | m. |
| inline code | código en línea | m. |
| Bold | Negrita | |
| Italic | Cursiva | |
| Strikethrough | Tachado | |
| Highlight | Resaltado | m. Verb: resaltar. |
| Find and replace | Buscar y reemplazar | |
| spell check | revisión ortográfica | f. |
| dictionary | diccionario | m. |
| theme | tema | m. “claro”, “oscuro”. |
| emoji | emoji | m., plural “emojis”. |
| image | imagen | f. |
| paste | pegar | |
| export | exportar | |
| print | imprimir | |
| keyboard shortcut | método abreviado de teclado | m. As VS Code; “atajo” where space is short. |
| word count | recuento de palabras | m. |
| engine | motor | m. An AI engine: “motor de IA”. |
| model | modelo | m. |
| AI | IA | f. |
| local | local | “en local” for "locally". |
| cloud | nube | f. “en la nube”. |
| consent | consentimiento | m. |
| Rewrite | Reescribir | |
| Summarize | Resumir | |
| Translate | Traducir | |
| Explain | Explicar | |
| chat | chat | m. |
| documentation base | base de documentación | f. |
| citation | cita | f. “fuente” when it names the cited section. |
| inline suggestion | sugerencia en línea | f. |
| Activity | Actividad | f. The AI Activity panel. |
| routing | enrutamiento | m. |
| thinking | razonamiento | m. The model's thinking level. |
| API key | clave de API | f. |
| Save | Guardar | |
| Cancel | Cancelar | |
| Delete | Eliminar | |
| Remove | Quitar | |
| Open | Abrir | |
| Close | Cerrar | |
| Copy | Copiar | |
| Undo | Deshacer | “Rehacer” for Redo. |
| document | documento | m. |
| file | archivo | m. Never “fichero”. |
| folder | carpeta | f. |
| workspace | área de trabajo | f. As VS Code. |
| selection | selección | f. |
| task | tarea | f. What an AI request is for. |
| request | solicitud | f. An AI request. |
| server | servidor | m. |
| provider | proveedor | m. |
| fallback | reserva | “modelo de reserva”, “ruta de reserva”. |
| token | token | m., plural “tokens”. |
| context window | ventana de contexto | f. |
| Insert | Insertar |  |
| Toggle | Alternar | In command titles: “Alternar negrita”. |
| Edit | Editar |  |
| Add | Agregar |  |
| computer | computadora | f. Never “ordenador”. |
| phone | celular | m. Never “móvil”. |
| press (a key) | presionar | “Presione Enter”. Never “pulsar”. |
| this Mac | esta Mac | f. |
| On / Off | Activado / Desactivado | Agree with the noun when it is named. |

Typography and register: usted, and impersonal wording where it reads naturally (“No se pudo guardar”); infinitive for buttons, menus and commands (“Guardar”); opening ¿ and ¡; “curly” quotes, never « »; a percent sign with no space (25%); sentence case.

## Terms (ja)

Japanese. Wording follows VS Code's Japanese language pack where it has a term.

| English | Japanese | Notes |
| --- | --- | --- |
| Settings | 設定 | |
| sidebar | サイドバー | |
| toolbar | ツール バー | With the space, as VS Code and Microsoft write it. |
| Outline | アウトライン | |
| Backlinks | バックリンク | |
| Properties | プロパティ | The frontmatter fields. |
| frontmatter | フロントマター | |
| tag | タグ | |
| wikilink | ウィキリンク | |
| link | リンク | |
| heading | 見出し | 「見出し 1」. |
| source mode | ソース モード | |
| slash command | スラッシュ コマンド | |
| callout | コールアウト | |
| footnote | 脚注 | |
| table of contents | 目次 | |
| table | 表 | 「テーブル」 only in compounds where 表 reads badly. |
| row | 行 | |
| column | 列 | |
| cell | セル | |
| header row | ヘッダー行 | |
| task list | タスク リスト | |
| bullet list | 箇条書き | |
| numbered list | 番号付きリスト | |
| blockquote | 引用 | |
| code block | コード ブロック | |
| inline code | インライン コード | |
| Bold | 太字 | |
| Italic | 斜体 | |
| Strikethrough | 取り消し線 | |
| Highlight | ハイライト | |
| Find and replace | 検索と置換 | |
| spell check | スペル チェック | |
| dictionary | 辞書 | |
| theme | テーマ | 「ライト」「ダーク」. |
| emoji | 絵文字 | |
| image | 画像 | |
| paste | 貼り付け | |
| export | エクスポート | |
| print | 印刷 | |
| keyboard shortcut | キーボード ショートカット | "Hotkeys" too. |
| word count | 単語数 | 文字数 for characters. |
| engine | エンジン | An AI engine: 「AI エンジン」. |
| model | モデル | |
| AI | AI | |
| local | ローカル | |
| cloud | クラウド | |
| consent | 同意 | |
| Rewrite | 書き換え | |
| Summarize | 要約 | |
| Translate | 翻訳 | |
| Explain | 説明 | |
| chat | チャット | |
| documentation base | ドキュメント ベース | |
| citation | 引用元 | |
| inline suggestion | インライン候補 | As VS Code. |
| Activity | アクティビティ | The AI Activity panel. |
| routing | ルーティング | |
| thinking | 思考 | The model's thinking level: 「思考レベル」. |
| API key | API キー | |
| Save | 保存 | |
| Cancel | キャンセル | |
| Delete | 削除 | |
| Remove | 削除 | 「除外」 when it only takes something off a list. |
| Open | 開く | |
| Close | 閉じる | |
| Copy | コピー | |
| Undo | 元に戻す | 「やり直し」 for Redo. |
| document | ドキュメント |  |
| file | ファイル |  |
| folder | フォルダー |  |
| workspace | ワークスペース |  |
| selection | 選択範囲 |  |
| task | タスク | What an AI request is for. |
| request | リクエスト | An AI request. |
| server | サーバー |  |
| provider | プロバイダー |  |
| fallback | フォールバック |  |
| token | トークン |  |
| context window | コンテキスト ウィンドウ |  |
| Insert | 挿入 |  |
| Toggle | 切り替え | In command titles: 「太字の切り替え」. |
| Edit | 編集 |  |
| Add | 追加 |  |
| On / Off | オン / オフ |  |

Typography and register: です・ます polite form in sentences, no honorific excess; noun or dictionary form for buttons, menus and commands (「保存」「開く」), no trailing 。 on them; full-width punctuation 、。！？： and 「 」 quotes; a half-width space between Japanese and a Latin word or number (「Markdown ファイル」「3 件」) and between katakana words in a compound, as Microsoft does; katakana for established loanwords, with the long-vowel mark (ユーザー, フォルダー).

## Terms (zh-Hans)

Chinese (Simplified). Wording follows VS Code's Simplified Chinese language pack where it has a term.

| English | Chinese (Simplified) | Notes |
| --- | --- | --- |
| Settings | 设置 | |
| sidebar | 侧边栏 | |
| toolbar | 工具栏 | |
| Outline | 大纲 | |
| Backlinks | 反向链接 | |
| Properties | 属性 | The frontmatter fields. |
| frontmatter | frontmatter | Keep the English word; 文档属性 only to explain it. |
| tag | 标签 | |
| wikilink | 维基链接 | |
| link | 链接 | |
| heading | 标题 | “标题 1”. |
| source mode | 源码模式 | |
| slash command | 斜杠命令 | |
| callout | 提示块 | |
| footnote | 脚注 | |
| table of contents | 目录 | |
| table | 表格 | |
| row | 行 | |
| column | 列 | |
| cell | 单元格 | |
| header row | 标题行 | |
| task list | 任务列表 | |
| bullet list | 无序列表 | |
| numbered list | 有序列表 | |
| blockquote | 引用 | |
| code block | 代码块 | |
| inline code | 行内代码 | |
| Bold | 粗体 | |
| Italic | 斜体 | |
| Strikethrough | 删除线 | |
| Highlight | 高亮 | |
| Find and replace | 查找和替换 | |
| spell check | 拼写检查 | |
| dictionary | 词典 | |
| theme | 主题 | “浅色”“深色”. |
| emoji | 表情符号 | |
| image | 图片 | |
| paste | 粘贴 | |
| export | 导出 | |
| print | 打印 | |
| keyboard shortcut | 快捷键 | "Hotkeys" too. |
| word count | 字数 | 词数 where it counts words next to a character count. |
| engine | 引擎 | An AI engine: “AI 引擎”. |
| model | 模型 | |
| AI | AI | |
| local | 本地 | |
| cloud | 云端 | |
| consent | 同意 | |
| Rewrite | 改写 | |
| Summarize | 总结 | |
| Translate | 翻译 | |
| Explain | 解释 | |
| chat | 聊天 | |
| documentation base | 文档库 | |
| citation | 引用来源 | |
| inline suggestion | 内联建议 | As VS Code. |
| Activity | 活动 | The AI Activity panel. |
| routing | 路由 | |
| thinking | 思考 | The model's thinking level: “思考级别”. |
| API key | API 密钥 | |
| Save | 保存 | |
| Cancel | 取消 | |
| Delete | 删除 | |
| Remove | 移除 | |
| Open | 打开 | |
| Close | 关闭 | |
| Copy | 复制 | |
| Undo | 撤销 | “重做” for Redo. |
| document | 文档 |  |
| file | 文件 |  |
| folder | 文件夹 |  |
| workspace | 工作区 |  |
| selection | 所选内容 | “选中的文本” for selected text. |
| task | 任务 | What an AI request is for. |
| request | 请求 | An AI request. |
| server | 服务器 |  |
| provider | 提供商 |  |
| fallback | 备用 | “备用模型”“备用路由”. |
| token | 令牌 | Model tokens; “token” is not kept in English. |
| context window | 上下文窗口 |  |
| Insert | 插入 |  |
| Toggle | 切换 | In command titles: “切换粗体”. |
| Edit | 编辑 |  |
| Add | 添加 |  |
| On / Off | 开 / 关 |  |

Typography and register: 你 (not 您), plain and direct; full-width punctuation ，。！？：； and “ ” quotes; no 。 on buttons, menus and labels; a half-width space between Chinese and a Latin word or number (“Markdown 文件”“3 个”), none next to full-width punctuation.
