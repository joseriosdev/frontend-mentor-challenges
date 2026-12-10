// Pure calculator logic: no Angular, no DOM. Everything here is unit tested.

export type Operator = '+' | '-' | 'x' | '/';
export type Digit = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9';
export type Key = Digit | '.' | Operator | 'DEL' | 'RESET' | '=';

export interface CalcState {
  /** Completed part of the expression, numbers and operators alternating: ['12', '+', '3', 'x'] */
  readonly tokens: readonly string[];
  /** The number being typed; '' right after an operator */
  readonly current: string;
  /** True right after '=': the next digit starts a new number */
  readonly justEvaluated: boolean;
  /** Message shown instead of a number, e.g. after dividing by zero */
  readonly error: string | null;
}

export const INITIAL_STATE: CalcState = {
  tokens: [],
  current: '0',
  justEvaluated: false,
  error: null,
};

export const DIVIDE_BY_ZERO_MESSAGE = "Can't divide by 0";
export const MAX_DIGITS = 15;
/** Significant digits kept in results, enough to hide float noise like 0.30000000000000004 */
const RESULT_PRECISION = 12;

export class DivisionByZeroError extends Error {
  constructor() {
    super(DIVIDE_BY_ZERO_MESSAGE);
    this.name = 'DivisionByZeroError';
  }
}

export function isOperator(token: string): token is Operator {
  return token === '+' || token === '-' || token === 'x' || token === '/';
}

function isDigit(key: string): key is Digit {
  return key.length === 1 && key >= '0' && key <= '9';
}

// ---------------------------------------------------------------------------
// evaluate: two passes, so x and / bind tighter than + and -
// ---------------------------------------------------------------------------

/**
 * Evaluates alternating number/operator tokens with operator precedence.
 * ['2', '+', '3', 'x', '4'] → 14. Throws DivisionByZeroError on '/ 0'.
 */
export function evaluate(tokens: readonly string[]): number {
  if (tokens.length === 0 || tokens.length % 2 === 0) {
    throw new Error(`Malformed expression: ${tokens.join(' ')}`);
  }

  // Pass 1: fold every x and / into the term on its left. 2 + 3 x 4 → terms [2, 12], ops [+]
  const terms: number[] = [Number(tokens[0])];
  const addOps: ('+' | '-')[] = [];
  for (let i = 1; i < tokens.length; i += 2) {
    const op = tokens[i];
    const value = Number(tokens[i + 1]);
    const last = terms.length - 1;
    if (op === 'x') {
      terms[last] *= value;
    } else if (op === '/') {
      if (value === 0) throw new DivisionByZeroError();
      terms[last] /= value;
    } else if (op === '+' || op === '-') {
      addOps.push(op);
      terms.push(value);
    } else {
      throw new Error(`Unknown operator: ${op}`);
    }
  }

  // Pass 2: + and - from left to right
  let result = terms[0];
  addOps.forEach((op, i) => {
    result = op === '+' ? result + terms[i + 1] : result - terms[i + 1];
  });

  const rounded = Number(result.toPrecision(RESULT_PRECISION));
  return Object.is(rounded, -0) ? 0 : rounded;
}

// ---------------------------------------------------------------------------
// press: the reducer. Every key goes through here and returns a NEW state.
// ---------------------------------------------------------------------------

export function press(state: CalcState, key: Key): CalcState {
  if (isDigit(key)) return inputDigit(state, key);
  if (isOperator(key)) return inputOperator(state, key);
  switch (key) {
    case '.':
      return inputDecimal(state);
    case '=':
      return equals(state);
    case 'DEL':
      return deleteLast(state);
    case 'RESET':
      return INITIAL_STATE;
  }
}

function inputDigit(state: CalcState, digit: Digit): CalcState {
  if (state.error || state.justEvaluated) return { ...INITIAL_STATE, current: digit };
  if (state.current === '0') return { ...state, current: digit }; // no leading zeros
  if (countDigits(state.current) >= MAX_DIGITS) return state;
  return { ...state, current: state.current + digit };
}

