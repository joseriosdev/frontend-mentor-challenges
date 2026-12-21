import { decimalsOf } from '../domain/money';
import { toBase } from '../domain/rates';
import { withBaseAmounts } from '../domain/splits';
import {
  CURRENCIES,
  PRESET_CATEGORIES,
  type CategoryRef,
  type Currency,
  type Expense,
  type GroupData,
  type Minor,
  type Settlement,
  type SplitType,
} from '../domain/types';

/** The shape of sample-groups.json, as the challenge describes it */
interface SampleMoney {
  id: string;
  amount: number;
  currency: string;
  exchangeRate: number;
  date: string;
}
interface SampleExpense extends SampleMoney {
  description: string;
  paidBy: string;
  splitType: string;
  splits: { memberId: string; amount: number; shares?: number; percentage?: number }[];
  category: string;
  notes?: string;
  recurring?: string;
}
export interface SampleFile {
  groups: {
    id: string;
    name: string;
    description: string;
    currency: string;
    createdAt: string;
    members: { id: string; name: string; email?: string; avatarColor: string }[];
    expenses: SampleExpense[];
    settlements: (SampleMoney & { from: string; to: string })[];
  }[];
}

const SPLIT_TYPES: Record<string, SplitType> = {
  equal: 'equal',
  exact: 'exact',
  percentage: 'percent',
  shares: 'shares',
};

function toCurrency(code: string): Currency {
  const currency = CURRENCIES.find((known) => known === code);
  if (!currency) throw new Error(`Unknown currency in the sample data: ${code}`);
  return currency;
}

const toCategory = (name: string): CategoryRef => ({
  kind: 'preset',
  name: PRESET_CATEGORIES.find((known) => known === name) ?? 'Other',
});

/** The only place where a decimal amount becomes an integer */
const toMinor = (amount: number, currency: Currency): Minor =>
  Math.round(amount * 10 ** decimalsOf(currency));

function toMoney({ id, amount, currency: code, exchangeRate, date }: SampleMoney, groupCurrency: Currency) {
  const currency = toCurrency(code);
  const minor = toMinor(amount, currency);
  return {
    id,
    amount: minor,
    currency,
    rate: exchangeRate,
    baseAmount: toBase(minor, exchangeRate, currency, groupCurrency),
    day: date.slice(0, 10),
    createdAt: date,
  };
}

function toExpense(sample: SampleExpense, groupCurrency: Currency): Expense {
  const { day, ...money } = toMoney(sample, groupCurrency);
  const splitType = SPLIT_TYPES[sample.splitType];
  if (!splitType) throw new Error(`Unknown split type in the sample data: ${sample.splitType}`);

  // The amounts in the file are kept, not calculated again
  const parts = sample.splits.map(({ memberId, amount, shares, percentage }) => {
    const input = percentage === undefined ? shares : Math.round(percentage * 100);
    const part = { memberId, amount: toMinor(amount, money.currency) };
    return input === undefined ? part : { ...part, input };
  });

  return {
    ...money,
    description: sample.description,
    rateIsCustom: false,
    paidBy: sample.paidBy,
    splitType,
    splits: withBaseAmounts(parts, money.baseAmount, sample.paidBy),
    category: toCategory(sample.category),
    spentOn: day,
    ...(sample.notes && { notes: sample.notes }),
    ...(sample.recurring && { recurring: sample.recurring }),
  };
}

export function fromSample(file: SampleFile): GroupData[] {
  return file.groups.map((sample) => {
    const currency = toCurrency(sample.currency);
    return {
      group: {
        id: sample.id,
        name: sample.name,
        description: sample.description,
        currency,
        createdAt: sample.createdAt,
        // "You" are the first member of each group
        members: sample.members.map(({ avatarColor, ...member }, i) => ({
          ...member,
          color: avatarColor,
          isSelf: i === 0,
        })),
        categories: [],
      },
      ledger: {
        expenses: sample.expenses.map((expense) => toExpense(expense, currency)),
        settlements: sample.settlements.map((settlement): Settlement => {
          const { day, ...money } = toMoney(settlement, currency);
          return { ...money, from: settlement.from, to: settlement.to, paidOn: day };
        }),
      },
    };
  });
}
