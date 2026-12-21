import { CATEGORIES, THEMES } from './constants';
import type { Action, Budget, FinanceState, Pot } from './types';

/** A category and a theme can each be used by one budget only. */
function clashes(budgets: readonly Budget[], { category, theme }: Budget): boolean {
  return budgets.some((other) => other.category === category || other.theme === theme);
}

/**
 * Every change the user can make goes through here, so the rules live in one place.
 * An impossible action returns the same state object. The forms validate first,
 * so that only guards against bugs.
 */
export function financeReducer(state: FinanceState, action: Action): FinanceState {
  const { budgets } = state;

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
  }
}

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null;
}

function isCents(value: unknown, minimum: number): value is number {
  return Number.isSafeInteger(value) && (value as number) >= minimum;
}

function hasTheme({ theme }: Json): boolean {
  return THEMES.some(({ id }) => id === theme);
}

function isBudget(value: unknown): value is Budget {
  return (
    isObject(value) &&
    CATEGORIES.some((name) => name === value.category) &&
    isCents(value.maximum, 1) &&
    hasTheme(value)
  );
}

function isPot(value: unknown): value is Pot {
  return (
    isObject(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    isCents(value.target, 1) &&
    isCents(value.total, 0) &&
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
    allDifferent(pots.map(({ theme }) => theme));
  return unique ? { balance, budgets, pots } : null;
}
