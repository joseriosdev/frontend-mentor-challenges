export const THEMES = ['system', 'light', 'dark'] as const;
export type ThemeChoice = (typeof THEMES)[number];

/** Also read by the inline script in index.html, which runs before this module exists */
const STORAGE_KEY = 'expense-splitter:theme';

export const systemPrefersDark = matchMedia('(prefers-color-scheme: dark)');

/** Storage can be blocked by the browser: the theme then lasts until the page closes. */
export function readTheme(): ThemeChoice {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return THEMES.find((theme) => theme === saved) ?? 'system';
  } catch {
    return 'system';
  }
}

export function saveTheme(choice: ThemeChoice): void {
  try {
    localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // Nothing to do: the choice still applies to this visit
  }
}

export function applyTheme(choice: ThemeChoice): void {
  const dark = choice === 'dark' || (choice === 'system' && systemPrefersDark.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}
