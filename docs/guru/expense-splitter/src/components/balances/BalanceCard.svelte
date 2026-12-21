<script lang="ts">
  import ArrowDownLeft from '@lucide/svelte/icons/arrow-down-left';
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
  import Check from '@lucide/svelte/icons/check';
  import type { Currency, Minor } from '../../lib/domain/types';
  import Money from '../ui/Money.svelte';

  interface Props {
    net: Minor;
    paid: Minor;
    share: Minor;
    currency: Currency;
  }
  let { net, paid, share, currency }: Props = $props();

  const look = $derived(
    net > 0
      ? { label: 'You are owed', Icon: ArrowDownLeft, card: 'border-owed/40 bg-owed-subtle', color: 'text-owed' }
      : net < 0
        ? { label: 'You owe', Icon: ArrowUpRight, card: 'border-owe/40 bg-owe-subtle', color: 'text-owe' }
        : { label: 'All settled up!', Icon: Check, card: 'border-accent/40 bg-accent-subtle', color: 'text-accent' },
  );
</script>

<div class={['rounded-lg border p-4 md:p-6', look.card]}>
  <div class="flex items-start gap-4">
    <span class={['grid size-10 shrink-0 place-items-center rounded-md bg-surface', look.color]}>
      <look.Icon size={20} strokeWidth={1.75} aria-hidden="true" />
    </span>
    <div>
      <p class="text-sm font-medium text-text-secondary">{look.label}</p>
      <p class={look.color}><Money amount={Math.abs(net)} {currency} class="text-2xl font-semibold" /></p>
    </div>
  </div>
  <dl class="mt-4 grid grid-cols-2 gap-4 border-t border-border pt-4 text-sm">
    <div>
      <dt class="text-text-secondary">You paid</dt>
      <dd><Money amount={paid} {currency} class="font-medium" /></dd>
    </div>
    <div>
      <dt class="text-text-secondary">Your share</dt>
      <dd><Money amount={share} {currency} class="font-medium" /></dd>
    </div>
  </dl>
</div>
