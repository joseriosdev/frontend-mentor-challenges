<script lang="ts">
  import Card from '../components/Card.svelte';
  import PageHeader from '../components/PageHeader.svelte';
  import Pagination from '../components/Pagination.svelte';
  import TransactionTable from '../components/TransactionTable.svelte';
  import { PAGE_SIZE } from '../lib/constants';
  import { toHash } from '../lib/routes';
  import { transactions } from '../lib/seed';
  import { paginate, queryTransactions } from '../lib/transactions';
  import type { ListQuery } from '../lib/types';

  // Everything on this page is derived from the URL: there is no list state to keep in sync
  let { query }: { query: ListQuery } = $props();

  const results = $derived(queryTransactions(transactions, query));
  const current = $derived(paginate(results, query.page, PAGE_SIZE));

  function hrefFor(page: number): string {
    return toHash({ page: 'transactions', query: { ...query, page } });
  }
</script>

<PageHeader title="Transactions" />

<Card class="flex flex-col gap-6">
  <p role="status" class="sr-only">
    {results.length} {results.length === 1 ? 'transaction' : 'transactions'}, page {current.page} of {current.pageCount}
  </p>

  <TransactionTable transactions={current.items} />

  <div class="pt-6">
    <Pagination page={current.page} pageCount={current.pageCount} {hrefFor} />
  </div>
</Card>
