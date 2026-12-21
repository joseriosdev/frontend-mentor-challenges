<script>
  import Bar from './Bar.svelte';

  /** @type {{ bars: import('../lib/expenses.js').BarData[] }} */
  let { bars } = $props();
</script>

<ol aria-label="Spending per day">
  {#each bars as bar (bar.day)}
    <Bar {bar} />
  {/each}
</ol>

<style>
  ol {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 0.5rem;
    padding: 0;
    list-style: none;
  }

  @media (min-width: 22.5rem) {
    ol {
      gap: 0.75rem;
    }
  }

  @media (min-width: 40rem) {
    ol {
      gap: 1.125rem;
    }
  }
</style>
