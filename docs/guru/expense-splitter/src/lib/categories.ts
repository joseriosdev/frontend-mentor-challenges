import BedDouble from '@lucide/svelte/icons/bed-double';
import CircleEllipsis from '@lucide/svelte/icons/circle-ellipsis';
import Film from '@lucide/svelte/icons/film';
import House from '@lucide/svelte/icons/house';
import ShoppingBag from '@lucide/svelte/icons/shopping-bag';
import ShoppingCart from '@lucide/svelte/icons/shopping-cart';
import TrainFront from '@lucide/svelte/icons/train-front';
import UtensilsCrossed from '@lucide/svelte/icons/utensils-crossed';
import Zap from '@lucide/svelte/icons/zap';
import type { PresetCategory } from './domain/types';

/** How each category looks. The colors are tokens, so they follow the theme. */
export const CATEGORY_LOOK: Record<PresetCategory, { Icon: typeof House; color: string }> = {
  'Food & Drink': { Icon: UtensilsCrossed, color: 'var(--color-category-food)' },
  Transport: { Icon: TrainFront, color: 'var(--color-category-transport)' },
  Accommodation: { Icon: BedDouble, color: 'var(--color-category-accommodation)' },
  Housing: { Icon: House, color: 'var(--color-category-housing)' },
  Entertainment: { Icon: Film, color: 'var(--color-category-entertainment)' },
  Shopping: { Icon: ShoppingBag, color: 'var(--color-category-shopping)' },
  Utilities: { Icon: Zap, color: 'var(--color-category-utilities)' },
  Groceries: { Icon: ShoppingCart, color: 'var(--color-category-groceries)' },
  Other: { Icon: CircleEllipsis, color: 'var(--color-category-other)' },
};
