<script lang="ts">
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import Handshake from '@lucide/svelte/icons/handshake';
  import Trash from '@lucide/svelte/icons/trash-2';
  import { formatFullDay, relativeDay } from '../../lib/domain/dates';
  import { formatRate, hasConversion } from '../../lib/domain/rates';
  import type { Day, Group, Settlement } from '../../lib/domain/types';
  import { memberOf } from '../../lib/members';
  import Money from '../ui/Money.svelte';

  interface Props {
    settlement: Settlement;
    group: Group;
    today: Day;
    /** Payments can be deleted at any time, after their Undo has gone */
    ondelete?: (settlement: Settlement) => void;
  }
  let { settlement, group, today, ondelete }: Props = $props();

  let expanded = $state(false);
  const panelId = $props.id();

  const from = $derived(memberOf(group, settlement.from));
  const to = $derived(memberOf(group, settlement.to));
  const foreign = $derived(hasConversion(settlement, group.currency));
</script>

<!-- A payment, not an expense: green tint and a handshake, plus the word "Settlement" -->
<li class="bg-owed-subtle/60">
  <button
    type="button"
    aria-expanded={expanded}
    aria-controls={panelId}
    onclick={() => (expanded = !expanded)}
    class="group flex w-full items-center gap-2 px-4 py-3 text-left transition-colors hover:bg-owed-subtle"
  >
    <span class="flex min-w-0 flex-1 items-center gap-3">
      <span class="grid size-9 shrink-0 place-items-center rounded-md bg-owed-subtle text-owed">
        <Handshake size={16} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <span class="block min-w-0 flex-1">
        <span class="block">
          <span class="font-medium">{from.name}</span>
          <span class="text-text-tertiary">paid</span>
          <span class="font-medium">{to.name}</span>
        </span>
        <span class="flex flex-wrap items-center gap-x-1.5 text-sm text-text-tertiary">
          <span class="rounded-sm bg-owed-subtle px-1.5 font-mono text-xs text-owed">Settlement</span>
          <span aria-hidden="true">·</span>
          <span class="font-mono text-xs">{relativeDay(settlement.paidOn, today)}</span>
        </span>
      </span>
      <span class="flex flex-col items-end">
        <Money amount={settlement.amount} currency={settlement.currency} class="font-semibold text-owed" />
        {#if foreign}
          <Money amount={settlement.baseAmount} currency={group.currency} class="text-xs text-text-tertiary" />
        {/if}
      </span>
    </span>
    <ChevronDown
      size={16}
      strokeWidth={1.75}
      aria-hidden="true"
      class="shrink-0 text-text-tertiary transition-transform group-aria-expanded:rotate-180"
    />
  </button>

  <div id={panelId} hidden={!expanded} class="border-t border-border-subtle bg-bg-primary px-4 py-4 text-sm">
    <dl class="grid gap-x-6 gap-y-3 md:grid-cols-2">
      <div>
        <dt class="text-text-tertiary">Date</dt>
        <dd>{formatFullDay(settlement.paidOn)}</dd>
      </div>
      <div>
        <dt class="text-text-tertiary">Amount</dt>
        <dd>
          <Money amount={settlement.amount} currency={settlement.currency} />
          {#if foreign}
            <span class="text-text-tertiary">
              (<Money amount={settlement.baseAmount} currency={group.currency} />)
            </span>
          {/if}
        </dd>
      </div>
      {#if foreign}
        <div>
          <dt class="text-text-tertiary">Rate used</dt>
          <dd class="font-mono text-xs leading-6">{formatRate(settlement.rate, settlement.currency, group.currency)}</dd>
        </div>
      {/if}
    </dl>
    {#if ondelete}
      <button
        type="button"
        class="mt-4 inline-flex min-h-11 items-center gap-2 rounded-md border border-error/60 px-3 font-semibold text-error hover:bg-owe-subtle"
        onclick={() => ondelete(settlement)}
      >
        <Trash size={16} strokeWidth={1.75} aria-hidden="true" />
        Delete payment
      </button>
    {/if}
  </div>
</li>
