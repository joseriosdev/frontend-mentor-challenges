<script>
  import Attribution from './components/Attribution.svelte';
  import BalanceCard from './components/BalanceCard.svelte';
  import SpendingCard from './components/SpendingCard.svelte';

  // Not in data.json: that file only has the last 7 days
  const BALANCE = 921.48;
  const MONTH_TOTAL = 478.33;
  const MONTH_CHANGE = '+2.4%';
</script>

<main>
  <BalanceCard balance={BALANCE} />
  <SpendingCard total={MONTH_TOTAL} change={MONTH_CHANGE} />
</main>

<Attribution />
