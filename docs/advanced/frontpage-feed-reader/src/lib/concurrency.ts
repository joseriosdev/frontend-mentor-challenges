/**
 * Runs async tasks with at most `limit` in flight at once, so 19 feeds don't
 * open 19 connections together and one slow feed never blocks the others:
 * each worker takes the next task as soon as its current one settles.
 * Never rejects: every task gets a PromiseSettledResult, like allSettled.
 */
export async function runWithConcurrency<T>(
  tasks: Array<() => Promise<T>>,
  limit: number,
): Promise<PromiseSettledResult<T>[]> {
  const results: PromiseSettledResult<T>[] = new Array(tasks.length);
  let next = 0;

  async function worker() {
    while (next < tasks.length) {
      const index = next++;
      try {
        results[index] = { status: 'fulfilled', value: await tasks[index]() };
      } catch (reason) {
        results[index] = { status: 'rejected', reason };
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
  return results;
}
