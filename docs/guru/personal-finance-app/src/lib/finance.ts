import type { Action, Budget, FinanceState } from './types';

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
