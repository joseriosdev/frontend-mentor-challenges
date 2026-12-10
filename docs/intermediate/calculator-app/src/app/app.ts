import { Component, inject } from '@angular/core';
import { Display } from './components/display/display';
import { Keypad } from './components/keypad/keypad';
import { ThemeToggle } from './components/theme-toggle/theme-toggle';
import { keyFromKeyboard } from './core/calculator.logic';
import { CalculatorStore } from './core/calculator.store';

@Component({
  selector: 'app-root',
  imports: [ThemeToggle, Display, Keypad],
  templateUrl: './app.html',
  styleUrl: './app.css',
  host: {
    // Angular adds and removes this listener with the component: nothing to clean up by hand
    '(document:keydown)': 'onKeydown($event)',
  },
})
export class App {
  protected readonly store = inject(CalculatorStore);

  protected onKeydown(event: KeyboardEvent): void {
    // Leave browser shortcuts (Ctrl+R, Cmd+C...) alone
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const key = keyFromKeyboard(event.key);
    if (!key) return; // arrows, Space, Tab... keep their native behavior (theme radios, focus)

    // Enter on a focused key or link already activates it natively; handling it here too would press '=' twice
    const target = event.target instanceof Element ? event.target : null;
    if (event.key === 'Enter' && target?.closest('button, a')) return;

    event.preventDefault(); // e.g. '/' opens quick find in Firefox, Backspace could navigate back
    this.store.press(key);
  }
}