function inputDecimal(state: CalcState): CalcState {
  if (state.error || state.justEvaluated) return { ...INITIAL_STATE, current: '0.' };
  if (state.current.includes('.')) return state; // one decimal point per number
  return { ...state, current: (state.current || '0') + '.' };
}

function inputOperator(state: CalcState, op: Operator): CalcState {
  if (state.error) return { ...INITIAL_STATE, tokens: ['0', op], current: '' };
  if (state.current === '') {
    // An operator was just pressed: the new one replaces it
    return { ...state, tokens: [...state.tokens.slice(0, -1), op] };
  }
  // After '=', the result simply becomes the first number of the new expression
  return {
    tokens: [...state.tokens, trimNumber(state.current), op],
    current: '',
    justEvaluated: false,
    error: null,
  };
}

function equals(state: CalcState): CalcState {
  if (state.error || state.tokens.length === 0) return state; // nothing new to compute
  const tokens =
    state.current === ''
      ? state.tokens.slice(0, -1) // drop a dangling operator: '5 + =' → 5
      : [...state.tokens, trimNumber(state.current)];
  try {
    const result = evaluate(tokens);
    return { tokens: [], current: String(result), justEvaluated: true, error: null };
  } catch (err) {
    if (err instanceof DivisionByZeroError) return { ...INITIAL_STATE, error: err.message };
    throw err;
  }
}

function deleteLast(state: CalcState): CalcState {
  if (state.error) return INITIAL_STATE;
  if (state.current === '') {
    // Right after an operator: remove it and bring the previous number back for editing
    const previous = state.tokens[state.tokens.length - 2];
    return { ...state, tokens: state.tokens.slice(0, -2), current: previous };
  }
  if (state.justEvaluated && state.current.includes('e')) return INITIAL_STATE; // 1e+21 isn't editable
  const next = state.current.slice(0, -1);
  return {
    ...state,
    current: next === '' || next === '-' ? '0' : next,
    justEvaluated: false,
  };
}

/** '5.' → '5': a trailing decimal point means nothing once the number is complete */
function trimNumber(value: string): string {
  return value.endsWith('.') ? value.slice(0, -1) : value;
}

function countDigits(value: string): number {
  return value.replace(/\D/g, '').length;
}

// ---------------------------------------------------------------------------
// Formatting for the screen
// ---------------------------------------------------------------------------

/**
 * Adds thousands separators to the integer part only, keeping the sign, the decimals
 * and a trailing '.' exactly as typed: '1234.50' → '1,234.50', '1234.' → '1,234.'.
 * Anything that isn't a plain decimal number (exponent form, a message) is returned as is.
 */
export function formatNumber(raw: string): string {
  const match = /^(-?)(\d+)(\.\d*)?$/.exec(raw);
  if (!match) return raw;
  const [, sign, integer, decimals = ''] = match;
  return sign + integer.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + decimals;
}

/** ['12', '+', '3', 'x'] → '12 + 3 x' */
export function formatExpression(tokens: readonly string[]): string {
  return tokens.map((t) => (isOperator(t) ? t : formatNumber(t))).join(' ');
}

// ---------------------------------------------------------------------------
// Keyboard adapter: physical keys → the same Key type the buttons use
// ---------------------------------------------------------------------------

export function keyFromKeyboard(key: string): Key | null {
  if (isDigit(key)) return key;
  switch (key) {
    case '.':
    case ',':
      return '.';
    case '+':
    case '-':
    case '/':
      return key;
    case '*':
    case 'x':
    case 'X':
      return 'x';
    case 'Enter':
    case '=':
      return '=';
    case 'Backspace':
      return 'DEL';
    case 'Escape':
    case 'Delete':
      return 'RESET';
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Keypad layout: data, rendered with @for. Order = visual order = tab order.
// ---------------------------------------------------------------------------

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
