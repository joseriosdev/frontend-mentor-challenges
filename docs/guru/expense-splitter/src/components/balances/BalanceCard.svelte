<script lang="ts">
  import ArrowDownLeft from '@lucide/svelte/icons/arrow-down-left';
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
  import Check from '@lucide/svelte/icons/check';
  import { spokenMoney } from '../../lib/domain/money';
  import type { Currency, Minor } from '../../lib/domain/types';
  import Money from '../ui/Money.svelte';

  interface Props {
    net: Minor;
    paid: Minor;
    share: Minor;
    currency: Currency;
    /** "All settled up!" is about the whole group: true when nobody owes anything */
    settled?: boolean;
    /** Names the group in the sentence screen readers hear */
    groupName?: string;
  }
  let { net, paid, share, currency, settled = net === 0, groupName }: Props = $props();

  // Never color alone: an arrow, a word and a tint all say the same thing
  const look = $derived(
    net > 0
      ? { label: 'You are owed', note: 'others owe you across this group', Icon: ArrowDownLeft, card: 'border-owed/40 bg-owed-subtle', color: 'text-owed' }
      : net < 0
        ? { label: 'You owe', note: 'you owe others across this group', Icon: ArrowUpRight, card: 'border-owe/40 bg-owe-subtle', color: 'text-owe' }
        : settled
          ? { label: 'All settled up!', note: 'nobody in this group owes anything', Icon: Check, card: 'border-accent/40 bg-accent-subtle', color: 'text-accent' }
          : { label: "You're settled up", note: 'others in this group still have payments to make', Icon: Check, card: 'border-accent/40 bg-accent-subtle', color: 'text-accent' },
  );

  const sentence = $derived(
    (net === 0 ? look.label : `${look.label} ${spokenMoney(net, currency)}`) + (groupName ? ` in ${groupName}` : ''),
  );
</script>

<div class={['rounded-lg border p-4 md:p-6', look.card]}>
  <p class="sr-only">{sentence}</p>
  <div class="flex items-start gap-4" aria-hidden="true">
    <!-- The key replays the short animation each time the group becomes settled -->
    {#key look.label}
      <span class={['grid size-10 shrink-0 place-items-center rounded-md bg-surface', look.color, net === 0 && 'animate-settle']}>
        <look.Icon size={20} strokeWidth={1.75} />
      </span>
    {/key}
    <div>
      <p class="text-sm font-medium text-text-secondary">{look.label}</p>
      {#if net !== 0}
        <p class={look.color}><Money amount={Math.abs(net)} {currency} class="text-xl font-semibold md:text-2xl" /></p>
      {/if}
      <p class="text-xs text-text-tertiary">{look.note}</p>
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
