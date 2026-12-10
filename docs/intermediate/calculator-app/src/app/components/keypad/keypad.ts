import { Component, inject } from '@angular/core';
import { Key } from '../../core/calculator.logic';
import { CalculatorStore } from '../../core/calculator.store';
import { KeyButton } from '../key-button/key-button';
import { KEYS } from './keys';

/** Container: renders the keys from data and forwards presses to the store */
@Component({
  selector: 'app-keypad',
  imports: [KeyButton],
  templateUrl: './keypad.html',
  styleUrl: './keypad.css',
})
export class Keypad {
  private readonly store = inject(CalculatorStore);
  protected readonly keys = KEYS;

  protected press(key: Key): void {
    this.store.press(key);
  }
}
