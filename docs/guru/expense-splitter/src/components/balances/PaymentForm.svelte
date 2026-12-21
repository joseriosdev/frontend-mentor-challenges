<script lang="ts">
  import { untrack } from 'svelte';
  import { maxPayment, type Debt, type MemberBalance } from '../../lib/domain/balances';
  import { amountErrorText, decimalsOf, formatMoney, parseAmount } from '../../lib/domain/money';
  import { checkPayment, paymentErrorText } from '../../lib/domain/payments';
  import type { Day, Group, Minor, Result } from '../../lib/domain/types';
  import { activeMembers } from '../../lib/domain/groups';
  import { memberOf } from '../../lib/members';
  import type { PaymentInput, SaveError } from '../../lib/stores/group.svelte';
  import { prefs } from '../../lib/stores/prefs.svelte';
  import Button from '../ui/Button.svelte';

  interface Props {
    group: Group;
    balances: MemberBalance[];
    direct: Debt[];
    initial: { from: string; to: string; amount?: Minor };
    today: Day;
    onsave: (input: PaymentInput) => Promise<Result<unknown, SaveError>>;
    oncancel: () => void;
  }
  let { group, balances, direct, initial, today, onsave, oncancel }: Props = $props();

  const id = $props.id();
  const currency = $derived(group.currency);
  // Read once: the form starts from the suggestion it was opened from, then belongs to the person
  const start = untrack(() => ({ ...initial, decimals: decimalsOf(group.currency), today }));

  let from = $state(start.from);
  let to = $state(start.to);
  let amountText = $state(
    start.amount === undefined ? '' : (start.amount / 10 ** start.decimals).toFixed(start.decimals),
  );
  let paidOn = $state(start.today);
  /**
   * Amount errors appear from the first save attempt, then follow the typing. Not on blur:
   * blurring happens on mousedown of Record payment, and an error line appearing then pushes
   * the button down, so the mouseup misses it and the click never happens.
   */
  let submitted = $state(false);
  let saving = $state(false);
  let saveError = $state<string | null>(null);

  // Removed members are settled by definition: there is nothing to pay them
  const members = $derived(activeMembers(group));
  const name = (memberId: string, start = false) => {
    const member = memberOf(group, memberId);
    return member.isSelf ? (start ? 'You' : 'you') : member.name;
  };

  const max = $derived(maxPayment(from, to, balances, direct));
  const amount = $derived(parseAmount(amountText, currency, prefs.numberFormat));
  // Who pays whom is checked live: a wrong pair is clear before any amount is typed
  const pairError = $derived(
    from === to
      ? 'Choose two different people.'
      : max === 0
        ? paymentErrorText({ kind: 'nothingOwed' }, { from: name(from, true), to: name(to) }, currency)
        : null,
  );
  const check = $derived(amount.ok && !pairError ? checkPayment(from, to, amount.value, balances, direct) : null);
  const amountError = $derived(
    pairError
      ? null
      : !amount.ok
        ? amountErrorText(amount.error, currency)
        : check && !check.ok
          ? paymentErrorText(check.error, { from: name(from, true), to: name(to) }, currency, prefs.numberFormat)
          : null,
  );
  const showAmountError = $derived(submitted && amountError !== null);
  // `max` only limits the date picker: a date typed with the keyboard still needs checking.
  // An unfinished date makes the input's value empty. Days are ISO text, so < compares dates.
  const dateError = $derived(
    paidOn === '' ? 'Enter the date of the payment.' : paidOn > start.today ? "The date can't be in the future." : null,
  );
  const showDateError = $derived(submitted && dateError !== null);
  const money = (value: Minor) => formatMoney(value, currency, prefs.numberFormat);

  let amountInput = $state<HTMLInputElement>();
  let toSelect = $state<HTMLSelectElement>();
  let dateInput = $state<HTMLInputElement>();

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (saving) return;
    submitted = true;
    saveError = null;
    if (pairError) return toSelect?.focus();
    if (!amount.ok || amountError) return amountInput?.focus();
    if (dateError) return dateInput?.focus();

    saving = true;
    const result = await onsave({ from, to, amount: amount.value, paidOn });
    saving = false;
    // On success the page closes the dialog. On failure everything typed stays.
    if (!result.ok) {
      saveError =
        result.error.kind === 'payment'
          ? paymentErrorText(result.error.error, { from: name(from, true), to: name(to) }, currency, prefs.numberFormat)
          : "The payment couldn't be saved. Check your connection and try again.";
    }
  }

  const field = 'mt-1 block min-h-11 w-full rounded-md border border-border bg-bg-primary px-3 text-base';
