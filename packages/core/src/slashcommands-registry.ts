// Pure slash-command registry and matcher for the Notion-style "/" menu.
//
// This module has NO DOM, NO TipTap, and NO `vscode` imports. It is safe to
// import from both the webview bundle and from plain vitest (node) tests.
// The action each command performs (inserting a heading, opening a picker,
// etc.) is intentionally NOT defined here — M3 (existing-block commands) and
// M6 (properties/date/datetime) map `id` to an action elsewhere, so this
// registry stays pure data plus pure matching logic.

import * as l10n from './shared/l10n';

export type SlashCommandGroup = 'basic' | 'lists' | 'callouts' | 'insert' | 'ai';

export interface SlashCommand {
  /** Stable identifier. Also the primary matchable "name" for ranking. */
  id: string;
  /** Human-readable label shown in the popup (English; tagged with
   *  `l10n.mark`, translated with `l10n.lookup` where it is shown). */
  title: string;
  /** One-line description shown under/next to the title (English, as `title`). */
  description: string;
  /** Additional matchable strings (case-insensitive), ranked below `id`. */
  aliases: string[];
  /** Which section of the popup this command is grouped under. */
  group: SlashCommandGroup;
  /** Icon key; M2 maps this to the existing toolbar icon set. */
  icon: string;
  /** Optional extra search terms. Not used by matchCommands' ranking. */
  keywords?: string[];
  /** When true, only offered when the current document has no frontmatter. */
  requiresNoFrontmatter?: boolean;
}

