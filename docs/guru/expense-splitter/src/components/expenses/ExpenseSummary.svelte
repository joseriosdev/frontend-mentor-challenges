<script lang="ts">
  import { CATEGORY_LOOK } from '../../lib/categories';
  import { formatDay } from '../../lib/domain/dates';
  import type { Currency, Day, Member, Minor, PresetCategory } from '../../lib/domain/types';
  import Avatar from '../ui/Avatar.svelte';
  import Money from '../ui/Money.svelte';

  interface Props {
    description: string;
    amount: Minor;
    currency: Currency;
    payer: Pick<Member, 'name' | 'color'>;
    day: Day;
    category: PresetCategory;
  }
  let { description, amount, currency, payer, day, category }: Props = $props();

  const look = $derived(CATEGORY_LOOK[category]);
</script>

<!-- The description wraps and the amount never does: amounts are never cut -->
<div class="flex items-center gap-3 px-4 py-3">
  <span class="grid size-8 shrink-0 place-items-center rounded-md bg-bg-tertiary" style:color={look.color}>
    <look.Icon size={16} strokeWidth={1.75} aria-hidden="true" />
  </span>
  <div class="min-w-0 flex-1">
    <p>{description}</p>
    <p class="flex flex-wrap items-center gap-x-1.5 text-sm text-text-tertiary">
      <Avatar member={payer} size="sm" />
      {payer.name}
      <span aria-hidden="true">·</span>
      <span class="font-mono text-xs">{formatDay(day)}</span>
    </p>
  </div>
  <Money {amount} {currency} class="font-medium" />
</div>
