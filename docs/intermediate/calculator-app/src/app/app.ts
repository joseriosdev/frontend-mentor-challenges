import { Component, inject } from '@angular/core';
import { Display } from './components/display/display';
import { Keypad } from './components/keypad/keypad';
import { ThemeToggle } from './components/theme-toggle/theme-toggle';
import { CalculatorStore } from './core/calculator.store';

@Component({
  selector: 'app-root',
  imports: [ThemeToggle, Display, Keypad],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly store = inject(CalculatorStore);
}
