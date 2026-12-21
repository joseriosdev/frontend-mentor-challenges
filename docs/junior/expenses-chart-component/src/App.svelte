<script>
  import Attribution from './components/Attribution.svelte';
  import BalanceCard from './components/BalanceCard.svelte';

  // Not in data.json: that file only has the last 7 days
  const BALANCE = 921.48;
</script>

<main>
  <BalanceCard balance={BALANCE} />
</main>

<Attribution />
