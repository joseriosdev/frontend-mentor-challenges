<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import type { Snippet } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { slide } from 'svelte/transition';
  import { debtSources, type Debt } from '../../lib/domain/balances';
  import { formatDay } from '../../lib/domain/dates';
  import type { Group, Ledger } from '../../lib/domain/types';
  import { memberOf } from '../../lib/members';
  import Avatar from '../ui/Avatar.svelte';
  import Money from '../ui/Money.svelte';

  interface Props {
    debt: Debt;
    group: Group;
    ledger: Ledger;
    /** Direct debts can list the expenses behind them; simplified payments can't */
    showSources: boolean;
    /** Record and Other amount */
    actions?: Snippet<[Debt]>;
  }
  let { debt, group, ledger, showSources, actions }: Props = $props();

  const from = $derived(memberOf(group, debt.from));
  const to = $derived(memberOf(group, debt.to));
  const sources = $derived(showSources ? debtSources(debt.from, debt.to, ledger) : []);
</script>

<!--
  A recorded payment slides away; while it leaves it is inert, so a second click can't
  record it twice. JS transitions ignore the CSS reduced-motion rule, so it is checked here.
-->
<li
  class="px-4 py-3"
  out:slide={{ duration: prefersReducedMotion.current ? 0 : 200 }}
  onoutrostart={(event) => (event.currentTarget.inert = true)}
>
  <div class="flex items-center gap-2">
    {#if to.isSelf}
      <Avatar member={from} />
      <p><span class="font-medium">{from.name}</span> owes you</p>
    {:else if from.isSelf}
      <Avatar member={to} />
      <p>You owe <span class="font-medium">{to.name}</span></p>
    {:else}
      <p class="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span class="inline-flex items-center gap-1.5"><Avatar member={from} size="sm" />{from.name}</span>
        <ArrowRight size={14} strokeWidth={1.75} class="text-text-tertiary" aria-hidden="true" />
        <span class="sr-only">owes</span>
        <span class="inline-flex items-center gap-1.5"><Avatar member={to} size="sm" />{to.name}</span>
      </p>
    {/if}
  </div>

  <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
    <Money
      amount={debt.amount}
      currency={group.currency}
      class={['font-semibold', to.isSelf ? 'text-owed' : from.isSelf ? 'text-owe' : ''].join(' ')}
    />
    {@render actions?.(debt)}
  </div>

  {#if showSources}
    <details class="mt-2 text-sm">
      <summary class="cursor-pointer text-accent hover:text-accent-hover">Where does this come from?</summary>
      <ul class="mt-2 space-y-1">
        {#each sources as source (source.id)}
          <li class="flex justify-between gap-3">
            <span class="min-w-0 text-text-secondary">
              {source.description ?? (source.amount < 0 ? `${from.name} paid ${to.name}` : `${to.name} paid ${from.name}`)}
              <span class="font-mono text-xs text-text-tertiary">· {formatDay(source.day)}</span>
            </span>
            <Money amount={source.amount} currency={group.currency} signed class="text-xs" />
          </li>
        {/each}
      </ul>
      <p class="mt-2 text-xs text-text-tertiary">
        Positive lines add to what {from.isSelf ? 'you owe' : `${from.name} owes`}; negative lines take it away.
      </p>
    </details>
  {/if}
</li>
