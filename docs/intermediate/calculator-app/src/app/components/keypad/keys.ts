import { Digit, Key } from '../../core/calculator.logic';

// Keypad layout: presentation data (labels, spoken names, colors), rendered with @for.
// Kept next to the keypad, apart from the pure logic: it says how the keys look, not what they do.
// Order = visual order = tab order.

export type KeyVariant = 'default' | 'accent' | 'primary';

export interface KeyDef {
  readonly value: Key;
  readonly label: string;
  readonly ariaLabel?: string;
  readonly variant: KeyVariant;
  readonly wide?: boolean;
}

const digitKey = (d: Digit): KeyDef => ({ value: d, label: d, variant: 'default' });

export const KEYS: readonly KeyDef[] = [
  digitKey('7'),
  digitKey('8'),
  digitKey('9'),
  { value: 'DEL', label: 'DEL', ariaLabel: 'delete', variant: 'accent' },
  digitKey('4'),
  digitKey('5'),
  digitKey('6'),
  { value: '+', label: '+', ariaLabel: 'plus', variant: 'default' },
  digitKey('1'),
  digitKey('2'),
  digitKey('3'),
  { value: '-', label: '-', ariaLabel: 'minus', variant: 'default' },
  { value: '.', label: '.', ariaLabel: 'decimal point', variant: 'default' },
  digitKey('0'),
  { value: '/', label: '/', ariaLabel: 'divide', variant: 'default' },
  { value: 'x', label: 'x', ariaLabel: 'multiply', variant: 'default' },
  { value: 'RESET', label: 'RESET', ariaLabel: 'reset', variant: 'accent', wide: true },
  { value: '=', label: '=', ariaLabel: 'equals', variant: 'primary', wide: true },
];
