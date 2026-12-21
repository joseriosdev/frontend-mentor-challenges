<script lang="ts">
  import { tick } from 'svelte';
  import type { TimelineEntry } from '../../lib/domain/timeline';
  import type { Day, Expense, Group, Settlement } from '../../lib/domain/types';
  import ExpenseRow from './ExpenseRow.svelte';
  import SettlementRow from './SettlementRow.svelte';

  interface Props {
    group: Group;
    entries: TimelineEntry[];
    today: Day;
    ondeletepayment?: (settlement: Settlement) => void;
    oneditexpense?: (expense: Expense) => void;
    ondeleteexpense?: (expense: Expense) => void;
    /** Set when filters are active: an empty list then means "no match", not "no expenses" */
    onclearfilters?: () => void;
  }
  let { group, entries, today, ondeletepayment, oneditexpense, ondeleteexpense, onclearfilters }: Props = $props();

  const PAGE = 30;
  let shown = $state(PAGE);

  const visible = $derived(entries.slice(0, shown));
  const expenses = $derived(entries.filter(({ kind }) => kind === 'expense').length);
  const payments = $derived(entries.length - expenses);
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

  let list = $state<HTMLUListElement>();

  /** The first new row gets focus, so keyboard users continue where the list grew */
  async function showMore() {
    const first = shown;
    shown += PAGE;
    await tick();
    list?.children[first]?.querySelector<HTMLElement>('button')?.focus();
  }
</script>

<section aria-labelledby="timeline-heading">
  <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
    <h2 id="timeline-heading" tabindex="-1" class="text-lg font-semibold">Expenses and payments</h2>
    <p class="font-mono text-xs text-text-tertiary">
      {plural(expenses, 'expense', 'expenses')} · {plural(payments, 'payment', 'payments')}
    </p>
  </div>

  {#if entries.length === 0 && onclearfilters}
    <div class="mt-3 rounded-lg border border-dashed border-border px-4 py-10 text-center">
      <p class="text-text-secondary">No expenses or payments match these filters.</p>
      <button type="button" onclick={onclearfilters} class="mt-3 min-h-11 rounded-md px-3 font-semibold text-accent hover:bg-bg-tertiary">
        Clear filters
      </button>
    </div>
  {:else if entries.length === 0}
    <p class="mt-3 rounded-lg border border-dashed border-border px-4 py-10 text-center text-text-secondary">
      No expenses yet. Add your first one.
    </p>
  {:else}
    <ul
      bind:this={list}
      class="mt-3 divide-y divide-border-subtle overflow-hidden rounded-lg border border-border bg-surface"
    >
      {#each visible as entry (entry.id)}
        {#if entry.kind === 'expense'}
          <ExpenseRow expense={entry.expense} {group} {today} onedit={oneditexpense} ondelete={ondeleteexpense} />
        {:else}
          <SettlementRow settlement={entry.settlement} {group} {today} ondelete={ondeletepayment} />
        {/if}
      {/each}
    </ul>
    {#if entries.length > shown}
      <button
        type="button"
        onclick={showMore}
        class="mt-3 min-h-11 w-full rounded-md border border-border bg-surface text-sm font-semibold hover:bg-bg-tertiary"
      >
        Show more <span class="font-normal text-text-tertiary">({entries.length - shown} left)</span>
      </button>
    {/if}
  {/if}
</section>
