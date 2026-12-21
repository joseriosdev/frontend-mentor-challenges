import type { CATEGORIES, SORTS, THEMES } from './constants';

/** An amount of money in cents. Always an integer. */
export type Cents = number;

export type Category = (typeof CATEGORIES)[number];
export type ThemeId = (typeof THEMES)[number]['id'];
export type SortId = (typeof SORTS)[number]['id'];

export type Transaction = {
  id: string;
  avatar: string;
  name: string;
  category: Category;
  /** ISO timestamp in UTC, as in data.json. */
  date: string;
  /** Positive for income, negative for spending. */
  amount: Cents;
  recurring: boolean;
};

export type BillStatus = 'paid' | 'due-soon' | 'upcoming';

/** A monthly bill, worked out from a vendor's latest recurring transaction. */
export type Bill = Pick<Transaction, 'id' | 'avatar' | 'name'> & {
  /** Always positive: a bill has a size, not a direction. */
  amount: Cents;
  /** Day of the month it is due, 1 to 31. */
  day: number;
  status: BillStatus;
};

/** A category has at most one budget, so the category is its key. */
export type Budget = { category: Category; maximum: Cents; theme: ThemeId };

export type Pot = { id: string; name: string; target: Cents; total: Cents; theme: ThemeId };

/** Everything the user can change. */
export type FinanceState = { balance: Cents; budgets: Budget[]; pots: Pot[] };

/** The filters of a list page, as kept in the URL. */
export type ListQuery = { search: string; sort: SortId; category: Category | null; page: number };

export type PageId = 'overview' | 'transactions' | 'budgets' | 'pots' | 'recurring-bills';
export type ListPageId = 'transactions' | 'recurring-bills';

/** What the URL says: a page and, on list pages, its filters. */
export type Route =
  | { page: Exclude<PageId, ListPageId> }
  | { page: ListPageId; query: ListQuery };

/** Every change the user can make. Each one is handled by financeReducer(). */
export type Action =
  | { type: 'budget/add'; budget: Budget }
  | { type: 'budget/edit'; category: Category; budget: Budget }
  | { type: 'budget/delete'; category: Category }
  | { type: 'pot/add'; pot: Pot }
  | { type: 'pot/edit'; id: string; name: string; target: Cents; theme: ThemeId }
  | { type: 'pot/delete'; id: string }
  | { type: 'pot/deposit' | 'pot/withdraw'; id: string; amount: Cents }
  | { type: 'reset' };
