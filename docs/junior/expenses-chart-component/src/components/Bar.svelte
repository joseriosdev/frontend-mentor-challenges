<script>
  /** @type {{ bar: import('../lib/expenses.js').BarData }} */
  let { bar } = $props();
</script>

<li>
  <!-- A button, so the keyboard can reach the bar -->
  <button
    type="button"
    class="bar"
    class:today={bar.isToday}
    style:--bar-height="{bar.height}%"
    aria-label="{bar.dayName}, {bar.amount}"
    aria-current={bar.isToday ? 'date' : undefined}
  ></button>
  <!-- Hidden from screen readers: the button's name already says the day -->
  <span class="label" aria-hidden="true">{bar.day}</span>
</li>

<style>
  /* The first row is the plot area. Its fixed height is what the bar's percentage refers to. */
  li {
    display: grid;
    grid-template-rows: 9.375rem auto;
    gap: 0.6875rem;
  }

  .bar {
    --color: var(--red-500);

    align-self: end;
    width: 100%;
    height: var(--bar-height);
    padding: 0;
    border: 0;
    border-radius: 0.25rem;
    background-color: var(--color);
  }

  .bar.today {
    --color: var(--blue-300);
  }

  .label {
    color: var(--text-muted);
    font-size: 0.75rem;
    text-align: center;
  }

  @media (min-width: 40rem) {
    li {
      gap: 0.5rem;
    }

    .label {
      font-size: 0.9375rem;
    }
  }
</style>
