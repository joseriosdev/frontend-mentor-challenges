<script lang="ts">
  import BudgetCard from '../components/BudgetCard.svelte';
  import BudgetForm from '../components/BudgetForm.svelte';
  import Button from '../components/Button.svelte';
  import Card from '../components/Card.svelte';
  import ConfirmModal from '../components/ConfirmModal.svelte';
  import Donut from '../components/Donut.svelte';
  import PageHeader from '../components/PageHeader.svelte';
  import SpendingSummary from '../components/SpendingSummary.svelte';
  import { latestFor, spentByCategory } from '../lib/budgets';
  import { CATEGORIES } from '../lib/constants';
  import { finance } from '../lib/finance.svelte';
  import { ModalState } from '../lib/modal.svelte';
  import { TODAY, transactions } from '../lib/seed';
  import type { Budget } from '../lib/types';

  const month = TODAY.slice(0, 7);

  // Spending is never stored: it follows from the transactions and the list of budgets
  const budgets = $derived(
    finance.state.budgets.map((budget) => ({
      ...budget,
      spent: spentByCategory(transactions, budget.category, month),
    })),
  );
  const totalSpent = $derived(budgets.reduce((sum, { spent }) => sum + spent, 0));

  type OpenModal = { kind: 'add' } | { kind: 'edit' | 'delete'; budget: Budget };
  const modal = new ModalState<OpenModal>();
  /** The budget being edited or deleted. */
  const target = $derived(modal.current && modal.current.kind !== 'add' ? modal.current.budget : undefined);

  function save(budget: Budget) {
    if (target) {
      finance.dispatch({ type: 'budget/edit', category: target.category, budget });
      modal.announceOnClose(`${budget.category} budget saved.`);
    } else {
      finance.dispatch({ type: 'budget/add', budget });
      modal.announceOnClose(`${budget.category} budget added.`);
    }
  }

  function remove() {
    if (!target) return;
    finance.dispatch({ type: 'budget/delete', category: target.category });
    modal.announceOnClose(`${target.category} budget deleted.`);
  }
</script>

<PageHeader title="Budgets">
  {#snippet action()}
    <Button disabled={budgets.length === CATEGORIES.length} onclick={() => modal.open({ kind: 'add' })}>
      + Add New Budget
    </Button>
  {/snippet}
</PageHeader>

<p role="status" class="sr-only">{modal.announcement}</p>

{#if budgets.length > 0}
  <div class="grid gap-6 xl:grid-cols-[26.75rem_minmax(0,1fr)] xl:items-start">
    <Card class="grid items-center gap-8 md:grid-cols-2 xl:grid-cols-1">
      <div class="py-5"><Donut {budgets} spent={totalSpent} /></div>
      <SpendingSummary {budgets} />
    </Card>

    <div class="grid gap-6">
      {#each budgets as budget (budget.category)}
        <BudgetCard
          {budget}
          spent={budget.spent}
          latest={latestFor(transactions, budget.category)}
          onedit={() => modal.open({ kind: 'edit', budget })}
          ondelete={() => modal.open({ kind: 'delete', budget })}
        />
      {/each}
    </div>
  </div>
{:else}
  <Card>
    <p class="py-10 text-center text-grey-500">No budgets yet. Add one to start tracking your spending.</p>
  </Card>
{/if}

{#if modal.current?.kind === 'delete'}
  <ConfirmModal
    title={`Delete ‘${modal.current.budget.category}’?`}
    description="Are you sure you want to delete this budget? This action cannot be reversed, and all the data inside it will be removed forever."
    confirmLabel="Yes, Confirm Deletion"
    onconfirm={remove}
    onclose={modal.onclose}
  />
{:else if modal.current}
  <BudgetForm
    budget={target}
    others={finance.state.budgets.filter(({ category }) => category !== target?.category)}
    onsave={save}
    onclose={modal.onclose}
  />
{/if}