export const SLASH_COMMANDS: SlashCommand[] = [
  {
    id: 'h1',
    title: l10n.mark('Heading 1'),
    description: l10n.mark('Big section heading'),
    aliases: ['heading1', 'title'],
    group: 'basic',
    icon: 'heading-1',
  },
  {
    id: 'h2',
    title: l10n.mark('Heading 2'),
    description: l10n.mark('Medium section heading'),
    aliases: ['heading2'],
    group: 'basic',
    icon: 'heading-2',
  },
  {
    id: 'h3',
    title: l10n.mark('Heading 3'),
    description: l10n.mark('Small section heading'),
    aliases: ['heading3'],
    group: 'basic',
    icon: 'heading-3',
  },
  {
    id: 'h4',
    title: l10n.mark('Heading 4'),
    description: l10n.mark('Smaller section heading'),
    aliases: ['heading4'],
    group: 'basic',
    icon: 'heading-4',
  },
  {
    id: 'h5',
    title: l10n.mark('Heading 5'),
    description: l10n.mark('Smaller section heading'),
    aliases: ['heading5'],
    group: 'basic',
    icon: 'heading-5',
  },
  {
    id: 'h6',
    title: l10n.mark('Heading 6'),
    description: l10n.mark('Smallest section heading'),
    aliases: ['heading6'],
    group: 'basic',
    icon: 'heading-6',
  },
  {
    id: 'text',
    title: l10n.mark('Paragraph'),
    description: l10n.mark('Plain body text'),
    aliases: ['p', 'paragraph'],
    group: 'basic',
    icon: 'paragraph',
  },
  {
    id: 'quote',
    title: l10n.mark('Quote'),
    description: l10n.mark('Wrap the block in a blockquote'),
    aliases: ['blockquote'],
    group: 'basic',
    icon: 'quote',
  },
  {
    id: 'bullet',
    title: l10n.mark('Bullet list'),
    description: l10n.mark('Unordered list of items'),
    aliases: ['ul', 'list'],
    group: 'lists',
    icon: 'list-unordered',
  },
  {
    id: 'numbered',
    title: l10n.mark('Numbered list'),
    description: l10n.mark('Ordered list of items'),
    aliases: ['ol', '1.'],
    group: 'lists',
    icon: 'list-ordered',
  },
  {
    id: 'todo',
    title: l10n.mark('Task list'),
    description: l10n.mark('Checkbox list of tasks'),
    aliases: ['task', 'checkbox'],
    group: 'lists',
    icon: 'checklist',
  },
  {
    id: 'code',
    title: l10n.mark('Code block'),
    description: l10n.mark('Fenced code block with a language picker'),
    aliases: ['codeblock', '```'],
    group: 'insert',
    icon: 'code',
  },
  {
    id: 'mermaid',
    title: l10n.mark('Mermaid'),
    description: l10n.mark('Diagram block with a starter flowchart'),
    aliases: ['diagram', 'chart'],
    group: 'insert',
    icon: 'type-hierarchy',
  },
  {
    id: 'math',
    title: l10n.mark('Math Block'),
    description: l10n.mark('Display formula ($$ LaTeX $$)'),
    aliases: ['equation', 'latex', 'katex', 'formula'],
    group: 'insert',
    icon: 'math',
  },
  {
    id: 'inline-math',
    title: l10n.mark('Inline Math'),
    description: l10n.mark('Formula inside the line ($ LaTeX $)'),
    aliases: ['equation', 'latex'],
    group: 'insert',
    icon: 'math',
  },
  {
    id: 'footnote',
    title: l10n.mark('Footnote'),
    description: l10n.mark('Reference at the cursor, note at the end of the document'),
    aliases: ['reference', 'citation', 'endnote'],
    group: 'insert',
    icon: 'note',
  },
  {
    id: 'toc',
    title: l10n.mark('Table of Contents'),
    description: l10n.mark('Linked list of the headings, kept up to date'),
    aliases: ['contents', 'outline'],
    group: 'insert',
    icon: 'toc',
  },
  {
    id: 'table',
    title: l10n.mark('Table'),
    description: l10n.mark('Insert a table with a size picker'),
    aliases: ['grid'],
    group: 'insert',
    icon: 'table',
  },
  {
    id: 'divider',
    title: l10n.mark('Divider'),
    description: l10n.mark('Horizontal rule'),
    aliases: ['hr', '---'],
    group: 'basic',
    icon: 'horizontal-rule',
  },
  {
    id: 'note',
    title: l10n.mark('Note callout'),
    description: l10n.mark('GFM note admonition'),
    aliases: ['callout'],
    group: 'callouts',
    icon: 'note',
  },
  {
    id: 'tip',
    title: l10n.mark('Tip callout'),
    description: l10n.mark('GFM tip admonition'),
    aliases: [],
    group: 'callouts',
    icon: 'lightbulb',
  },
  {
    id: 'important',
    title: l10n.mark('Important callout'),
    description: l10n.mark('GFM important admonition'),
    aliases: [],
    group: 'callouts',
    icon: 'report',
  },
  {
    id: 'warning',
    title: l10n.mark('Warning callout'),
    description: l10n.mark('GFM warning admonition'),
    aliases: ['warn'],
    group: 'callouts',
    icon: 'warning',
  },
  {
    id: 'caution',
    title: l10n.mark('Caution callout'),
    description: l10n.mark('GFM caution admonition'),
    aliases: ['danger'],
    group: 'callouts',
    icon: 'error',
  },
  {
    id: 'link',
    title: l10n.mark('Link'),
    description: l10n.mark('Insert a link'),
    aliases: ['url'],
    group: 'insert',
    icon: 'link',
  },
  {
    id: 'wikilink',
    title: l10n.mark('Wikilink'),
    description: l10n.mark('Insert a [[wikilink]] and search pages'),
    aliases: ['[[', 'page'],
    group: 'insert',
    icon: 'symbol-file',
  },
  {
    id: 'image',
    title: l10n.mark('Image'),
    description: l10n.mark('Insert an image from a file'),
    aliases: ['img', 'picture'],
    group: 'insert',
    icon: 'file-media',
  },
  {
    id: 'emoji',
    title: l10n.mark('Emoji'),
    description: l10n.mark('Insert an emoji'),
    aliases: [':'],
    group: 'insert',
    icon: 'smiley',
  },
  {
    id: 'properties',
    title: l10n.mark('Properties'),
    description: l10n.mark('Insert frontmatter and open Properties'),
    aliases: ['frontmatter', 'yaml'],
    group: 'insert',
    icon: 'settings-gear',
    requiresNoFrontmatter: true,
  },
  {
    id: 'date',
    title: l10n.mark('Date'),
    description: l10n.mark("Insert today's date"),
    aliases: ['today'],
    group: 'insert',
    icon: 'calendar',
  },
  {
    id: 'datetime',
    title: l10n.mark('Date and time'),
    description: l10n.mark('Insert the current date and time'),
    aliases: ['timestamp', 'now'],
    group: 'insert',
    icon: 'clock',
  },
  // AI (the `summary` and `title` features). Hidden by the editor whenever
  // the feature is not available (`setSlashHiddenCommands`, see AI_SLASH_COMMANDS).
  {
    id: 'summary',
    title: l10n.mark('Summary'),
    description: l10n.mark('AI: a TL;DR of the document at the cursor'),
    aliases: ['tldr', 'summarize'],
    group: 'ai',
    icon: 'ai',
  },
  {
    id: 'outline',
    title: l10n.mark('Outline'),
    description: l10n.mark('AI: an outline of the document at the cursor'),
    aliases: [],
    group: 'ai',
    icon: 'ai',
  },
  {
    id: 'title',
    title: l10n.mark('Suggest titles'),
    description: l10n.mark('AI: three titles to pick from'),
    // Not `heading`: an exact alias would outrank Heading 1 for `/heading`.
    aliases: ['titles'],
    keywords: ['heading'],
    group: 'ai',
    icon: 'ai',
  },
];

