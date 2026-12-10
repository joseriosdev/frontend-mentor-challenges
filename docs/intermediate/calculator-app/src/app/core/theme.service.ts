import { DOCUMENT, Injectable, effect, inject, signal } from '@angular/core';

export type ThemeId = 1 | 2 | 3;
export const THEMES: readonly ThemeId[] = [1, 2, 3];

/** Must match the key read by the inline script in src/index.html */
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

  /**
   * The inline script in src/index.html picks the first theme (saved choice, else system light → 2,
   * else 1) and sets <html data-theme> before Angular boots, to avoid a flash of theme 1.
   * That script is the single place for the rule: the service just adopts its result.
   */
  private initialTheme(): ThemeId {
    return parseTheme(this.document.documentElement.dataset['theme'] ?? null) ?? 1;
  }
}
