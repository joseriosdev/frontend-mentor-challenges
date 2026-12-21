<script lang="ts">
  import type { CategoryLook } from '../../lib/categories';
  import type { Currency, Member, Minor } from '../../lib/domain/types';
  import Avatar from '../ui/Avatar.svelte';
  import Money from '../ui/Money.svelte';

  interface Props {
    description: string;
    amount: Minor;
    currency: Currency;
    payer: Pick<Member, 'name' | 'color'>;
    /** Already formatted: "yesterday", "Mar 27, 2024" */
    date: string;
    category: CategoryLook;
    /** The amount in the group's currency, when the expense used another one */
    converted?: { amount: Minor; currency: Currency };
    /** The split type, shown only when it isn't equal */
    tag?: string;
  }
  let { description, amount, currency, payer, date, category, converted, tag }: Props = $props();
</script>

<!--
  Only spans: this sits inside the row's disclosure button, which may hold phrasing content only.
  The description wraps and the amount never does: amounts are never cut.
-->
<span class="flex items-center gap-3">
  <span class="grid size-9 shrink-0 place-items-center rounded-md bg-bg-tertiary" style:color={category.color}>
    <category.Icon size={16} strokeWidth={1.75} aria-hidden="true" />
    <span class="sr-only">{category.name}:</span>
  </span>
  <span class="block min-w-0 flex-1">
    <span class="block">{description}</span>
    <span class="flex flex-wrap items-center gap-x-1.5 text-sm text-text-tertiary">
      <Avatar member={payer} size="sm" />
      {payer.name}
      <span aria-hidden="true">·</span>
      <span class="font-mono text-xs">{date}</span>
      {#if tag}
        <span class="hidden rounded-sm bg-bg-tertiary px-1.5 font-mono text-xs text-text-secondary md:inline">{tag}</span>
      {/if}
    </span>
  </span>
  <span class="flex flex-col items-end">
    <Money {amount} {currency} class="font-semibold" />
    {#if converted}
      <Money amount={converted.amount} currency={converted.currency} class="text-xs text-text-tertiary" />
    {/if}
  </span>
</span>
