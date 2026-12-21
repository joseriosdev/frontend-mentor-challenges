import BedDouble from '@lucide/svelte/icons/bed-double';
import CircleEllipsis from '@lucide/svelte/icons/circle-ellipsis';
import Film from '@lucide/svelte/icons/film';
import House from '@lucide/svelte/icons/house';
import ShoppingBag from '@lucide/svelte/icons/shopping-bag';
import ShoppingCart from '@lucide/svelte/icons/shopping-cart';
import Tag from '@lucide/svelte/icons/tag';
import TrainFront from '@lucide/svelte/icons/train-front';
import UtensilsCrossed from '@lucide/svelte/icons/utensils-crossed';
import Zap from '@lucide/svelte/icons/zap';
import type { CategoryRef, CustomCategory, PresetCategory } from './domain/types';

export interface CategoryLook {
  name: string;
  Icon: typeof House;
  /** A token for preset categories, so they follow the theme */
  color: string;
}

const preset = (name: PresetCategory, Icon: typeof House, token: string): CategoryLook => ({
  name,
  Icon,
  color: `var(--color-category-${token})`,
});

/** How each category looks. The colors are tokens, so they follow the theme. */
export const CATEGORY_LOOK: Record<PresetCategory, CategoryLook> = {
  'Food & Drink': preset('Food & Drink', UtensilsCrossed, 'food'),
  Transport: preset('Transport', TrainFront, 'transport'),
  Accommodation: preset('Accommodation', BedDouble, 'accommodation'),
  Housing: preset('Housing', House, 'housing'),
  Entertainment: preset('Entertainment', Film, 'entertainment'),
  Shopping: preset('Shopping', ShoppingBag, 'shopping'),
  Utilities: preset('Utilities', Zap, 'utilities'),
  Groceries: preset('Groceries', ShoppingCart, 'groceries'),
  Other: preset('Other', CircleEllipsis, 'other'),
};

/**
 * The colors a custom category can take: the preset ones, saved by name ("transport"), not
 * as a hex value. The name becomes a token, so a custom category follows the theme too.
 */
export const CATEGORY_TONES = [
  'food', 'transport', 'accommodation', 'housing', 'entertainment', 'shopping', 'utilities', 'groceries', 'other',
] as const;

/** What a screen reader says for each swatch: the color, as the eye sees it */
export const TONE_NAMES: Record<(typeof CATEGORY_TONES)[number], string> = {
  food: 'Orange', transport: 'Blue', accommodation: 'Violet', housing: 'Teal', entertainment: 'Pink',
  shopping: 'Amber', utilities: 'Lime', groceries: 'Green', other: 'Gray',
};

export const toneColor = (tone: string): string =>
  CATEGORY_TONES.some((known) => known === tone) ? `var(--color-category-${tone})` : 'var(--color-category-other)';

/** Custom categories use the tag icon and the color picked for them */
export function categoryLook(ref: CategoryRef, custom: readonly CustomCategory[]): CategoryLook {
  if (ref.kind === 'preset') return CATEGORY_LOOK[ref.name];
  const found = custom.find(({ id }) => id === ref.id);
  return found ? { name: found.name, Icon: Tag, color: toneColor(found.color) } : CATEGORY_LOOK.Other;
}
