import { CATEGORIES, MAX_AMOUNT, THEMES } from './constants';
import { sameName } from './pots';
import { initialState } from './seed';
import type { Action, Budget, FinanceState, Pot } from './types';

/** A category and a theme can each be used by one budget only. */
function clashes(budgets: readonly Budget[], { category, theme }: Budget): boolean {
  return budgets.some((other) => other.category === category || other.theme === theme);
}

/** A name and a theme can each be used by one pot only. */
function potClashes(pots: readonly Pot[], { name, theme }: Pick<Pot, 'name' | 'theme'>): boolean {
  return pots.some((other) => sameName(other.name, name) || other.theme === theme);
}

function replacePot(pots: readonly Pot[], changed: Pot): Pot[] {
  return pots.map((pot) => (pot.id === changed.id ? changed : pot));
}

/**
 * Every change the user can make goes through here, so the rules live in one place.
 * An impossible action returns the same state object. The forms validate first,
 * so that only guards against bugs.
 *
 * Money only moves: apart from reset, no action changes the balance plus the total of all pots.
 */
export function financeReducer(state: FinanceState, action: Action): FinanceState {
  const { balance, budgets, pots } = state;

  switch (action.type) {
    case 'budget/add':
      if (clashes(budgets, action.budget)) return state;
      return { ...state, budgets: [...budgets, action.budget] };

    case 'budget/edit': {
      const others = budgets.filter(({ category }) => category !== action.category);
      if (others.length === budgets.length || clashes(others, action.budget)) return state;
      return {
        ...state,
        budgets: budgets.map((budget) =>
          budget.category === action.category ? action.budget : budget,
        ),
      };
    }

    case 'budget/delete': {
      const others = budgets.filter(({ category }) => category !== action.category);
      return others.length === budgets.length ? state : { ...state, budgets: others };
    }

    case 'pot/add': {
      const { pot } = action;
      // A new pot starts empty: money can only come from the balance, through a deposit
      if (pot.total !== 0 || pots.some(({ id }) => id === pot.id) || potClashes(pots, pot)) return state;
      return { ...state, pots: [...pots, pot] };
    }

    case 'pot/edit': {
      const { id, name, target, theme } = action;
      const pot = pots.find((other) => other.id === id);
      const others = pots.filter((other) => other.id !== id);
      if (!pot || target < pot.total || potClashes(others, { name, theme })) return state;
      return { ...state, pots: replacePot(pots, { ...pot, name, target, theme }) };
    }

    case 'pot/delete': {
      const pot = pots.find(({ id }) => id === action.id);
      if (!pot) return state;
      return {
        ...state,
        balance: balance + pot.total,
        pots: pots.filter((other) => other !== pot),
      };
    }

    case 'pot/deposit': {
      const pot = pots.find(({ id }) => id === action.id);
      const { amount } = action;
      if (!pot || !isCents(amount, 1) || amount > balance || amount > pot.target - pot.total) return state;
      return {
        ...state,
        balance: balance - amount,
        pots: replacePot(pots, { ...pot, total: pot.total + amount }),
      };
    }

    case 'pot/withdraw': {
      const pot = pots.find(({ id }) => id === action.id);
      const { amount } = action;
      if (!pot || !isCents(amount, 1) || amount > pot.total) return state;
      return {
        ...state,
        balance: balance + amount,
        pots: replacePot(pots, { ...pot, total: pot.total - amount }),
      };
    }

    case 'reset':
      return initialState;
  }
}

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null;
}

function isCents(value: unknown, minimum: number): value is number {
  return Number.isSafeInteger(value) && (value as number) >= minimum;
}

/** A budget's maximum or a pot's target: the same limits as in the forms. */
function isLimit(value: unknown): value is number {
  return isCents(value, 1) && value <= MAX_AMOUNT;
}

function hasTheme({ theme }: Json): boolean {
  return THEMES.some(({ id }) => id === theme);
}

function isBudget(value: unknown): value is Budget {
  return (
    isObject(value) &&
    CATEGORIES.some((name) => name === value.category) &&
    isLimit(value.maximum) &&
    hasTheme(value)
  );
}

function isPot(value: unknown): value is Pot {
  return (
    isObject(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    isLimit(value.target) &&
    isCents(value.total, 0) &&
    value.total <= value.target &&
    hasTheme(value)
  );
}

function allDifferent(values: readonly string[]): boolean {
  return new Set(values).size === values.length;
}

/**
 * Text from localStorage → a trusted state, or null when any part of it is wrong.
 * Anyone can edit storage and an older version may have written it, so nothing is assumed.
 */
export function parseStored(text: string): FinanceState | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }

  if (!isObject(data)) return null;
  const { balance, budgets, pots } = data;
  if (!isCents(balance, 0)) return null;
  if (!Array.isArray(budgets) || !budgets.every(isBudget)) return null;
  if (!Array.isArray(pots) || !pots.every(isPot)) return null;

  const unique =
    allDifferent(budgets.map(({ category }) => category)) &&
    allDifferent(budgets.map(({ theme }) => theme)) &&
    allDifferent(pots.map(({ id }) => id)) &&
    !pots.some((pot, index) => pots.slice(0, index).some(({ name }) => sameName(name, pot.name))) &&
    allDifferent(pots.map(({ theme }) => theme));
  return unique ? { balance, budgets, pots } : null;
}
