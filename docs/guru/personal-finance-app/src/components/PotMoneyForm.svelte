<script lang="ts">
  import { tick } from 'svelte';
  import { percentSaved } from '../lib/pots';
  import type { Cents, Pot } from '../lib/types';
  import { validateDeposit, validateWithdrawal } from '../lib/validate';
  import Button from './Button.svelte';
  import Modal from './Modal.svelte';
  import PotProgress from './PotProgress.svelte';
  import TextField from './TextField.svelte';

  type Props = {
    kind: 'deposit' | 'withdraw';
    pot: Pot;
    balance: Cents;
    onconfirm: (amount: Cents) => void;
    onclose: () => void;
  };
  let { kind, pot, balance, onconfirm, onclose }: Props = $props();

  const TEXT = {
    deposit: {
      title: 'Add to',
      description:
        'Add money to your pot to keep it separate from your main balance. As soon as you add this money, it will be deducted from your current balance.',
      field: 'Amount to Add',
      button: 'Confirm Addition',
    },
    withdraw: {
      title: 'Withdraw from',
      description:
        'Withdraw from your pot to put money back in your main balance. This will reduce the amount you have in this pot.',
      field: 'Amount to Withdraw',
      button: 'Confirm Withdrawal',
    },
  };
  const text = $derived(TEXT[kind]);

  let typed = $state('');
  let submitted = $state(false);
  const result = $derived(
    kind === 'deposit' ? validateDeposit(typed, pot, balance) : validateWithdrawal(typed, pot),
  );
  const error = $derived(submitted && !result.ok ? result.errors.amount : undefined);

  // Only an amount that would be accepted moves the preview, so it never shows an impossible pot
  const amount = $derived(result.ok ? result.value : 0);
  const newTotal = $derived(kind === 'deposit' ? pot.total + amount : pot.total - amount);
  const changeColor = $derived(kind === 'deposit' ? 'var(--color-green)' : 'var(--color-red)');

  // The money that stays, then the money that moves
  const bars = $derived.by(() => {
    const smaller = percentSaved(Math.min(pot.total, newTotal), pot.target);
    const larger = percentSaved(Math.max(pot.total, newTotal), pot.target);
    return [
      { percent: smaller, color: 'var(--color-grey-900)' },
      { percent: larger - smaller, color: changeColor },
    ];
  });

  let modal: Modal;
  let field: TextField;

  async function onsubmit(event: SubmitEvent) {
    event.preventDefault();
    submitted = true;
    if (result.ok) {
      onconfirm(result.value);
      modal.close();
      return;
    }
    await tick(); // the message must exist when the field gets the focus, or it isn't read out
    field.focus();
  }
</script>

<Modal bind:this={modal} title={`${text.title} ‘${pot.name}’`} description={text.description} {onclose}>
  <form novalidate {onsubmit} class="flex flex-col gap-5">
    <div class="py-2.5">
      <PotProgress
        label="New Amount"
        barLabel={`${pot.name} pot after this change`}
        total={newTotal}
        target={pot.target}
        {bars}
        percentColor={amount > 0 ? changeColor : undefined}
        live
      />
    </div>
    <TextField bind:this={field} label={text.field} prefix="$" bind:value={typed} {error} />
    <Button type="submit" class="w-full">{text.button}</Button>
  </form>
</Modal>
