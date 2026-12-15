// User preferences: a pure reducer plus a parser that turns whatever IndexedDB
// returns (old versions, hand-edited values, nothing) into valid Prefs.
// T2 holds the dashboard's own choices; T4/T5 add layout, theme and reading.

import type { SavedSort, SortOrder } from './types.ts';

export interface Prefs {
  sort: SortOrder;
  /** Saved: by when it was saved, or by its own date */
  savedSort: SavedSort;
  /** Desktop only: the persistent sidebar is hidden */
  sidebarCollapsed: boolean;
  /** Category ids whose feed list is folded in the sidebar (new ones start open) */
  collapsedCategories: string[];
}

export const defaultPrefs: Prefs = {
  sort: 'newest',
  savedSort: 'saved',
  sidebarCollapsed: false,
  collapsedCategories: [],
};

export interface PrefsState {
  prefs: Prefs;
  /** 'user' = changed here, so it must be saved; 'storage' = just read, nothing to save */
  source: 'storage' | 'user';
}

export type PrefsAction =
  | { type: 'prefsLoaded'; prefs: Prefs }
  | { type: 'prefsChanged'; patch: Partial<Prefs> }
  | { type: 'categoryToggled'; id: string };

export function prefsReducer(state: PrefsState, action: PrefsAction): PrefsState {
  switch (action.type) {
    case 'prefsLoaded':
      return { prefs: action.prefs, source: 'storage' };
    case 'prefsChanged':
      return { prefs: { ...state.prefs, ...action.patch }, source: 'user' };
    case 'categoryToggled': {
      const collapsed = state.prefs.collapsedCategories;
      const next = collapsed.includes(action.id) ? collapsed.filter((id) => id !== action.id) : [...collapsed, action.id];
      return { prefs: { ...state.prefs, collapsedCategories: next }, source: 'user' };
    }
  }
}

/** Keeps every valid stored field and falls back to the default for the rest. */
export function parsePrefs(raw: unknown): Prefs {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    sort: r.sort === 'oldest' ? 'oldest' : 'newest',
    savedSort: r.savedSort === 'published' ? 'published' : 'saved',
    sidebarCollapsed: r.sidebarCollapsed === true,
    collapsedCategories: Array.isArray(r.collapsedCategories)
      ? r.collapsedCategories.filter((id): id is string => typeof id === 'string')
      : [],
  };
}
