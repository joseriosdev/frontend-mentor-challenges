import { useCallback, useEffect, useState } from 'react';
import { resolveTheme, THEME_STORAGE_KEY } from '../lib/theme';
import type { Theme } from '../lib/types';

function readStored(): string | null {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    return null; // storage blocked (privacy settings)
  }
}

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

/**
 * The current theme and a toggle. The <html> class is the source of truth: the inline
 * script in index.html set it before the first paint, so the initial state just reads it.
 */
export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  );

  const toggle = useCallback(() => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // private mode can throw: the theme still switches for this visit
    }
    setTheme(next);
  }, [theme]);

  // Until the user picks a theme, follow the system one live. Once a choice is stored,
  // resolveTheme() returns it and this listener changes nothing.
  useEffect(() => {
    const query = matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      const next = resolveTheme(readStored(), query.matches);
      applyTheme(next);
      setTheme(next);
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return [theme, toggle];
}
