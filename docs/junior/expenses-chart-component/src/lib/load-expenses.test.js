import { expect, it } from 'vitest';
import { loadExpenses } from './load-expenses.js';

it('rejects when the server answers with an error', async () => {
  const fakeFetch = async () => new Response('Not found', { status: 404 });
  await expect(loadExpenses('data.json', fakeFetch)).rejects.toThrow('404');
});
