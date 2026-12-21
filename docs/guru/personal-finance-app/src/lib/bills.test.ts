import { expect, test } from 'vitest';
import { buildBills, summariseBills } from './bills';
import { TODAY, transactions } from './seed';

test('buildBills keeps one bill per vendor with its status, and summariseBills totals them', () => {
  const bills = buildBills(transactions, TODAY);
  const vendorsWith = (status: string) =>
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
});
