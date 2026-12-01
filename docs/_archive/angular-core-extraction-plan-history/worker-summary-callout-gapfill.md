# Worker Summary: Callout text duplication gap fill

**Status:** Done.
**Start / end:** 17:43 / 17:45 (2026-10-22)

## Root cause
`callout-node.ts` registers a markdown-it core rule after `block` that strips the `[!KIND]` marker and re-parsed the remaining text into `inlineTok.children`. markdown-it's own `inline` core rule runs afterwards and appends parsed children for `tok.content` into the same array, so the body appeared twice ("TextText"), and again on each save. Fix: set `children = []` and let markdown-it parse once.

## Is v2.14.2 affected?
**Yes.** `callout-node.ts` is identical at v2.14.2, and a throwaway test through the webview harness in a v2.14.2 worktree produced `> [!NOTE]\n> TextText`. A patch release is needed. The bug is not caused by the extraction.

## Files modified
- packages/core/src/callout-node.ts (fix)
- packages/core/test/callout-full.test.ts (new)

## Test counts (unit / edge / integration / lint errors)
- Before: 907 + 2 todo / 22 / 47 / 0
- After: 909 + 2 todo / 22 / 47 / 0 (compile green)

## Review Materials
/Users/michaeljosephwork/git/mikedown/packages/core/test/callout-full.test.ts
