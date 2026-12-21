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

/** Custom categories use the tag icon and the color picked for them */
export function categoryLook(ref: CategoryRef, custom: readonly CustomCategory[]): CategoryLook {
  if (ref.kind === 'preset') return CATEGORY_LOOK[ref.name];
  const found = custom.find(({ id }) => id === ref.id);
  return found ? { name: found.name, Icon: Tag, color: found.color } : CATEGORY_LOOK.Other;
}
