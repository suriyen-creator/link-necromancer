import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { runWithConcurrency } from '../lib/pool';

const tick = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('runWithConcurrency', () => {
  it('never runs more than `limit` workers at once and processes every item', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.nat(5), { maxLength: 25 }),
        fc.integer({ min: 1, max: 6 }),
        async (delays, limit) => {
          let active = 0;
          let maxActive = 0;
          const results = await runWithConcurrency(delays, limit, async (d, i) => {
            active++;
            maxActive = Math.max(maxActive, active);
            await tick(d);
            active--;
            return i;
          });
          expect(maxActive).toBeLessThanOrEqual(limit);
          expect([...results].sort((a, b) => a - b)).toEqual(delays.map((_, i) => i));
        }
      ),
      { numRuns: 50 }
    );
  });

  it('returns results in completion order', async () => {
    const results = await runWithConcurrency([30, 1, 10], 3, async (d) => {
      await tick(d);
      return d;
    });
    expect(results).toEqual([1, 10, 30]);
  });

  it('keeps going after a failure, then rethrows it', async () => {
    const seen: number[] = [];
    await expect(
      runWithConcurrency([1, 2, 3, 4], 2, async (n) => {
        seen.push(n);
        if (n === 2) throw new Error('boom');
        return n;
      })
    ).rejects.toThrow('boom');
    expect(seen.sort()).toEqual([1, 2, 3, 4]);
  });

  it('handles an empty list', async () => {
    await expect(runWithConcurrency([], 5, async () => 1)).resolves.toEqual([]);
  });
});
