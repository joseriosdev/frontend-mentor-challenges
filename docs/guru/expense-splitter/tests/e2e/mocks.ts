import { expect, type Page } from '@playwright/test';

/** "Today" for every test, so relative dates and new payments never depend on the day it runs */
export const FIXED_NOW = new Date('2024-04-02T10:00:00');

/** Part of open.er-api.com's answer: enough for the 16 currencies the app knows (used from T3) */
const RATES = {
  result: 'success',
  time_last_update_unix: 1712016000,
  time_next_update_unix: 1712102400,
  rates: {
    USD: 1, EUR: 0.926, GBP: 0.792, JPY: 151.6, CAD: 1.357, AUD: 1.534, CHF: 0.906, CNY: 7.233,
    INR: 83.4, MXN: 16.6, BRL: 5.06, KRW: 1350, NZD: 1.672, SEK: 10.7, SGD: 1.351, THB: 36.6,
  },
};

/**
 * Answers every request that leaves the page. The app's own files pass through, known
 * services get fixed answers, and anything else is blocked and fails the test: a test must
 * never depend on the network, and the app must never call something we don't know about.
 */
export async function mockNetwork(page: Page): Promise<{ assertNoStrayRequests: () => void }> {
  const stray: string[] = [];
  await page.clock.setFixedTime(FIXED_NOW);

  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === 'localhost') return route.continue();
    if (url.hostname === 'open.er-api.com') return route.fulfill({ json: RATES });
    stray.push(url.href);
    return route.abort('blockedbyclient');
  });

  return { assertNoStrayRequests: () => expect(stray, 'requests outside the app').toEqual([]) };
}
