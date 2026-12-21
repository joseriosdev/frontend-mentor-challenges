<script lang="ts">
  import BudgetCard from '../components/BudgetCard.svelte';
  import Card from '../components/Card.svelte';
  import Donut from '../components/Donut.svelte';
  import PageHeader from '../components/PageHeader.svelte';
  import SpendingSummary from '../components/SpendingSummary.svelte';
  import { latestFor, spentByCategory } from '../lib/budgets';
  import { finance } from '../lib/finance.svelte';
  import { TODAY, transactions } from '../lib/seed';

  const month = TODAY.slice(0, 7);

  // Spending is never stored: it follows from the transactions and the list of budgets
  const budgets = $derived(
    finance.state.budgets.map((budget) => ({
      ...budget,
      spent: spentByCategory(transactions, budget.category, month),
    })),
  );
  const totalSpent = $derived(budgets.reduce((sum, { spent }) => sum + spent, 0));
</script>

<PageHeader title="Budgets" />

{#if budgets.length > 0}
  <div class="grid gap-6 xl:grid-cols-[26.75rem_minmax(0,1fr)] xl:items-start">
    <Card class="grid items-center gap-8 md:grid-cols-2 xl:grid-cols-1">
      <Donut {budgets} spent={totalSpent} />
      <SpendingSummary {budgets} />
    </Card>

    <div class="grid gap-6">
      {#each budgets as budget (budget.category)}
        <BudgetCard {budget} spent={budget.spent} latest={latestFor(transactions, budget.category)} />
      {/each}
    </div>
  </div>
{:else}
  <Card>
    <p class="py-10 text-center text-grey-500">No budgets yet. Add one to start tracking your spending.</p>
  </Card>
{/if}
