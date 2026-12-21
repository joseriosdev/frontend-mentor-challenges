import { expect, test } from 'vitest';
import { buildBills, queryBills, summariseBills } from './bills';
import { TODAY, transactions } from './seed';
import type { BillStatus } from './types';

test('bills: one per vendor with its status, totalled, searched and sorted', () => {
  const bills = buildBills(transactions, TODAY);
  const vendorsWith = (status: BillStatus) =>
    bills.filter((bill) => bill.status === status).map(({ name }) => name).sort();

  expect(bills).toHaveLength(8);
  expect(vendorsWith('paid')).toEqual([
    'Elevate Education',
    'Pixel Playground',
    'Serenity Spa & Wellness',
    'Spark Electric Solutions',
  ]);
  expect(vendorsWith('due-soon')).toEqual(['ByteWise', 'Nimbus Data Storage']);
  expect(vendorsWith('upcoming')).toEqual(['Aqua Flow Utilities', 'EcoFuel Energy']);

  // Charged on 5 July and 4 August: the latest transaction gives the day
  expect(bills.find(({ name }) => name === 'Elevate Education')?.day).toBe(4);

  expect(summariseBills(bills)).toEqual({
    total: { count: 8, amount: 38498 },
    paid: { count: 4, amount: 19000 },
    upcoming: { count: 4, amount: 19498 }, // includes the bills due soon
    dueSoon: { count: 2, amount: 5998 },
  });

  // Unlike transactions, "Latest" starts with the earliest day of the month
  const latest = queryBills(bills, { search: '', sort: 'latest' });
  expect(latest.map(({ day }) => day)).toEqual([2, 3, 4, 11, 21, 23, 29, 30]);

  // Sizes, not signed amounts: the smallest bill comes first
  expect(queryBills(bills, { search: '', sort: 'lowest' })[0].name).toBe('Nimbus Data Storage');

  // The search ignores case and surrounding spaces
  const found = queryBills(bills, { search: ' ENERGY ', sort: 'latest' });
  expect(found.map(({ name }) => name)).toEqual(['EcoFuel Energy']);
});
