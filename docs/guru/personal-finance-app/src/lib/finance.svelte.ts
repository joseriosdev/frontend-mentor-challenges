import { STORAGE_KEY } from './constants';
import { financeReducer, parseStored } from './finance';
import { initialState } from './seed';
import type { Action, FinanceState } from './types';

// Storage can be blocked or full: the app then works, but forgets the changes on reload
function load(): FinanceState {
  try {
    return parseStored(localStorage.getItem(STORAGE_KEY) ?? '') ?? initialState;
  } catch {
    return initialState;
  }
}

function save(state: FinanceState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // see load
  }
}

/** Balance, budgets and pots. Pages read them here and change them with dispatch(). */
class Finance {
  // raw: the reducer returns a new object for every change, so nothing inside is mutated
  #state = $state.raw<FinanceState>(load());

  get state(): FinanceState {
    return this.#state;
  }

  dispatch(action: Action) {
    const next = financeReducer(this.#state, action);
    if (next === this.#state) return;
    this.#state = next;
    save(next);
  }
}

export const finance = new Finance();
