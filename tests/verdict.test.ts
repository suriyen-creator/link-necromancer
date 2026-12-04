import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
  buildReplacementMap,
  canResurrect,
  countStates,
  describeVerdict,
  graveState,
  includeByDefault,
  resurrectedFilename,
  truncateMiddle,
  type Grave,
  DAY_LABELS,
} from '../lib/verdict';

const snap = { url: 'https://web.archive.org/web/2020/https://x/', timestamp: '2020-01-01T00:00:00Z' };

const graves: Record<string, Grave> = {
  pending: { url: 'https://p/' },
  alive: { url: 'https://a/', verdict: { url: 'https://a/', status: 'alive', httpCode: 200 } },
  risenDead: { url: 'https://d/', verdict: { url: 'https://d/', status: 'dead', httpCode: 404, snapshot: snap } },
  risenRestless: { url: 'https://r/', verdict: { url: 'https://r/', status: 'restless', httpCode: 403, snapshot: snap } },
  lost: { url: 'https://l/', verdict: { url: 'https://l/', status: 'dead', error: 'Connection refused' } },
  restless: { url: 'https://s/', verdict: { url: 'https://s/', status: 'restless', httpCode: 429 } },
  unknown: { url: 'https://u/', checkError: 'Server error 500' },
};

describe('graveState', () => {
  it.each([
    ['pending', 'pending'],
    ['alive', 'alive'],
    ['risenDead', 'risen'],
    ['risenRestless', 'restless'],
    ['lost', 'lost'],
    ['restless', 'restless'],
    ['unknown', 'unknown'],
  ])('%s -> %s', (key, state) => {
    expect(graveState(graves[key])).toBe(state);
  });
});

describe('toggles and replacement map', () => {
  it('dead + snapshot is included by default, restless + snapshot is opt-in', () => {
    expect(includeByDefault(graves.risenDead)).toBe(true);
    expect(includeByDefault(graves.risenRestless)).toBe(false);
    expect(canResurrect(graves.risenRestless)).toBe(true);
  });

  it('alive, lost, restless-without-snapshot, pending and unknown cannot be resurrected', () => {
    for (const k of ['alive', 'lost', 'restless', 'pending', 'unknown']) {
      expect(canResurrect(graves[k])).toBe(false);
    }
  });

  it('property: the map only ever contains included, resurrectable links', () => {
    const all = Object.values(graves);
    fc.assert(
      fc.property(fc.subarray(all.map((g) => g.url)), (chosen) => {
        const map = buildReplacementMap(all, new Set(chosen));
        for (const [url, archived] of map) {
          const g = all.find((x) => x.url === url)!;
          expect(chosen).toContain(url);
          expect(canResurrect(g)).toBe(true);
          expect(archived).toBe(g.verdict!.snapshot!.url);
        }
      })
    );
  });
});

describe('helpers', () => {
  it('counts states', () => {
    expect(countStates(Object.values(graves))).toEqual({
      pending: 1, alive: 1, risen: 1, lost: 1, restless: 2, unknown: 1,
    });
  });

  it('describes why a link is dead', () => {
    expect(describeVerdict(graves.lost)).toBe('Connection refused');
    expect(describeVerdict(graves.risenDead)).toBe('HTTP 404');
    expect(describeVerdict(graves.unknown)).toBe('Server error 500');
    expect(describeVerdict(graves.pending)).toBeUndefined();
  });

  it.each([
    [undefined, 'README.resurrected.md'],
    ['', 'README.resurrected.md'],
    ['README.md', 'README.resurrected.md'],
    ['docs/guide.markdown', 'docs/guide.resurrected.md'],
    ['NOTES', 'NOTES.resurrected.md'],
  ])('filename %s -> %s', (input, out) => {
    expect(resurrectedFilename(input)).toBe(out);
  });

  it('property: truncateMiddle never exceeds max and keeps both ends', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 0, maxLength: 200 }), fc.integer({ min: 10, max: 80 }), (s, max) => {
        const t = truncateMiddle(s, max);
        expect(t.length).toBeLessThanOrEqual(Math.max(max, s.length <= max ? s.length : max));
        if (s.length > max) {
          expect(s.startsWith(t.split('…')[0])).toBe(true);
          expect(s.endsWith(t.split('…')[1])).toBe(true);
        } else {
          expect(t).toBe(s);
        }
      })
    );
  });
});

describe('DAY_LABELS', () => {
  it('names every state in plain words, with no graveyard vocabulary', () => {
    for (const [state, { label, subtitle }] of Object.entries(DAY_LABELS)) {
      expect(label, state).toBeTruthy();
      expect(`${label} ${subtitle}`.toLowerCase()).not.toMatch(/dead|grave|soul|spirit|risen|breath/);
    }
  });
});
