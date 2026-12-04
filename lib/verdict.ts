import type { LinkVerdict } from './types';

/** What the UI shows for one link. */
export type GraveState = 'pending' | 'alive' | 'risen' | 'lost' | 'restless' | 'unknown';

/** One row of the graveyard: a URL and, once checked, its verdict or a check error. */
export interface Grave {
  url: string;
  verdict?: LinkVerdict;
  /** The check itself failed (network error, API 4xx/5xx). */
  checkError?: string;
}

export function graveState(grave: Grave): GraveState {
  if (grave.checkError) return 'unknown';
  const v = grave.verdict;
  if (!v) return 'pending';
  if (v.status === 'alive') return 'alive';
  if (v.status === 'restless') return 'restless';
  return v.snapshot ? 'risen' : 'lost';
}

export const STATE_LABELS: Record<GraveState, { label: string; subtitle: string }> = {
  pending: { label: 'Digging…', subtitle: 'Checking this link' },
  alive: { label: 'Still Breathing', subtitle: 'Link works' },
  risen: { label: 'Risen', subtitle: 'Dead, restored from Wayback Machine' },
  lost: { label: 'Lost Soul', subtitle: 'Dead, no archived copy found' },
  restless: { label: 'Restless Spirit', subtitle: 'Could not confirm it is alive' },
  unknown: { label: 'Unmarked Grave', subtitle: 'We could not check this link' },
};

/** The same states in the plain words of the daytime (corporate) face of the app. */
export const DAY_LABELS: Record<GraveState, { label: string; subtitle: string }> = {
  pending: { label: 'Checking…', subtitle: 'Checking this link' },
  alive: { label: 'OK', subtitle: 'Link works' },
  risen: { label: 'Fixed', subtitle: 'Broken, replaced with an archived copy' },
  lost: { label: 'Broken', subtitle: 'No archived copy found' },
  restless: { label: 'Unverified', subtitle: 'Could not confirm it works' },
  unknown: { label: 'Error', subtitle: 'We could not check this link' },
};

/** Can this link be swapped for an archived copy? */
export function canResurrect(grave: Grave): boolean {
  return Boolean(grave.verdict?.snapshot && grave.verdict.status !== 'alive');
}

/** Dead links with a snapshot are resurrected by default; restless ones are opt-in. */
export function includeByDefault(grave: Grave): boolean {
  return canResurrect(grave) && grave.verdict!.status === 'dead';
}

/** Replacement map for the links the user chose to resurrect. */
export function buildReplacementMap(graves: Grave[], included: ReadonlySet<string>): Map<string, string> {
  const map = new Map<string, string>();
  for (const g of graves) {
    if (included.has(g.url) && canResurrect(g)) map.set(g.url, g.verdict!.snapshot!.url);
  }
  return map;
}

export function countStates(graves: Grave[]): Record<GraveState, number> {
  const counts: Record<GraveState, number> = { pending: 0, alive: 0, risen: 0, lost: 0, restless: 0, unknown: 0 };
  for (const g of graves) counts[graveState(g)]++;
  return counts;
}

/** "Why" line under the URL: HTTP code, network error, or redirect target. */
export function describeVerdict(grave: Grave): string | undefined {
  if (grave.checkError) return grave.checkError;
  const v = grave.verdict;
  if (!v) return undefined;
  const parts: string[] = [];
  if (v.error) parts.push(v.error);
  else if (v.httpCode) parts.push(`HTTP ${v.httpCode}`);
  if (v.finalUrl && v.status !== 'alive') parts.push(`→ ${v.finalUrl}`);
  return parts.join(' ') || undefined;
}

/** Year of the archived copy, for "archived in 2021". */
export function snapshotYear(grave: Grave): string | undefined {
  return grave.verdict?.snapshot?.timestamp.slice(0, 4);
}

/** "README.md" -> "README.resurrected.md"; no name -> "README.resurrected.md". */
export function resurrectedFilename(original?: string): string {
  const name = original?.trim() || 'README.md';
  const base = name.replace(/\.(md|markdown|mdx|txt)$/i, '');
  return `${base}.resurrected.md`;
}

/** Keep both ends of a long URL: https://example.com/very/…/end */
export function truncateMiddle(text: string, max = 60): string {
  if (text.length <= max) return text;
  const keep = max - 1;
  const head = Math.ceil(keep * 0.6);
  return `${text.slice(0, head)}…${text.slice(text.length - (keep - head))}`;
}
