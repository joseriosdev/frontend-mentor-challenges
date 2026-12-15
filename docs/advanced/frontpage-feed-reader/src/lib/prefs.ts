// User preferences: a pure reducer plus a parser that turns whatever IndexedDB
// returns (old versions, hand-edited values, nothing) into valid Prefs.
// T2 holds the dashboard's own choices; T4 adds layout, T5 appearance and reading.

import type { Layout, SavedSort, SortOrder } from './types.ts';

/** 'system' leaves the choice to the OS (prefers-* media queries) */
export type ThemePref = 'system' | 'light' | 'dark';
export type ContrastPref = 'system' | 'standard' | 'more';
export type MotionPref = 'system' | 'reduce';
export type TextSize = 's' | 'm' | 'l' | 'xl';
export type LineHeight = 'compact' | 'comfortable' | 'spacious';
export type LineLength = 'narrow' | 'normal' | 'wide';
export type ReaderFont = 'serif' | 'sans' | 'hyperlegible';

export interface Prefs {
  /** Comfortable (the preview's), Compact or Cards */
  layout: Layout;
  sort: SortOrder;
  /** Saved: by when it was saved, or by its own date */
  savedSort: SavedSort;
  /** Desktop only: the persistent sidebar is hidden */
  sidebarCollapsed: boolean;
  /** Category ids whose feed list is folded in the sidebar (new ones start open) */
  collapsedCategories: string[];
  /** The last searches, newest first (at most MAX_RECENT_SEARCHES) */
  recentSearches: string[];
  // Appearance (Settings)
  theme: ThemePref;
  contrast: ContrastPref;
  motion: MotionPref;
  // Reading (Settings): the reader view's typography
  textSize: TextSize;
  lineHeight: LineHeight;
  lineLength: LineLength;
  readerFont: ReaderFont;
}

export const MAX_RECENT_SEARCHES = 5;

/** Puts a query on top of the recent list: a repeat moves up instead of appearing twice. */
export function withRecentSearch(list: string[], query: string): string[] {
  const q = query.trim();
  if (!q) return list;
  const rest = list.filter((s) => s.toLowerCase() !== q.toLowerCase());
  return [q, ...rest].slice(0, MAX_RECENT_SEARCHES);
}

export const defaultPrefs: Prefs = {
  layout: 'comfortable',
  sort: 'newest',
  savedSort: 'saved',
  sidebarCollapsed: false,
  collapsedCategories: [],
  recentSearches: [],
  theme: 'system',
  contrast: 'system',
  motion: 'system',
  textSize: 'm',
  lineHeight: 'comfortable',
  lineLength: 'normal',
  readerFont: 'serif',
};

/** What Settings shows and "Reset to defaults" puts back (not the dashboard's own state). */
export const SETTINGS_KEYS = [
  'theme',
  'contrast',
  'motion',
  'layout',
  'textSize',
  'lineHeight',
  'lineLength',
  'readerFont',
] as const satisfies readonly (keyof Prefs)[];

export function defaultSettings(): Partial<Prefs> {
  return Object.fromEntries(SETTINGS_KEYS.map((key) => [key, defaultPrefs[key]]));
}

export interface PrefsState {
  prefs: Prefs;
  /** 'user' = changed here, so it must be saved; 'storage' = just read, nothing to save */
  source: 'storage' | 'user';
  /**
   * False until IndexedDB answered. Until then the prefs are only defaults,
   * and applying them to <html> would undo what the no-flash script set.
   */
  loaded: boolean;
}

export type PrefsAction =
  | { type: 'prefsLoaded'; prefs: Prefs }
  | { type: 'prefsChanged'; patch: Partial<Prefs> }
  | { type: 'categoryToggled'; id: string };

export function prefsReducer(state: PrefsState, action: PrefsAction): PrefsState {
  switch (action.type) {
    case 'prefsLoaded':
      return { prefs: action.prefs, source: 'storage', loaded: true };
    case 'prefsChanged':
      return { prefs: { ...state.prefs, ...action.patch }, source: 'user', loaded: true };
    case 'categoryToggled': {
      const collapsed = state.prefs.collapsedCategories;
      const next = collapsed.includes(action.id) ? collapsed.filter((id) => id !== action.id) : [...collapsed, action.id];
      return { prefs: { ...state.prefs, collapsedCategories: next }, source: 'user', loaded: true };
    }
  }
}

/** The stored value when it is one of the allowed ones, else the fallback. */
function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

/** Keeps every valid stored field and falls back to the default for the rest. */
export function parsePrefs(raw: unknown): Prefs {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const d = defaultPrefs;
  return {
    layout: r.layout === 'compact' || r.layout === 'cards' ? r.layout : 'comfortable',
    sort: r.sort === 'oldest' ? 'oldest' : 'newest',
    savedSort: r.savedSort === 'published' ? 'published' : 'saved',
    sidebarCollapsed: r.sidebarCollapsed === true,
    collapsedCategories: Array.isArray(r.collapsedCategories)
      ? r.collapsedCategories.filter((id): id is string => typeof id === 'string')
      : [],
    recentSearches: Array.isArray(r.recentSearches)
      ? r.recentSearches.filter((q): q is string => typeof q === 'string' && q.trim() !== '').slice(0, MAX_RECENT_SEARCHES)
      : [],
    theme: oneOf(r.theme, ['system', 'light', 'dark'], d.theme),
    contrast: oneOf(r.contrast, ['system', 'standard', 'more'], d.contrast),
    motion: oneOf(r.motion, ['system', 'reduce'], d.motion),
    textSize: oneOf(r.textSize, ['s', 'm', 'l', 'xl'], d.textSize),
    lineHeight: oneOf(r.lineHeight, ['compact', 'comfortable', 'spacious'], d.lineHeight),
    lineLength: oneOf(r.lineLength, ['narrow', 'normal', 'wide'], d.lineLength),
    readerFont: oneOf(r.readerFont, ['serif', 'sans', 'hyperlegible'], d.readerFont),
  };
}
