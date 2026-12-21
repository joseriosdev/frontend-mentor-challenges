<script>
  import { formatMoney, toBars } from '../lib/expenses.js';
  import { loadExpenses } from '../lib/load-expenses.js';
  import Chart from './Chart.svelte';

  /** @type {{ total: number, change: string }} */
  let { total, change } = $props();

  // BASE_URL is '/' in dev and './' in the build. A hard-coded '/data.json' would be a 404
  // on the live site, where the page lives in a sub-folder.
  const DATA_URL = `${import.meta.env.BASE_URL}data.json`;

  // Reassigned by "Try again", so it has to be reactive
  let request = $state(loadExpenses(DATA_URL));

  /** @type {HTMLDivElement} */
  let chartArea;

  function retry() {
    request = loadExpenses(DATA_URL);
    // The clicked button is about to disappear; without this, keyboard focus would be lost
    chartArea.focus();
  }
</script>

<section class="card" aria-labelledby="spending-title">
  <h1 id="spending-title">Spending - Last 7 days</h1>

  <div class="chart-area" tabindex="-1" bind:this={chartArea}>
    {#await request}
      <p class="message muted">Loading chart…</p>
    {:then expenses}
      <Chart bars={toBars(expenses, new Date())} />
    {:catch}
      <div class="message">
        <p role="alert">We couldn't load your spending.</p>
        <button type="button" onclick={retry}>Try again</button>
      </div>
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
    /* 24px at 375px and up; shrinks a little below that so the title stays on one line */
    font-size: clamp(1.25rem, 6.4vw, 1.5rem);
    font-weight: 700;
  }

  /* The top margin is where the tallest bar's tooltip goes. The min-height is the chart's own
     (plot + gap + labels), so the card doesn't jump when the data arrives. */
  .chart-area {
    display: grid;
    min-height: 11.0625rem;
    margin-top: 3.25rem;
  }

  /* Only focused from code, to keep the keyboard position; it isn't a control */
  .chart-area:focus {
    outline: none;
  }

  .message {
    place-self: center;
    text-align: center;
  }

  .message button {
    margin-top: 1rem;
    padding: 0.625rem 1.25rem;
    border: 0;
    border-radius: 0.3125rem;
    background-color: var(--brown-950);
    color: var(--white);
    font-weight: 700;
    cursor: pointer;
  }

  .message button:hover {
    background-color: hsl(from var(--brown-950) h s l / 0.85);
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
