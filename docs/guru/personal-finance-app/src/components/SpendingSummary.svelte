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
      <div class="flex items-center gap-4 border-grey-100 py-4 not-last:border-b last:pb-0">
        <span class="h-5.5 w-1 shrink-0 rounded-sm" style:background-color={themeColor(theme)}></span>
        <dt class="text-grey-500">{category}</dt>
        <dd class="type-5 ml-auto flex flex-wrap items-center justify-end gap-x-2 text-grey-500">
          <span class="type-3 -my-0.5 text-grey-900">{formatMoney(spent)}</span>
          of {formatMoney(maximum)}
        </dd>
      </div>
    {/each}
  </dl>
</div>
