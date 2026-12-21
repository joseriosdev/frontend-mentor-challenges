<script lang="ts">
  import Button from '../components/Button.svelte';
  import Card from '../components/Card.svelte';
  import ConfirmDelete from '../components/ConfirmDelete.svelte';
  import PageHeader from '../components/PageHeader.svelte';
  import PotCard from '../components/PotCard.svelte';
  import PotForm from '../components/PotForm.svelte';
  import PotMoneyForm from '../components/PotMoneyForm.svelte';
  import { THEMES } from '../lib/constants';
  import { finance } from '../lib/finance.svelte';
  import { formatMoney } from '../lib/money';
  import type { Cents, Pot } from '../lib/types';

  const pots = $derived(finance.state.pots);

  // One variable, so two modals can never be open at once
  type OpenModal = { kind: 'add' } | { kind: 'edit' | 'delete' | 'deposit' | 'withdraw'; pot: Pot };
  let modal = $state.raw<OpenModal | null>(null);

  /** The pot the open modal is about. */
  const target = $derived(modal && modal.kind !== 'add' ? modal.pot : undefined);

  // Screen readers can't hear the page behind a modal, so the message waits until it is closed
  let result = '';
  let announcement = $state('');

  function open(next: OpenModal) {
    result = '';
    announcement = '';
    modal = next;
  }

  function onclose() {
    modal = null;
    announcement = result;
    // The dialog gives the focus back to its opener. A deleted card took that with it, and the
    // opener can be disabled by now (15th pot, emptied pot): the heading is the next best place.
    if (document.activeElement?.matches('body, :disabled')) document.querySelector('h1')?.focus();
  }

  function save(changes: Pick<Pot, 'name' | 'target' | 'theme'>) {
    if (target) {
      finance.dispatch({ type: 'pot/edit', id: target.id, ...changes });
      result = `${changes.name} pot saved.`;
    } else {
      // The id is made here and not in the reducer, which must give the same result every time
      finance.dispatch({ type: 'pot/add', pot: { id: `pot-${Date.now()}`, total: 0, ...changes } });
      result = `${changes.name} pot added.`;
    }
  }

  function remove() {
    if (!target) return;
    finance.dispatch({ type: 'pot/delete', id: target.id });
    result = `${target.name} pot deleted.`;
    if (target.total > 0) result += ` ${formatMoney(target.total)} returned to your balance.`;
  }

  function move(amount: Cents) {
    if (modal?.kind !== 'deposit' && modal?.kind !== 'withdraw') return;
    const { kind, pot } = modal;
    finance.dispatch({ type: `pot/${kind}`, id: pot.id, amount });
    result = `${formatMoney(amount)} ${kind === 'deposit' ? 'added to' : 'withdrawn from'} ${pot.name}.`;
  }
</script>

<PageHeader title="Pots">
  {#snippet action()}
    <Button disabled={pots.length === THEMES.length} onclick={() => open({ kind: 'add' })}>
      + Add New Pot
    </Button>
  {/snippet}
</PageHeader>

<p role="status" class="sr-only">{announcement}</p>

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

{#if modal?.kind === 'delete'}
  <ConfirmDelete
    name={modal.pot.name}
    description="Are you sure you want to delete this pot? This action cannot be reversed, and all the data inside it will be removed forever."
    onconfirm={remove}
    {onclose}
  />
{:else if modal?.kind === 'add' || modal?.kind === 'edit'}
  <PotForm pot={target} others={pots.filter(({ id }) => id !== target?.id)} onsave={save} {onclose} />
{:else if modal}
  <PotMoneyForm
    kind={modal.kind}
    pot={modal.pot}
    balance={finance.state.balance}
    onconfirm={move}
    {onclose}
  />
{/if}
