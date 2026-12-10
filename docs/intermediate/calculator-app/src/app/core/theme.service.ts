import { DOCUMENT, Injectable, effect, inject, signal } from '@angular/core';

export type ThemeId = 1 | 2 | 3;
export const THEMES: readonly ThemeId[] = [1, 2, 3];

/** Same key and rule as the inline script in src/index.html, which applies the theme before Angular boots */
export const THEME_STORAGE_KEY = 'calc-theme';

/** Accepts only '1', '2' or '3'; anything else (missing, tampered with) is null */
export function parseTheme(value: string | null): ThemeId | null {
  return value === '1' || value === '2' || value === '3' ? (Number(value) as ThemeId) : null;
}

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly current = signal<ThemeId>(this.initialTheme());

  /** Read-only for components: they change it through select() */
  readonly theme = this.current.asReadonly();

  constructor() {
    // One place turns state into DOM: runs now for the initial theme and on every change
    effect(() => {
      this.document.documentElement.dataset['theme'] = String(this.current());
    });
  }

  /** A user choice: applied and remembered. Never called on load, so the system preference keeps working until the user picks */
  select(theme: ThemeId): void {
    this.current.set(theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, String(theme));
    } catch {
      // Storage can be unavailable (privacy mode, blocked cookies): the theme still applies for this visit
    }
  }

  private initialTheme(): ThemeId {
    let saved: ThemeId | null = null;
    try {
      saved = parseTheme(localStorage.getItem(THEME_STORAGE_KEY));
    } catch {
      // ignore, as above
    }
    if (saved) return saved;
    const prefersLight = this.document.defaultView?.matchMedia('(prefers-color-scheme: light)').matches;
    return prefersLight ? 2 : 1;
  }
}
