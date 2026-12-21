/** Categories, in the order the filter dropdown shows them. */
export const CATEGORIES = [
  'Entertainment',
  'Bills',
  'Groceries',
  'Dining Out',
  'Transportation',
  'Personal Care',
  'Education',
  'Lifestyle',
  'Shopping',
  'General',
] as const;

/** Budget and pot colors, in the order the theme dropdown shows them. */
export const THEMES = [
  { id: 'green', name: 'Green', color: '#277C78' },
  { id: 'yellow', name: 'Yellow', color: '#F2CDAC' },
  { id: 'cyan', name: 'Cyan', color: '#82C9D7' },
  { id: 'navy', name: 'Navy', color: '#626070' },
  { id: 'red', name: 'Red', color: '#C94736' },
  { id: 'purple', name: 'Purple', color: '#826CB0' },
  { id: 'turquoise', name: 'Turquoise', color: '#597C7C' },
  { id: 'brown', name: 'Brown', color: '#93674F' },
  { id: 'magenta', name: 'Magenta', color: '#934F6F' },
  { id: 'blue', name: 'Blue', color: '#3F82B2' },
  { id: 'navy-grey', name: 'Navy Grey', color: '#97A0AC' },
  { id: 'army-green', name: 'Army Green', color: '#7F9161' },
  { id: 'pink', name: 'Pink', color: '#AF81BA' },
  { id: 'gold', name: 'Gold', color: '#CAB361' },
  { id: 'orange', name: 'Orange', color: '#BE6C49' },
] as const;

/** Sort orders shared by Transactions and Recurring Bills. The first one is the default. */
export const SORTS = [
  { id: 'latest', label: 'Latest' },
  { id: 'oldest', label: 'Oldest' },
  { id: 'a-to-z', label: 'A to Z' },
  { id: 'z-to-a', label: 'Z to A' },
  { id: 'highest', label: 'Highest' },
  { id: 'lowest', label: 'Lowest' },
] as const;

export const PAGE_SIZE = 10;

/** The highest budget or pot target, in cents: $999,999,999.99. More breaks the layout, and in the end the cents. */
export const MAX_AMOUNT = 99_999_999_999;

export const STORAGE_KEY = 'personal-finance-app:v1';
export const SIDEBAR_KEY = 'personal-finance-app:sidebar';

/** The CSS color of a budget or pot theme. Themes are data, so they are applied with style:. */
export function themeColor(theme: (typeof THEMES)[number]['id']): string {
  return THEMES.find(({ id }) => id === theme)!.color;
}
