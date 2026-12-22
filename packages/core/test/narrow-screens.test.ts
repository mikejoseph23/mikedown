/**
 * Dialogs and menus fit a 320px phone. jsdom has no layout, so this checks the
 * rule itself: a box 300px or wider also has a limit tied to the space it has.
 */
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';

const SRC = join(__dirname, '..', 'src');
const files = (readdirSync(SRC, { recursive: true }) as string[]).filter((f) => /\.(css|ts)$/.test(f));

function tooWide(file: string, source: string): string[] {
  const out: string[] = [];
  // CSS: per rule, so a `max-width` next to the width counts. TS: per line (inline styles).
  const chunks = file.endsWith('.css') ? source.replace(/\/\*[\s\S]*?\*\//g, '').split('}') : source.split('\n');
  for (const chunk of chunks) {
    const min = /(?<![\w(-])min-width:\s*(\d+)px/.exec(chunk);
    const width = /(?<![\w(-])width:\s*(\d+)px/.exec(chunk);
    if (min && Number(min[1]) >= 300) {out.push(`${file}: ${min[0]}`);}
    // The split rewrite popover: its base rule already has `max-width: calc(100vw - 16px)`.
    if (chunk.includes('.mikedown-ai-rewrite[data-layout="split"]')) {continue;}
    if (width && Number(width[1]) >= 300 && !/max-width/.test(chunk)) {out.push(`${file}: ${width[0]}`);}
  }
  return out;
}

describe('widths on a 320px screen', () => {
  it('spots a fixed width', () => {
    expect(tooWide('a.ts', "'min-width:420px',")).toHaveLength(1);
    expect(tooWide('a.css', 'a { width: 360px; }')).toHaveLength(1);
    expect(tooWide('a.css', 'a { width: 360px; max-width: calc(100vw - 8px); } @media (max-width: 520px) { b { color: red } }')).toEqual([]);
    expect(tooWide('a.ts', "'min-width:min(420px, calc(100vw - 24px))',")).toEqual([]);
  });

  it('nothing is wider than the screen it is on', () => {
    expect(files.flatMap((f) => tooWide(f, readFileSync(join(SRC, f), 'utf8')))).toEqual([]);
  });
});
