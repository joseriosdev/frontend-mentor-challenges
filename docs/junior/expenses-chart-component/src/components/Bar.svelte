<script>
  /** @type {{ bar: import('../lib/expenses.js').BarData }} */
  let { bar } = $props();
</script>

<li>
  <!-- A button, so the keyboard can reach the bar -->
  <button
    type="button"
    class={['bar', { today: bar.isToday }]}
    style:--bar-height="{bar.height}%"
    aria-label="{bar.dayName}, {bar.amount}"
    aria-current={bar.isToday ? 'date' : undefined}
  >
    <!-- Always in the DOM; CSS shows it on hover and keyboard focus -->
    <span class="tooltip" aria-hidden="true">{bar.amount}</span>
  </button>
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
    --color-hover: var(--red-500-hover);

    position: relative;
    align-self: end;
    width: 100%;
    height: var(--bar-height);
    min-height: 0.25rem; /* a $0 day still needs something to hover */
    padding: 0;
    border: 0;
    border-radius: 0.25rem;
    background-color: var(--color);
    cursor: pointer;
    transition: background-color 0.15s;
  }

  .bar.today {
    --color: var(--blue-300);
    --color-hover: var(--blue-300-hover);
  }

  /* No @media (hover: hover) here: on touch screens a tap triggers :hover, which shows the amount */
  .bar:hover,
  .bar:focus-visible {
    background-color: var(--color-hover);
  }

  .tooltip {
    position: absolute;
    bottom: calc(100% + 0.5rem);
    left: 50%;
    z-index: 1;
    padding: 0.5rem;
    border-radius: 0.3125rem;
    background-color: var(--brown-950);
    color: var(--white);
    font-size: 0.75rem;
    font-weight: 700;
    white-space: nowrap;
    opacity: 0;
    visibility: hidden;
    transform: translateX(-50%);
    transition:
      opacity 0.15s,
      visibility 0.15s;
  }

  .bar:hover .tooltip,
  .bar:focus-visible .tooltip {
    opacity: 1;
    visibility: visible;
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

    .tooltip {
      font-size: 1.125rem;
    }
  }

  /* High-contrast mode replaces background colors, and here the background is the data.
     System colors keep the bars visible on whatever theme the user picked. */
  @media (forced-colors: active) {
    .bar {
      --color: CanvasText;
      --color-hover: CanvasText;

      outline-color: CanvasText;
      forced-color-adjust: none;
    }

    .bar.today {
      --color: Highlight;
      --color-hover: Highlight;
    }

    .tooltip {
      border: 1px solid;
      forced-color-adjust: auto;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .bar,
    .tooltip {
      transition: none;
    }
  }
</style>
