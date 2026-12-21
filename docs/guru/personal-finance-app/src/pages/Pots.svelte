<script lang="ts">
  import Button from '../components/Button.svelte';
  import Card from '../components/Card.svelte';
  import ConfirmModal from '../components/ConfirmModal.svelte';
  import PageHeader from '../components/PageHeader.svelte';
  import PotCard from '../components/PotCard.svelte';
  import PotForm from '../components/PotForm.svelte';
  import PotMoneyForm from '../components/PotMoneyForm.svelte';
  import { THEMES } from '../lib/constants';
  import { finance } from '../lib/finance.svelte';
  import { ModalState } from '../lib/modal.svelte';
  import { formatMoney } from '../lib/money';
  import type { Cents, Pot } from '../lib/types';

  const pots = $derived(finance.state.pots);

  type OpenModal = { kind: 'add' } | { kind: 'edit' | 'delete' | 'deposit' | 'withdraw'; pot: Pot };
  const modal = new ModalState<OpenModal>();

  /** The pot the open modal is about. */
  const target = $derived(modal.current && modal.current.kind !== 'add' ? modal.current.pot : undefined);

  function save(changes: Pick<Pot, 'name' | 'target' | 'theme'>) {
    if (target) {
      finance.dispatch({ type: 'pot/edit', id: target.id, ...changes });
      modal.announceOnClose(`${changes.name} pot saved.`);
    } else {
      // The id is made here and not in the reducer, which must give the same result every time
      finance.dispatch({ type: 'pot/add', pot: { id: `pot-${Date.now()}`, total: 0, ...changes } });
      modal.announceOnClose(`${changes.name} pot added.`);
    }
  }

  function remove() {
    if (!target) return;
    finance.dispatch({ type: 'pot/delete', id: target.id });
    const returned = target.total > 0 ? ` ${formatMoney(target.total)} returned to your balance.` : '';
    modal.announceOnClose(`${target.name} pot deleted.${returned}`);
  }

  function move(amount: Cents) {
    if (modal.current?.kind !== 'deposit' && modal.current?.kind !== 'withdraw') return;
    const { kind, pot } = modal.current;
    finance.dispatch({ type: `pot/${kind}`, id: pot.id, amount });
    modal.announceOnClose(`${formatMoney(amount)} ${kind === 'deposit' ? 'added to' : 'withdrawn from'} ${pot.name}.`);
  }
</script>

<PageHeader title="Pots">
  {#snippet action()}
    <Button disabled={pots.length === THEMES.length} onclick={() => modal.open({ kind: 'add' })}>
      + Add New Pot
    </Button>
  {/snippet}
</PageHeader>

<p role="status" class="sr-only">{modal.announcement}</p>

{#if pots.length > 0}
  <div class="grid gap-6 xl:grid-cols-2">
    {#each pots as pot (pot.id)}
      <PotCard
        {pot}
        onedit={() => modal.open({ kind: 'edit', pot })}
        ondelete={() => modal.open({ kind: 'delete', pot })}
        ondeposit={() => modal.open({ kind: 'deposit', pot })}
        onwithdraw={() => modal.open({ kind: 'withdraw', pot })}
      />
    {/each}
  </div>
{:else}
  <Card>
    <p class="py-10 text-center text-grey-500">No pots yet. Create one to start saving.</p>
  </Card>
{/if}

{#if modal.current?.kind === 'delete'}
  <ConfirmModal
    title={`Delete ‘${modal.current.pot.name}’?`}
    description="Are you sure you want to delete this pot? This action cannot be reversed, and all the data inside it will be removed forever."
    confirmLabel="Yes, Confirm Deletion"
    onconfirm={remove}
    onclose={modal.onclose}
  />
{:else if modal.current?.kind === 'add' || modal.current?.kind === 'edit'}
  <PotForm pot={target} others={pots.filter(({ id }) => id !== target?.id)} onsave={save} onclose={modal.onclose} />
{:else if modal.current}
  <PotMoneyForm
    kind={modal.current.kind}
    pot={modal.current.pot}
    balance={finance.state.balance}
    onconfirm={move}
    onclose={modal.onclose}
  />
{/if}
