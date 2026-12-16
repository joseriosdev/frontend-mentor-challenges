import type { Theme } from './types';

export const THEME_STORAGE_KEY = 'theme';

/**
 * A valid stored choice wins, otherwise the system preference.
 * index.html repeats this logic in an inline script, so the class is set before the first paint.
 */
export function resolveTheme(stored: string | null, prefersDark: boolean): Theme {
  if (stored === 'light' || stored === 'dark') return stored;
  return prefersDark ? 'dark' : 'light';
}
