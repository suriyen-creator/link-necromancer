/**
 * Run `worker` over `items` with at most `limit` calls in flight.
 *
 * Results are returned in completion order (not input order); callers that
 * render progressively should do so from inside the worker. A failing worker
 * does not stop the others: every item is processed, then the first error is
 * rethrown.
 */
export async function runWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = [];
  const errors: unknown[] = [];
  let next = 0;

  async function lane(): Promise<void> {
    while (next < items.length) {
      const index = next++;
      try {
        results.push(await worker(items[index], index));
      } catch (err) {
        errors.push(err);
      }
    }
  }

  const lanes = Math.max(1, Math.min(limit, items.length));
  await Promise.all(Array.from({ length: lanes }, lane));

  if (errors.length > 0) throw errors[0];
  return results;
}
