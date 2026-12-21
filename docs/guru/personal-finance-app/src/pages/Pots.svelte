<script lang="ts">
  import Button from '../components/Button.svelte';
  import Card from '../components/Card.svelte';
  import PageHeader from '../components/PageHeader.svelte';
  import PotCard from '../components/PotCard.svelte';
  import { THEMES } from '../lib/constants';
  import { finance } from '../lib/finance.svelte';
  import type { Pot } from '../lib/types';

  const pots = $derived(finance.state.pots);

  // One variable, so two modals can never be open at once
  type OpenModal = { kind: 'add' } | { kind: 'edit' | 'delete' | 'deposit' | 'withdraw'; pot: Pot };
  let modal = $state.raw<OpenModal | null>(null);

  function open(next: OpenModal) {
    modal = next;
  }
</script>

<PageHeader title="Pots">
  {#snippet action()}
    <Button disabled={pots.length === THEMES.length} onclick={() => open({ kind: 'add' })}>
      + Add New Pot
    </Button>
  {/snippet}
</PageHeader>

{#if pots.length > 0}
  <div class="grid gap-6 xl:grid-cols-2">
    {#each pots as pot (pot.id)}
      <PotCard
        {pot}
        onedit={() => open({ kind: 'edit', pot })}
        ondelete={() => open({ kind: 'delete', pot })}
        ondeposit={() => open({ kind: 'deposit', pot })}
        onwithdraw={() => open({ kind: 'withdraw', pot })}
      />
    {/each}
  </div>
{:else}
  <Card>
    <p class="py-10 text-center text-grey-500">No pots yet. Create one to start saving.</p>
  </Card>
{/if}
