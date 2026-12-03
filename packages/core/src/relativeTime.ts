// Format a millisecond timestamp as a human relative-time string like
// "just now", "5 minutes ago", "yesterday", "3 months ago". Buckets are
// deliberately coarse — the footer strip should read at a glance, not
// communicate millisecond accuracy.

import * as l10n from './shared/l10n';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;

export function formatRelativeTime(timestampMs: number, nowMs: number = Date.now()): string {
  const diff = nowMs - timestampMs;

  // Future timestamps (clock skew, freshly-touched-via-API files) — collapse
  // to "just now" rather than confusing the user with "in 3 seconds".
  if (diff < 0 && -diff < MINUTE) {return l10n.t('just now');}
  if (diff < 0) {return l10n.t('in the future');}

  if (diff < MINUTE) {return l10n.t('just now');}
  if (diff < HOUR) {
    const m = Math.floor(diff / MINUTE);
    return m === 1 ? l10n.t('1 minute ago') : l10n.t('{0} minutes ago', m);
  }
  if (diff < DAY) {
    const h = Math.floor(diff / HOUR);
    return h === 1 ? l10n.t('1 hour ago') : l10n.t('{0} hours ago', h);
  }
  if (diff < 2 * DAY) {return l10n.t('yesterday');}
  if (diff < WEEK) {
    const d = Math.floor(diff / DAY);
    return l10n.t('{0} days ago', d);
  }
  if (diff < MONTH) {
    const w = Math.floor(diff / WEEK);
    return w === 1 ? l10n.t('1 week ago') : l10n.t('{0} weeks ago', w);
  }
  if (diff < YEAR) {
    const mo = Math.floor(diff / MONTH);
    return mo === 1 ? l10n.t('1 month ago') : l10n.t('{0} months ago', mo);
  }
  const y = Math.floor(diff / YEAR);
  return y === 1 ? l10n.t('1 year ago') : l10n.t('{0} years ago', y);
}
