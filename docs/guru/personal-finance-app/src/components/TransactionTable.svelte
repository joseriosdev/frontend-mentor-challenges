<script lang="ts">
  import { formatDate } from '../lib/dates';
  import { formatSigned } from '../lib/money';
  import type { Transaction } from '../lib/types';
  import Avatar from './Avatar.svelte';

  let { transactions }: { transactions: readonly Transaction[] } = $props();
</script>

<!--
  Below md each row is a two-line grid. In some browsers display: grid or block removes the
  meaning of table elements for screen readers, so the roles are written out.
-->
<!-- svelte-ignore a11y_no_redundant_roles -->
<table role="table" class="block w-full text-left md:table md:table-fixed">
  <caption class="sr-only">Transactions</caption>
  <thead role="rowgroup" class="sr-only md:not-sr-only">
    <tr role="row" class="type-5 text-grey-500 md:border-b md:border-grey-100 [&>th]:py-3 [&>th]:font-normal">
      <th role="columnheader" scope="col" class="xl:pl-4">Recipient / Sender</th>
      <th role="columnheader" scope="col" class="md:w-28 xl:w-38">Category</th>
      <th role="columnheader" scope="col" class="md:w-26 xl:w-38">Transaction Date</th>
      <th role="columnheader" scope="col" class="text-right md:w-26 xl:w-54 xl:pr-4">Amount</th>
    </tr>
  </thead>
  <tbody role="rowgroup" class="block md:table-row-group">
    {#each transactions as { id, avatar, name, category, date, amount } (id)}
      <tr
        role="row"
        class="relative grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-grey-100 py-4 not-last:border-b first:pt-0 last:pb-0 md:table-row md:[&>td]:py-4 md:first:[&>td]:pt-6 md:last:[&>td]:pb-0"
      >
        <td role="cell" class="pl-11 md:pl-0 xl:pl-4">
          <div class="flex items-center gap-4">
            <Avatar src={avatar} class="absolute left-0 mt-5.5 md:static md:mt-0" />
            <span class="truncate font-bold">{name}</span>
          </div>
        </td>
        <td role="cell" class="type-5 row-start-2 pl-11 text-grey-500 md:pl-0">{category}</td>
        <td role="cell" class="type-5 col-start-2 row-start-2 text-right text-grey-500 md:text-left">
          {formatDate(date)}
        </td>
        <td
          role="cell"
          class={[
            'col-start-2 row-start-1 text-right font-bold xl:pr-4',
            amount > 0 && 'text-green',
          ]}
        >
          {formatSigned(amount)}
        </td>
      </tr>
    {/each}
  </tbody>
</table>