</script>

<form novalidate onsubmit={submit} class="space-y-5">
  {#if saveError}
    <p role="alert" class="rounded-md border border-error/40 bg-owe-subtle px-3 py-2 text-sm text-error">{saveError}</p>
  {/if}

  <div class="grid grid-cols-2 gap-3">
    <label class="block text-sm font-medium">
      From
      <select bind:value={from} class={field}>
        {#each members as member (member.id)}
          <option value={member.id}>{member.isSelf ? `${member.name} (you)` : member.name}</option>
        {/each}
      </select>
    </label>
    <label class="block text-sm font-medium">
      To
      <select
        bind:this={toSelect}
        bind:value={to}
        class={field}
        aria-invalid={pairError ? 'true' : undefined}
        aria-describedby={pairError ? `${id}-pair` : undefined}
      >
        {#each members as member (member.id)}
          <option value={member.id}>{member.isSelf ? `${member.name} (you)` : member.name}</option>
        {/each}
      </select>
    </label>
  </div>
  {#if pairError}
    <p id="{id}-pair" class="-mt-3 text-sm text-error">{pairError}</p>
  {/if}

  <div>
    <label for="{id}-amount" class="block text-sm font-medium">Amount</label>
    <div class="relative mt-1">
      <span class="pointer-events-none absolute inset-y-0 left-3 grid place-items-center font-mono text-sm text-text-tertiary">
        {currency}
      </span>
      <!-- svelte-ignore a11y_autofocus: the dialog opens to type an amount, and focus has to land inside it anyway -->
      <input
        bind:this={amountInput}
        bind:value={amountText}
        id="{id}-amount"
        type="text"
        inputmode="decimal"
        autocomplete="off"
        autofocus
        aria-invalid={showAmountError ? 'true' : undefined}
        aria-describedby="{id}-amount-hint{showAmountError ? ` ${id}-amount-error` : ''}"
        class="block min-h-11 w-full rounded-md border border-border bg-bg-primary pr-3 pl-14 font-mono text-base tabular-nums aria-invalid:border-error"
      />
    </div>
    {#if showAmountError}
      <p id="{id}-amount-error" class="mt-1 text-sm text-error">{amountError}</p>
    {/if}
    <!-- Live, so the result of the payment is clear before saving it -->
    <p id="{id}-amount-hint" class="mt-1 text-sm text-text-secondary">
      {#if pairError}
        &nbsp;
      {:else if amount.ok && check?.ok}
        Left after this: <span class="font-mono">{money(check.value)}</span>
      {:else}
        Owed now: <span class="font-mono">{money(max)}</span>
      {/if}
    </p>
  </div>

  <div>
    <label for="{id}-date" class="block text-sm font-medium">Date</label>
    <input
      bind:this={dateInput}
      bind:value={paidOn}
      id="{id}-date"
      type="date"
      max={today}
      required
      aria-invalid={showDateError ? 'true' : undefined}
      aria-describedby={showDateError ? `${id}-date-error` : undefined}
      class="{field} aria-invalid:border-error"
    />
    {#if showDateError}
      <p id="{id}-date-error" class="mt-1 text-sm text-error">{dateError}</p>
    {/if}
  </div>

  <div class="flex justify-end gap-3 pt-2">
    <Button onclick={oncancel}>Cancel</Button>
    <Button type="submit" variant="primary" aria-disabled={saving}>Record payment</Button>
  </div>
</form>
