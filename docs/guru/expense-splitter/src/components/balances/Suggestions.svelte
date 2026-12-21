<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Debt } from '../../lib/domain/balances';
  import { groupSuggestions, type DebtView } from '../../lib/domain/suggestions';
  import type { Group, Ledger } from '../../lib/domain/types';
  import DebtCompare from './DebtCompare.svelte';
  import SuggestionRow from './SuggestionRow.svelte';

  interface Props {
    group: Group;
    ledger: Ledger;
    simplified: Debt[];
    direct: Debt[];
    settled: boolean;
    /** The buttons of each row, given by the page that knows how to record a payment */
    actions?: Snippet<[Debt]>;
  }
  let { group, ledger, simplified, direct, settled, actions }: Props = $props();

  let view = $state<DebtView>('simplified');

  const self = $derived(group.members.find(({ isSelf }) => isSelf));
  const shown = $derived(groupSuggestions(view === 'simplified' ? simplified : direct, self?.id, group.currency));
  const list = 'divide-y divide-border-subtle';
  const label = 'px-4 pt-3 pb-1 font-mono text-xs font-medium tracking-wider text-text-tertiary uppercase';
</script>

<section aria-labelledby="suggestions-heading" class="rounded-lg border border-border bg-surface">
  <div class="space-y-3 border-b border-border-subtle p-4">
    <div>
      <!-- Focus comes back here when a recorded suggestion has gone and its toast closes -->
      <h2 id="suggestions-heading" tabindex="-1" class="font-semibold">Suggested payments</h2>
      <p class="text-sm text-text-tertiary">
        {view === 'simplified'
          ? 'The fewest payments that square everyone up.'
          : 'What each person owes another, from the expenses themselves.'}
      </p>
    </div>
    <DebtCompare bind:view simplified={simplified.length} direct={direct.length} />
  </div>

  {#if shown.yours.length + shown.others.length + shown.small.length === 0}
    <p class="px-4 py-6 text-center text-sm text-text-secondary">
      {settled && direct.length > 0
        ? 'The direct debts go round in a circle and cancel out, so nobody needs to pay.'
        : 'Nobody owes anything. All settled up!'}
    </p>
  {:else}
    {#if shown.yours.length > 0}
      <ul class={list}>
        {#each shown.yours as debt (`${debt.from}>${debt.to}`)}
          <SuggestionRow {debt} {group} {ledger} showSources={view === 'direct'} {actions} />
        {/each}
      </ul>
    {/if}
    {#if shown.others.length > 0}
      <h3 class={[label, shown.yours.length > 0 && 'border-t border-border-subtle']}>Others in this group</h3>
      <ul class={list}>
        {#each shown.others as debt (`${debt.from}>${debt.to}`)}
          <SuggestionRow {debt} {group} {ledger} showSources={view === 'direct'} {actions} />
        {/each}
      </ul>
    {/if}
    {#if shown.small.length > 0}
      <h3 class={[label, 'border-t border-border-subtle']}>Small amounts</h3>
      <ul class={list}>
        {#each shown.small as debt (`${debt.from}>${debt.to}`)}
          <SuggestionRow {debt} {group} {ledger} showSources={view === 'direct'} {actions} />
        {/each}
      </ul>
    {/if}
    {#if view === 'simplified'}
      <details class="border-t border-border-subtle px-4 py-3 text-sm">
        <summary class="cursor-pointer text-accent hover:text-accent-hover">Where do these come from?</summary>
        <p class="mt-2 text-text-secondary">
          These payments don't follow single expenses. They start from everyone's final balance, and find
          the fewest payments that bring every balance to zero. Switch to Direct to see the debts behind each
          expense.
        </p>
      </details>
    {/if}
  {/if}
</section>
