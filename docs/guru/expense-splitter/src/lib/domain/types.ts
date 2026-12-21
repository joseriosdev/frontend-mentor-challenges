/** Every amount in the domain is an integer in minor units: cents, or whole yen. */
export type Minor = number;

/** A calendar day, `2024-03-27`. Kept as text so it never shifts with the time zone. */
export type Day = string;

export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

export const ok = <T>(value: T): { ok: true; value: T } => ({ ok: true, value });
export const err = <E>(error: E): { ok: false; error: E } => ({ ok: false, error });

export const CURRENCIES = [
  'USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY',
  'INR', 'MXN', 'BRL', 'KRW', 'NZD', 'SEK', 'SGD', 'THB',
] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Named after the locale whose separators it uses: `1,234.56`, `1.234,56`, `1 234,56`. */
export type NumberFormat = 'en-US' | 'de-DE' | 'fr-FR';

export const PRESET_CATEGORIES = [
  'Food & Drink', 'Transport', 'Accommodation', 'Housing', 'Entertainment',
  'Shopping', 'Utilities', 'Groceries', 'Other',
] as const;
export type PresetCategory = (typeof PRESET_CATEGORIES)[number];

export type CategoryRef = { kind: 'preset'; name: PresetCategory } | { kind: 'custom'; id: string };

export interface CustomCategory {
  id: string;
  name: string;
  color: string;
}

export interface Member {
  id: string;
  name: string;
  email?: string;
  color: string;
  isSelf: boolean;
  /** Set when a member with history leaves: kept in past expenses, not offered for new ones */
  removedAt?: string;
}

export type SplitType = 'equal' | 'exact' | 'percent' | 'shares';

export interface Split {
  memberId: string;
  /** In the expense's currency */
  amount: Minor;
  /** In the group's currency */
  baseAmount: Minor;
  /** What was typed: hundredths of a percent, or a number of shares */
  input?: number;
}

export interface Expense {
  id: string;
  description: string;
  amount: Minor;
  currency: Currency;
  /** From the expense's currency to the group's, at the time of the expense */
  rate: number;
  rateIsCustom: boolean;
  baseAmount: Minor;
  paidBy: string;
  splitType: SplitType;
  splits: Split[];
  category: CategoryRef;
  spentOn: Day;
  notes?: string;
  recurring?: string;
  /** Full timestamp, used only for ordering */
  createdAt: string;
}

export interface Settlement {
  id: string;
  from: string;
  to: string;
  amount: Minor;
  currency: Currency;
  rate: number;
  baseAmount: Minor;
  paidOn: Day;
  createdAt: string;
}

export interface Group {
  id: string;
  name: string;
  description: string;
  currency: Currency;
  createdAt: string;
  members: Member[];
  categories: CustomCategory[];
}

/** Everything that moves money in a group. Balances are always derived from it. */
export interface Ledger {
  expenses: Expense[];
  settlements: Settlement[];
}

export interface GroupData {
  group: Group;
  ledger: Ledger;
}
