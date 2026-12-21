<script lang="ts">
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Trash from '@lucide/svelte/icons/trash-2';
  import { categoryLook } from '../../lib/categories';
  import { formatFullDay, relativeDay } from '../../lib/domain/dates';
  import { formatRate, hasConversion } from '../../lib/domain/rates';
  import type { Day, Expense, Group, SplitType } from '../../lib/domain/types';
  import { memberOf } from '../../lib/members';
  import Money from '../ui/Money.svelte';
  import ExpenseSummary from './ExpenseSummary.svelte';

  interface Props {
    expense: Expense;
    group: Group;
    today: Day;
    onedit?: (expense: Expense) => void;
    /** Asks first: the page shows the confirmation */
    ondelete?: (expense: Expense) => void;
  }
  let { expense, group, today, onedit, ondelete }: Props = $props();

  let expanded = $state(false);
  const panelId = $props.id();

  const SPLIT_TAGS: Record<SplitType, string | undefined> = {
    equal: undefined,
    exact: 'Exact',
    percent: 'Percent',
    shares: 'Shares',
  };
  const SPLIT_NAMES: Record<SplitType, string> = {
    equal: 'Equally',
    exact: 'By exact amounts',
    percent: 'By percentage',
    shares: 'By shares',
  };

  const look = $derived(categoryLook(expense.category, group.categories));
  const foreign = $derived(hasConversion(expense, group.currency));
  const typed = (input: number | undefined) =>
    input === undefined
      ? ''
      : expense.splitType === 'percent'
        ? `${(input / 100).toLocaleString('en-US', { maximumFractionDigits: 2 })}%`
        : `${input} ${input === 1 ? 'share' : 'shares'}`;
</script>

<li>
  <button
    type="button"
    aria-expanded={expanded}
    aria-controls={panelId}
    onclick={() => (expanded = !expanded)}
    class="group flex w-full items-center gap-2 px-4 py-3 text-left transition-colors hover:bg-bg-tertiary"
  >
    <span class="min-w-0 flex-1">
      <ExpenseSummary
        description={expense.description}
        amount={expense.amount}
        currency={expense.currency}
        payer={memberOf(group, expense.paidBy)}
        date={relativeDay(expense.spentOn, today)}
        category={look}
        converted={foreign ? { amount: expense.baseAmount, currency: group.currency } : undefined}
        tag={SPLIT_TAGS[expense.splitType]}
      />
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
        <dd>{formatFullDay(expense.spentOn)}</dd>
      </div>
      <div>
        <dt class="text-text-tertiary">Category</dt>
        <dd>{look.name}</dd>
      </div>
      <div>
        <dt class="text-text-tertiary">Paid by</dt>
        <dd>{memberOf(group, expense.paidBy).name}</dd>
      </div>
      <div>
        <dt class="text-text-tertiary">Split</dt>
        <dd>{SPLIT_NAMES[expense.splitType]}</dd>
      </div>
      {#if foreign}
        <div>
          <dt class="text-text-tertiary">Rate used</dt>
          <dd class="font-mono text-xs leading-6">
            {formatRate(expense.rate, expense.currency, group.currency)}{expense.rateIsCustom ? ', set by you' : ''}
          </dd>
        </div>
      {/if}
      {#if expense.recurring}
        <div>
          <dt class="text-text-tertiary">Repeats</dt>
          <dd class="capitalize">{expense.recurring}</dd>
        </div>
      {/if}
    </dl>

    <!-- A table, so each share is read with its member and its currency -->
    <table class="mt-4 w-full">
      <caption class="sr-only">Each person's share of {expense.description}</caption>
      <thead class="text-left text-xs text-text-tertiary">
        <tr class="border-b border-border-subtle">
          <th scope="col" class="py-1.5 font-medium">Member</th>
          {#if expense.splitType === 'percent' || expense.splitType === 'shares'}
            <th scope="col" class="py-1.5 text-right font-medium">{expense.splitType === 'percent' ? 'Percent' : 'Shares'}</th>
          {/if}
          <th scope="col" class="py-1.5 text-right font-medium">{expense.currency}</th>
          {#if foreign}<th scope="col" class="py-1.5 text-right font-medium">{group.currency}</th>{/if}
        </tr>
      </thead>
      <tbody>
        {#each expense.splits as split (split.memberId)}
          <tr class="border-b border-border-subtle last:border-0">
            <th scope="row" class="py-1.5 text-left font-normal">{memberOf(group, split.memberId).name}</th>
            {#if expense.splitType === 'percent' || expense.splitType === 'shares'}
              <td class="py-1.5 text-right font-mono text-xs">{typed(split.input)}</td>
            {/if}
            <td class="py-1.5 text-right"><Money amount={split.amount} currency={expense.currency} /></td>
            {#if foreign}
              <td class="py-1.5 text-right"><Money amount={split.baseAmount} currency={group.currency} /></td>
            {/if}
          </tr>
        {/each}
      </tbody>
    </table>

    {#if expense.notes}
      <p class="mt-4 text-text-secondary"><span class="text-text-tertiary">Notes:</span> {expense.notes}</p>
    {/if}

    {#if onedit || ondelete}
      <!-- The name says which expense: "Edit" alone is one of many in a screen reader's list of buttons -->
      <div class="mt-4 flex flex-wrap gap-2">
        {#if onedit}
          <button
            type="button"
            aria-haspopup="dialog"
            class="inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-surface px-3 font-semibold hover:bg-bg-tertiary"
            onclick={() => onedit(expense)}
          >
            <Pencil size={16} strokeWidth={1.75} aria-hidden="true" />
            Edit<span class="sr-only"> {expense.description}</span>
          </button>
        {/if}
        {#if ondelete}
          <button
            type="button"
            aria-haspopup="dialog"
            class="inline-flex min-h-11 items-center gap-2 rounded-md border border-error/60 px-3 font-semibold text-error hover:bg-owe-subtle"
            onclick={() => ondelete(expense)}
          >
            <Trash size={16} strokeWidth={1.75} aria-hidden="true" />
            Delete<span class="sr-only"> {expense.description}</span>
          </button>
        {/if}
      </div>
    {/if}
  </div>
</li>
