// Pure functions: no Svelte, no DOM, no clock. Everything they need comes in as an argument.

/** @typedef {{ day: string, amount: number }} Expense */
/** @typedef {{ day: string, dayName: string, amount: string, height: number, isToday: boolean }} BarData */

// Same order as Date.getDay(), which starts on Sunday (0). The data starts on Monday,
// so getDay() can index this array but never the data itself.
const DAYS = [
  { key: 'sun', name: 'Sunday' },
  { key: 'mon', name: 'Monday' },
  { key: 'tue', name: 'Tuesday' },
  { key: 'wed', name: 'Wednesday' },
  { key: 'thu', name: 'Thursday' },
  { key: 'fri', name: 'Friday' },
  { key: 'sat', name: 'Saturday' },
];

const DAY_NAMES = new Map(DAYS.map(({ key, name }) => [key, name]));

const moneyFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/**
 * Checks data that comes from outside the app. Throws if it isn't a list of expenses.
 * @param {unknown} json
 * @returns {Expense[]}
 */
export function parseExpenses(json) {
  // A week without spending is seven days at 0, so an empty list means broken data
  if (!Array.isArray(json) || json.length === 0) {
    throw new Error('Expenses must be a non-empty array');
  }

  for (const item of json) {
    if (!DAY_NAMES.has(item?.day)) throw new Error(`Unknown day: ${item?.day}`);
    // Number.isFinite is also false for strings, NaN and undefined
    if (!Number.isFinite(item.amount) || item.amount < 0) {
      throw new Error(`Invalid amount for ${item.day}: ${item.amount}`);
    }
  }
  return json;
}

/** @param {Date} date */
export function getDayKey(date) {
  return DAYS[date.getDay()].key;
}

/** @param {number} amount */
export function formatMoney(amount) {
  return moneyFormat.format(amount);
}

/**
 * Height of a bar as a percentage of the tallest one.
 * @param {number} amount
 * @param {number} max
 */
export function getBarHeight(amount, max) {
  return max === 0 ? 0 : (amount / max) * 100;
}

/**
 * Turns raw expenses into what each bar displays.
 * @param {Expense[]} expenses
 * @param {Date} today
 * @returns {BarData[]}
 */
export function toBars(expenses, today) {
  const max = Math.max(0, ...expenses.map(({ amount }) => amount));
  const todayKey = getDayKey(today);

  return expenses.map(({ day, amount }) => ({
    day,
    dayName: DAY_NAMES.get(day) ?? day,
    amount: formatMoney(amount),
    height: getBarHeight(amount, max),
    isToday: day === todayKey,
  }));
}
