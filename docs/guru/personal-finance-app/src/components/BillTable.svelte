<script lang="ts">
  import billDue from '../assets/icons/icon-bill-due.svg';
  import billPaid from '../assets/icons/icon-bill-paid.svg';
  import { ordinal } from '../lib/dates';
  import { formatMoney } from '../lib/money';
  import type { Bill, BillStatus } from '../lib/types';
  import Avatar from './Avatar.svelte';

  let { bills }: { bills: readonly Bill[] } = $props();

  const STATUS: Record<BillStatus, { label: string; icon?: string }> = {
    paid: { label: 'Paid', icon: billPaid },
    'due-soon': { label: 'Due soon', icon: billDue },
    upcoming: { label: 'Upcoming' },
  };
</script>

<!-- Explicit roles: see TransactionTable -->
<!-- svelte-ignore a11y_no_redundant_roles -->
<table role="table" class="block w-full text-left md:table md:table-fixed">
  <caption class="sr-only">Recurring bills</caption>
  <thead role="rowgroup" class="sr-only md:not-sr-only">
    <tr role="row" class="type-5 text-grey-500 md:border-b md:border-grey-100 [&>th]:py-3 [&>th]:font-normal">
      <th role="columnheader" scope="col">Bill Title</th>
      <th role="columnheader" scope="col" class="md:w-32">Due Date</th>
      <th role="columnheader" scope="col" class="text-right md:w-24">Amount</th>
    </tr>
  </thead>
  <tbody role="rowgroup" class="block md:table-row-group">
    {#each bills as { id, avatar, name, day, amount, status } (id)}
      <tr
        role="row"
        class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-grey-100 py-4 not-last:border-b first:pt-0 last:pb-0 md:table-row md:[&>td]:py-4 md:first:[&>td]:pt-6 md:last:[&>td]:pb-0"
      >
        <td role="cell" class="col-span-2">
          <div class="flex items-center gap-3 md:gap-4">
            <Avatar src={avatar} />
            <span class="truncate font-bold">{name}</span>
          </div>
        </td>
        <td role="cell" class={['type-5 pl-11 md:pl-0', status === 'paid' ? 'text-green' : 'text-grey-500']}>
          <span class="flex items-center gap-2">
            Monthly - {ordinal(day)}
            {#if STATUS[status].icon}<img src={STATUS[status].icon} alt="" width="14" height="14" />{/if}
            <span class="sr-only">{STATUS[status].label}</span>
          </span>
        </td>
        <td role="cell" class={['text-right font-bold', status === 'due-soon' && 'text-red']}>
          {formatMoney(amount)}
        </td>
      </tr>
    {/each}
  </tbody>
</table>
