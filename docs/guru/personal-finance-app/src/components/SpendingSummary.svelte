<script lang="ts">
  import { themeColor } from '../lib/constants';
  import { formatMoney } from '../lib/money';
  import type { Budget, Cents } from '../lib/types';

  let { budgets }: { budgets: readonly (Budget & { spent: Cents })[] } = $props();
</script>

<div>
  <h2 class="type-2 mb-2">Spending Summary</h2>
  <dl>
    {#each budgets as { category, theme, maximum, spent } (category)}
      <!-- The color bar is a pseudo-element: a div in a dl may only hold dt and dd -->
      <div
        class="flex items-center gap-4 border-grey-100 py-4 not-last:border-b before:h-5.5 before:w-1 before:shrink-0 before:rounded-sm before:bg-(--bar) before:forced-color-adjust-none last:pb-0"
        style:--bar={themeColor(theme)}
      >
        <dt class="text-grey-500">{category}</dt>
        <dd class="type-5 ml-auto flex flex-wrap items-center justify-end gap-x-2 text-grey-500">
          <span class="type-3 -my-0.5 text-grey-900">{formatMoney(spent)}</span>
          of {formatMoney(maximum)}
        </dd>
      </div>
    {/each}
  </dl>
</div>
