import { Component, input, output } from '@angular/core';
import { KeyVariant } from '../../core/calculator.logic';

/**
 * One calculator key. Presentational: it gets everything through inputs and reports
 * clicks through an output. The attribute selector makes the host element the
 * native <button> itself, so there is no wrapper inside the keypad grid.
 */
@Component({
  selector: 'button[appKey]',
  templateUrl: './key-button.html',
  styleUrl: './key-button.css',
  host: {
    type: 'button',
    class: 'key',
    '[class.key--accent]': "variant() === 'accent'",
    '[class.key--primary]': "variant() === 'primary'",
    '[class.key--wide]': 'wide()',
    '[attr.aria-label]': 'accessibleName() ?? null',
    '(click)': 'pressed.emit()',
  },
})
export class KeyButton {
  readonly label = input.required<string>();
  /** Spoken name when the label is a symbol ('x' → 'multiply') */
  readonly accessibleName = input<string>();
  readonly variant = input<KeyVariant>('default');
  /** Spans two grid columns (RESET, =) */
  readonly wide = input(false);

  readonly pressed = output<void>();
}
