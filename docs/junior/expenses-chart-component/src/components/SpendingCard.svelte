<script>
  import { formatMoney, toBars } from '../lib/expenses.js';
  import { loadExpenses } from '../lib/load-expenses.js';
  import Chart from './Chart.svelte';

  /** @type {{ total: number, change: string }} */
  let { total, change } = $props();

  // BASE_URL is '/' in dev and './' in the build. A hard-coded '/data.json' would be a 404
  // on the live site, where the page lives in a sub-folder.
  const DATA_URL = `${import.meta.env.BASE_URL}data.json`;

  let request = $state(loadExpenses(DATA_URL));
</script>

<section class="card" aria-labelledby="spending-title">
  <h1 id="spending-title">Spending - Last 7 days</h1>

  <div class="chart-area">
    {#await request then expenses}
      <Chart bars={toBars(expenses, new Date())} />
    {/await}
  </div>

  <div class="summary">
    <div>
      <p class="muted">Total this month</p>
      <p class="total">{formatMoney(total)}</p>
    </div>
    <div class="change">
      <p><strong>{change}</strong></p>
      <p class="muted">from last month</p>
    </div>
  </div>
</section>

<style>
  .card {
    padding: 1.5rem 1.25rem;
    border-radius: 0.625rem;
    background-color: var(--card);
  }

  h1 {
    font-size: 1.5rem;
    font-weight: 700;
  }

  /* The top margin is where the tallest bar's tooltip goes. The min-height is the chart's own
     (plot + gap + labels), so the card doesn't jump when the data arrives. */
  .chart-area {
    display: grid;
    min-height: 11.0625rem;
    margin-top: 3.25rem;
  }

  .summary {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-end;
    gap: 0.5rem 1rem;
    margin-top: 1.5rem;
    padding-top: 1.5rem;
    border-top: 2px solid var(--red-100);
  }

  .muted {
    color: var(--text-muted);
  }

  .total {
    margin-top: 0.25rem;
    font-size: 1.875rem;
    font-weight: 700;
  }

  .change {
    text-align: right;
  }

  @media (min-width: 40rem) {
    .card {
      padding: 2rem 2.5rem 2.5rem;
      border-radius: 1.25rem;
    }

    h1 {
      font-size: 2rem;
    }

    .chart-area {
      min-height: 11.125rem;
      margin-top: 4.125rem;
    }

    .summary {
      margin-top: 2rem;
      padding-top: 2rem;
    }

    .total {
      margin-top: 0;
      font-size: 3rem;
    }

    .change {
      padding-bottom: 0.5rem;
    }
  }
</style>
