import { parseExpenses } from './expenses.js';

/**
 * Requests the expenses and checks them. Rejects on network, HTTP and data errors.
 * @param {string} url
 * @param {typeof fetch} fetchFn replaced by a fake in the tests
 */
export async function loadExpenses(url, fetchFn = fetch) {
  const response = await fetchFn(url);
  // fetch only rejects when the network fails; a 404 or 500 still resolves
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
  return parseExpenses(await response.json());
}
