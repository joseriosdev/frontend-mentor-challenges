import { Injectable, computed, signal } from '@angular/core';
import {
  CalcState,
  INITIAL_STATE,
  Key,
  formatExpression,
  formatNumber,
  press,
} from './calculator.logic';

/**
 * Single source of truth for the calculator. All changes go through press(),
 * which delegates to the pure reducer; components only read the computed values.
 */
@Injectable({ providedIn: 'root' })
export class CalculatorStore {
  private readonly state = signal<CalcState>(INITIAL_STATE);

  /** Main number on the screen, or the error message */
  readonly displayValue = computed(() => {
    const { error, current, tokens } = this.state();
    if (error) return error;
    // Right after an operator nothing is being typed: keep showing the previous number, like a real calculator
    const shown = current || tokens[tokens.length - 2] || '0';
    return formatNumber(shown);
  });

  /** Pending expression shown above the number, e.g. '12 + 3 x' */
  readonly expressionText = computed(() => formatExpression(this.state().tokens));

  readonly hasError = computed(() => this.state().error !== null);

  press(key: Key): void {
    this.state.update((state) => press(state, key));
  }
}