/** The AI slash commands by the AI feature that serves them. */
export const AI_SLASH_COMMANDS: Readonly<Record<'summary' | 'title', readonly string[]>> = {
  summary: ['summary', 'outline'],
  title: ['title'],
};

/** Starter content for a freshly inserted `/mermaid` code block. */
export const MERMAID_STARTER_DIAGRAM = `flowchart TD
    A[Start] --> B[Process]
    B --> C[End]
`;

export interface MatchContext {
  hasFrontmatter: boolean;
  /** Command ids to leave out entirely (features the host doesn't provide). */
  hidden?: ReadonlySet<string>;
}

/**
 * Filters and ranks commands for a slash-menu query.
 *
 * Ranking tiers (each command appears in exactly one, the highest it
 * qualifies for): exact match on `id`, then exact match on an alias, then
 * prefix match on `id`, then prefix match on an alias. Ties within a tier keep registry
 * order. Matching is case-insensitive. An empty query returns every
 * available command in registry order.
 *
 * Commands with `requiresNoFrontmatter` are excluded entirely when
 * `ctx.hasFrontmatter` is true.
 */
export function matchCommands(
  query: string,
  ctx: MatchContext,
  commands: readonly SlashCommand[] = SLASH_COMMANDS
): SlashCommand[] {
  const available = commands.filter(
    (cmd) => !(cmd.requiresNoFrontmatter && ctx.hasFrontmatter) && !ctx.hidden?.has(cmd.id)
  );

  const q = query.toLowerCase();
  if (q.length === 0) {
    return available.slice();
  }

  const exactName: SlashCommand[] = [];
  const exactAlias: SlashCommand[] = [];
  const namePrefix: SlashCommand[] = [];
  const aliasPrefix: SlashCommand[] = [];
  const titlePrefix: SlashCommand[] = [];
  // With a UI language set, the translated title also matches (last tier), so
  // a user can type the name they see. English matching is unchanged.
  const localized = l10n.isLocalized();

  for (const cmd of available) {
    const name = cmd.id.toLowerCase();
    const aliases = cmd.aliases.map((a) => a.toLowerCase());

    if (name === q) {
      exactName.push(cmd);
    } else if (aliases.includes(q)) {
      exactAlias.push(cmd);
    } else if (name.startsWith(q)) {
      namePrefix.push(cmd);
    } else if (aliases.some((a) => a.startsWith(q))) {
      aliasPrefix.push(cmd);
    } else if (localized && translatedTitleMatches(cmd, q)) {
      titlePrefix.push(cmd);
    }
  }

  return [...exactName, ...exactAlias, ...namePrefix, ...aliasPrefix, ...titlePrefix];
}

/** True when a word of the translated title starts with `q` (lowercase). */
function translatedTitleMatches(cmd: SlashCommand, q: string): boolean {
  const title = l10n.lookup(cmd.title);
  if (title === cmd.title) {
    return false;
  }
  return title
    .toLowerCase()
    .split(/\s+/)
    .some((word) => word.startsWith(q));
}

export interface SlashQueryMatch {
  /** Index within `textBefore` where the triggering `/` character sits. */
  offset: number;
  /** The non-whitespace text typed after `/`, possibly empty. */
  query: string;
}

/**
 * Finds a triggering `/query` ending at the cursor within `textBefore`
 * (the plain text of the current textblock up to the cursor).
 *
 * Trigger rules: the `/` must sit at the start of the textblock (only
 * possible when `atBlockStart` is true) or immediately after a whitespace
 * character, and everything after the `/` up to the cursor must be
 * non-whitespace. This deliberately rejects `and/or`, `path/to`, and
 * `https://x.com/a/b`, where the `/` is preceded by a non-whitespace
 * character.
 */
export function extractSlashQuery(textBefore: string, atBlockStart: boolean): SlashQueryMatch | null {
  if (textBefore.length === 0) {
    return null;
  }

  // Walk back from the end to find the start of the trailing run of
  // non-whitespace characters ending at the cursor.
  let i = textBefore.length;
  while (i > 0 && !/\s/.test(textBefore[i - 1])) {
    i--;
  }
  const slashIdx = i;

  if (textBefore[slashIdx] !== '/') {
    return null;
  }

  // If the run starts at index 0, that only counts as a valid trigger
  // position when index 0 is genuinely the start of the textblock; a
  // whitespace character always precedes the run otherwise, by construction
  // of the backward scan above.
  if (slashIdx === 0 && !atBlockStart) {
    return null;
  }

  return { offset: slashIdx, query: textBefore.slice(slashIdx + 1) };
}
