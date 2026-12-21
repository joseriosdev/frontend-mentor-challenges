import type { NumberFormat } from '../domain/types';
import { applyTheme, readTheme, saveTheme, systemPrefersDark, type ThemeChoice } from '../theme';

class Prefs {
  #theme = $state<ThemeChoice>(readTheme());
  numberFormat = $state<NumberFormat>('en-US');

  constructor() {
    // With "system", keep following it while the page is open
    systemPrefersDark.addEventListener('change', () => applyTheme(this.#theme));
  }

  get theme(): ThemeChoice {
    return this.#theme;
  }

  set theme(choice: ThemeChoice) {
    this.#theme = choice;
    saveTheme(choice);
    applyTheme(choice);
  }
}

export const prefs = new Prefs();
