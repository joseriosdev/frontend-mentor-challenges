<script module lang="ts">
  import caretDown from '../assets/icons/icon-caret-down.svg';
  import caretLeft from '../assets/icons/icon-caret-left.svg';
  import caretRight from '../assets/icons/icon-caret-right.svg';
  import closeModal from '../assets/icons/icon-close-modal.svg';
  import ellipsis from '../assets/icons/icon-ellipsis.svg';
  import filterMobile from '../assets/icons/icon-filter-mobile.svg';
  import minimizeMenu from '../assets/icons/icon-minimize-menu.svg';
  import navBudgets from '../assets/icons/icon-nav-budgets.svg';
  import navOverview from '../assets/icons/icon-nav-overview.svg';
  import navPots from '../assets/icons/icon-nav-pots.svg';
  import navRecurringBills from '../assets/icons/icon-nav-recurring-bills.svg';
  import navTransactions from '../assets/icons/icon-nav-transactions.svg';
  import search from '../assets/icons/icon-search.svg';
  import sortMobile from '../assets/icons/icon-sort-mobile.svg';

  // [file, width, height]: a mask has no size of its own, so the SVG's size is given here
  const ICONS = {
    'caret-down': [caretDown, 12, 6],
    'caret-left': [caretLeft, 6, 11],
    'caret-right': [caretRight, 6, 11],
    'close-modal': [closeModal, 26, 26],
    ellipsis: [ellipsis, 14, 4],
    'filter-mobile': [filterMobile, 18, 16],
    'minimize-menu': [minimizeMenu, 20, 20],
    'nav-budgets': [navBudgets, 20, 20],
    'nav-overview': [navOverview, 18, 19],
    'nav-pots': [navPots, 18, 22],
    'nav-recurring-bills': [navRecurringBills, 20, 17],
    'nav-transactions': [navTransactions, 18, 18],
    search: [search, 14, 14],
    'sort-mobile': [sortMobile, 16, 15],
  } as const;

  export type IconName = keyof typeof ICONS;
</script>

<script lang="ts">
  import type { ClassValue } from 'svelte/elements';

  // The starter's icons have fixed fills. As a mask over currentColor they follow the text color.
  let { name, class: className = '' }: { name: IconName; class?: ClassValue } = $props();

  const [src, width, height] = $derived(ICONS[name]);
</script>

<span
  aria-hidden="true"
  class={['inline-block shrink-0 bg-current mask-center mask-no-repeat forced-colors:bg-[CanvasText]', className]}
  style:mask-image={`url("${src}")`}
  style:width={`${width}px`}
  style:height={`${height}px`}
></span>
