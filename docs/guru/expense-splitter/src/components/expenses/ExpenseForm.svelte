<script lang="ts">
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import { tick, untrack } from 'svelte';
  import { categoryKey } from '../../lib/domain/filters';
  import { buildExpense, DESCRIPTION_MAX, expenseErrorText, splitInputOf } from '../../lib/domain/expenses';
  import { amountErrorText, decimalSeparator, decimalsOf, formatMoney, parseAmount, toInputText } from '../../lib/domain/money';
  import { crossRate, parseRate, toBase } from '../../lib/domain/rates';
  import { computeSplits, membersIn, splitErrorText } from '../../lib/domain/splits';
  import {
    CURRENCIES,
    err,
    ok,
    PRESET_CATEGORIES,
    type CategoryRef,
    type Currency,
    type Day,
    type Expense,
    type Group,
    type Minor,
    type Result,
    type SplitType,
  } from '../../lib/domain/types';
  import { memberOf } from '../../lib/members';
  import { readSplit, toDraft, type SplitDraft } from '../../lib/split-draft';
  import type { SaveError } from '../../lib/stores/group.svelte';
  import { prefs } from '../../lib/stores/prefs.svelte';
  import { rates } from '../../lib/stores/rates.svelte';
  import Button from '../ui/Button.svelte';
  import Money from '../ui/Money.svelte';
  import MemberPicker from './MemberPicker.svelte';
  import RateField, { type RateMode } from './RateField.svelte';
  import SplitEditor from './SplitEditor.svelte';

  interface Props {
    group: Group;
    today: Day;
    /** The expense being edited; without it, the form adds a new one */
    expense?: Expense;
    onsave: (expense: Expense) => Promise<Result<unknown, SaveError>>;
    /** Asks to close: the page decides (it changes the address) */
    oncancel: () => void;
    /** True once anything differs from how the form opened: closing then asks first */
    dirty?: boolean;
  }
  let { group, today, expense, onsave, oncancel, dirty = $bindable(false) }: Props = $props();

  const id = $props.id();
  const editing = untrack(() => expense !== undefined);
  const selfId = untrack(() => (group.members.find(({ isSelf }) => isSelf) ?? group.members[0]).id);
  /**
   * Removed members aren't offered for new expenses. An old expense still shows the ones it
   * has, so editing it never drops someone silently.
   */
  const members = untrack(() =>
    group.members.filter(
      ({ id: m, removedAt }) => !removedAt || expense?.paidBy === m || expense?.splits.some((split) => split.memberId === m),
    ),
  );

  /** `0.00659631`, with the separator of the person's number format */
  const rateToText = (rate: number) =>
    rate.toLocaleString('en-US', { maximumSignificantDigits: 6, useGrouping: false }).replace('.', decimalSeparator(prefs.numberFormat));

  // Read once: the form starts from these (a blank expense, or the one being edited), then
  // belongs to the person typing. They are also what "unsaved changes" is measured against.
  const start = untrack(() => {
    const everyone: SplitDraft = { type: 'equal', included: members.map(({ id: m }) => m), texts: {}, shares: {} };
    if (!expense) {
      return {
        amountText: '',
        currency: group.currency,
        rateMode: 'auto' as RateMode,
        rateText: '',
        description: '',
        category: 'Other',
        paidBy: selfId,
        splitDraft: everyone,
        spentOn: today,
        notes: '',
      };
    }
    // A rate other than 1 is kept too when the group moved to the expense's own currency
    const foreign = expense.currency !== group.currency || expense.rate !== 1;
    return {
      amountText: toInputText(expense.amount, decimalsOf(expense.currency), prefs.numberFormat),
      currency: expense.currency,
      // An old expense keeps the rate it was saved with until someone changes it
      rateMode: (!foreign ? 'auto' : expense.rateIsCustom ? 'custom' : 'stored') as RateMode,
      rateText: foreign && expense.rateIsCustom ? rateToText(expense.rate) : '',
      description: expense.description,
      category: categoryKey(expense.category),
      paidBy: expense.paidBy,
      splitDraft: toDraft(splitInputOf(expense), expense.currency, prefs.numberFormat, everyone),
      spentOn: expense.spentOn,
      notes: expense.notes ?? '',
    };
  });

  // ---- What is typed --------------------------------------------------------------------

  let amountText = $state(start.amountText);
  let currency = $state<Currency>(start.currency);
  let rateMode = $state<RateMode>(start.rateMode);
  let rateText = $state(start.rateText);
  let description = $state(start.description);
  let category = $state<string>(start.category);
  let paidBy = $state(start.paidBy);
  let splitDraft = $state<SplitDraft>(structuredClone(start.splitDraft));
  let spentOn = $state(start.spentOn);
  let notes = $state(start.notes);
  let moreOpen = $state(false);

  // ---- What it means ----------------------------------------------------------------------

  const money = (value: Minor) => formatMoney(value, currency, prefs.numberFormat);
  const amount = $derived(parseAmount(amountText, currency, prefs.numberFormat));
  const memberIds = members.map((member) => member.id);
  const read = $derived(readSplit(splitDraft, memberIds, currency, prefs.numberFormat));
  const split = $derived(read.input);
  const parts = $derived(amount.ok ? computeSplits(amount.value, split, paidBy) : null);

  /**
   * Unsaved changes: everything compared with how the form opened. The split is compared as
   * numbers, not text, so typing a part and deleting it again doesn't count as a change.
   */
  const snapshot = () =>
    JSON.stringify([amountText, currency, rateMode, rateText, description, category, paidBy, spentOn, notes]);
  const startSnapshot = snapshot();
  const startSplit = untrack(() => JSON.stringify(read.input));
  $effect(() => {
    dirty = snapshot() !== startSnapshot || JSON.stringify(read.input) !== startSplit;
  });

  // ---- Currency and rate --------------------------------------------------------------------

  // An expense that kept a rate through a change of the group's currency shows it as long as
  // its currency stays and the rate isn't dropped ("Use current rate" brings it back to 1)
  const carried = untrack(() => expense !== undefined && expense.currency === group.currency && expense.rate !== 1);
  const foreign = $derived(currency !== group.currency || (carried && currency === expense?.currency && rateMode !== 'auto'));
  // Rates are only fetched when another currency is chosen. untrack: ensure() reads and
  // writes the rates state, and an effect that reads what it writes runs again and again.
  $effect(() => {
    if (foreign) untrack(() => void rates.ensure());
  });

  const currentRate = $derived(foreign && rates.table ? crossRate(rates.table.usd, currency, group.currency) : null);
  // With no table at all, the only way left is typing the rate
  const mode = $derived<RateMode>(rateMode === 'auto' && rates.state.status === 'missing' ? 'custom' : rateMode);
  const rate = $derived.by((): Result<number, string> => {
    if (!foreign) return ok(1);
    if (mode === 'custom') {
      const typed = parseRate(rateText, decimalSeparator(prefs.numberFormat));
      if (typed.ok) return typed;
      return err(rateText.trim() === '' ? 'Enter the exchange rate.' : 'Enter a rate above 0, like 0.0067.');
    }
    if (mode === 'stored' && expense) return ok(expense.rate);
    return currentRate !== null ? ok(currentRate) : err("Wait for today's rate, or type it with Edit.");
  });
  // Both amounts, live: what the expense costs in the group's currency
  const converted = $derived(
    foreign && amount.ok && rate.ok ? toBase(amount.value, rate.value, currency, group.currency) : null,
  );

  const currencyNames = new Intl.DisplayNames(['en'], { type: 'currency' });

  /** A rate typed for one currency means nothing for another: the new one starts from today's */
  function chooseCurrency(code: string) {
    currency = CURRENCIES.find((known) => known === code) ?? currency;
    rateMode = 'auto';
    rateText = '';
  }

  let rateInput = $state<HTMLInputElement>();

  async function editRate() {
    // Starts from the rate on screen, so a small correction is a small edit
    const shown = mode === 'stored' && expense ? expense.rate : currentRate;
    rateText = shown === null ? '' : rateToText(shown);
    rateMode = 'custom';
    await tick();
    rateInput?.focus();
  }

  const categoryRef = (key: string): CategoryRef => {
    const preset = PRESET_CATEGORIES.find((name) => name === key);
    return preset ? { kind: 'preset', name: preset } : { kind: 'custom', id: key };
  };

  /**
   * Errors show once a field is left or the form is sent. That is safe here and wasn't in the
   * payment form: the save button sits in a bar that never moves, so a new error line can't
   * push it from under the pointer between mousedown and click.
   */
  let touched = $state({ amount: false, rate: false, description: false, split: false, date: false });
  let submitted = $state(false);
  const shows = (field: keyof typeof touched) => submitted || touched[field];

  const amountError = $derived(amount.ok ? null : amountErrorText(amount.error, currency));
  const descriptionError = $derived(
    description.trim() === ''
      ? expenseErrorText({ kind: 'noDescription' })
      : description.trim().length > DESCRIPTION_MAX
        ? expenseErrorText({ kind: 'descriptionTooLong' })
        : null,
  );
  // Checked without an amount too: "nobody shares it" or "that isn't a number" is still worth saying
  const splitError = $derived(
    read.invalid.length > 0
      ? `Check the ${splitDraft.type === 'percent' ? 'percentage' : 'amount'} for ${read.invalid.map((id) => memberOf(group, id).name).join(', ')}.`
      : splitDraft.type === 'equal' && splitDraft.included.length === 0
        ? 'Choose at least one member.'
        : parts && !parts.ok
          ? splitErrorText(parts.error, currency, prefs.numberFormat)
          : null,
  );
  const dateError = $derived(
    spentOn === '' ? 'Enter the date of the expense.' : spentOn > today ? "The date can't be in the future." : null,
  );

  // ---- The sentence that says what will happen --------------------------------------------

  const payerName = $derived(paidBy === selfId ? 'you' : memberOf(group, paidBy).name);
  const SPLIT_WORDS: Record<SplitType, string> = {
    equal: 'equally',
    exact: 'by amounts',
    percent: 'by percentage',
    shares: 'by shares',
  };
  const taking = $derived(membersIn(split).length);
  // "each" only means something when the parts are equal; other types show each part in their rows
  const each = $derived.by(() => {
    if (!parts?.ok || split.type !== 'equal') return null;
    const amounts = parts.value.map((part) => part.amount);
    const [low, high] = [Math.min(...amounts), Math.max(...amounts)];
    // Rounding can leave a cent of difference: both ends are shown, never a wrong "each"
    return low === high ? `${money(low)} each` : `${money(low)} to ${money(high)} each`;
  });

  // ---- Saving -----------------------------------------------------------------------------

  let saving = $state(false);
  let saveError = $state<string | null>(null);
  let amountInput = $state<HTMLInputElement>();
  let descriptionInput = $state<HTMLInputElement>();
  let splitBox = $state<HTMLElement>();
  let dateInput = $state<HTMLInputElement>();

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (saving) return;
    // Nothing changed: saving would only recalculate the same expense
    if (editing && !dirty) return oncancel();
    submitted = true;
    saveError = null;

    // The first wrong field, in the order they appear
    if (!amount.ok) return amountInput?.focus();
    if (!rate.ok) {
      if (mode !== 'custom') await editRate();
      return rateInput?.focus();
    }
    if (descriptionError) return descriptionInput?.focus();
    if (splitError) {
      // The field that is wrong, else the first part to change; never the split type's radios
      const target =
        splitBox?.querySelector<HTMLElement>('[aria-invalid="true"]') ??
        splitBox?.querySelector<HTMLElement>('li input, input[type="checkbox"]');
      return target?.focus();
    }
    if (dateError) {
      moreOpen = true;
      return queueMicrotask(() => dateInput?.focus());
    }

    const built = buildExpense(
      {
        // An edit keeps its id and its place in the timeline
        id: expense?.id ?? crypto.randomUUID(),
        createdAt: expense?.createdAt ?? new Date().toISOString(),
        description,
        amount: amount.value,
        currency,
        rate: rate.value,
        rateIsCustom: mode === 'custom',
        paidBy,
        split,
        category: categoryRef(category),
        spentOn,
        notes,
      },
      group,
    );
    if (!built.ok) return; // the checks above already cover every case

    saving = true;
    const result = await onsave(built.value);
    saving = false;
    // On success the page closes the form. On failure everything typed stays.
    if (!result.ok) saveError = "The expense couldn't be saved. Check your connection and try again.";
  }

  const label = 'block text-sm font-medium';
  const field =
    'mt-1 block min-h-11 w-full rounded-md border border-border bg-bg-primary px-3 text-base aria-invalid:border-error';
</script>

<form novalidate onsubmit={submit} class="flex min-h-0 flex-1 flex-col">
  <div class="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
    {#if saveError}
      <p role="alert" class="rounded-md border border-error/40 bg-owe-subtle px-3 py-2 text-sm text-error">{saveError}</p>
    {/if}

    <!-- 1. Amount: large, first, and focused, with its currency beside it -->
    <div>
      <label for="{id}-amount" class={label}>Amount</label>
      <div class="mt-1 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <!-- svelte-ignore a11y_autofocus: the form opens to type an amount, and focus has to land inside it anyway -->
        <input
          bind:this={amountInput}
          bind:value={amountText}
          onblur={() => (touched.amount = true)}
          id="{id}-amount"
          type="text"
          inputmode="decimal"
          autocomplete="off"
          autofocus
          placeholder={decimalsOf(currency) === 0 ? '0' : '0.00'}
          aria-invalid={shows('amount') && amountError ? 'true' : undefined}
          aria-describedby={shows('amount') && amountError ? `${id}-amount-error` : undefined}
          class="block min-h-14 w-full min-w-0 rounded-md border border-border bg-bg-primary px-3 font-mono text-2xl tabular-nums aria-invalid:border-error"
        />
        <!--
          The box shows only the code, so the amount keeps its room on a phone. The real select
          lies over it, invisible: clicks, keys and screen readers still get the native control,
          with the full name ("JPY · Japanese Yen").
        -->
        <div
          class="relative flex min-h-14 w-24 items-center justify-center gap-1 rounded-md border border-border bg-bg-primary font-mono text-base has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus"
        >
          <span aria-hidden="true">{currency}</span>
          <ChevronDown size={16} strokeWidth={1.75} aria-hidden="true" class="text-text-tertiary" />
          <select
            value={currency}
            onchange={(event) => chooseCurrency(event.currentTarget.value)}
            aria-label="Currency"
            class="absolute inset-0 cursor-pointer opacity-0"
          >
            {#each CURRENCIES as code (code)}
              <option value={code}>{code} · {currencyNames.of(code)}</option>
            {/each}
          </select>
        </div>
      </div>
      {#if shows('amount') && amountError}
        <p id="{id}-amount-error" class="mt-1 text-sm text-error">{amountError}</p>
      {/if}
      {#if converted !== null}
        <p class="mt-1 text-sm text-text-secondary">
          <Money amount={converted} currency={group.currency} class="font-semibold text-text-primary" /> in the group's currency
        </p>
      {/if}
    </div>

    {#if foreign}
      <div onfocusout={() => (touched.rate = true)}>
      <RateField
        from={currency}
        to={group.currency}
        {mode}
        bind:text={rateText}
        bind:input={rateInput}
        current={currentRate}
        stored={expense?.rate}
        past={spentOn !== '' && spentOn < today}
        error={(submitted || touched.rate) && !rate.ok ? rate.error : null}
        onedit={editRate}
        onusecurrent={() => (rateMode = 'auto')}
      />
      </div>
    {/if}

    <!-- 2. Description -->
    <div>
      <label for="{id}-description" class={label}>Description</label>
      <input
        bind:this={descriptionInput}
        bind:value={description}
        onblur={() => (touched.description = true)}
        id="{id}-description"
        type="text"
        autocomplete="off"
        placeholder="Dinner, taxi, groceries…"
        aria-invalid={shows('description') && descriptionError ? 'true' : undefined}
        aria-describedby={shows('description') && descriptionError ? `${id}-description-error` : undefined}
        class={field}
      />
      {#if shows('description') && descriptionError}
        <p id="{id}-description-error" class="mt-1 text-sm text-error">{descriptionError}</p>
      {/if}
    </div>

    <!-- 3. Category -->
    <div>
      <label for="{id}-category" class={label}>Category</label>
      <select bind:value={category} id="{id}-category" class={field}>
        {#each PRESET_CATEGORIES as name (name)}
          <option value={name}>{name}</option>
        {/each}
        {#each group.categories as custom (custom.id)}
          <option value={categoryKey({ kind: 'custom', id: custom.id })}>{custom.name}</option>
        {/each}
      </select>
    </div>

    <!-- 4. The result in words, so a wrong payer or split is seen before saving -->
    <p class="rounded-md bg-bg-tertiary px-3 py-2.5 text-sm text-text-secondary">
      Paid by <strong class="text-text-primary">{payerName}</strong>, split
      <strong class="text-text-primary">{SPLIT_WORDS[split.type]}</strong> between
      <strong class="text-text-primary">{taking}</strong>.
      {#if each}
        <span class="font-mono font-semibold whitespace-nowrap text-text-primary">{each}</span>
      {/if}
    </p>

    <!-- 5. Paid by -->
    <MemberPicker mode="radio" legend="Paid by" {members} value={paidBy} onchange={(next) => (paidBy = next)} />

    <!-- 6. Split: switching types keeps the members and starts from the current result -->
    <div bind:this={splitBox} onfocusout={() => (touched.split = true)}>
      <SplitEditor
        {members}
        bind:draft={splitDraft}
        input={split}
        invalid={read.invalid}
        result={parts}
        total={amount.ok ? amount.value : null}
        {currency}
        payerId={paidBy}
        errorId={shows('split') && splitError ? `${id}-split-error` : undefined}
      />
      {#if shows('split') && splitError}
        <p id="{id}-split-error" class="mt-1 text-sm text-error">{splitError}</p>
      {/if}
    </div>

    <!-- 7. More: filled in already, so the fast path never needs it -->
    <details bind:open={moreOpen} class="group rounded-md border border-border">
      <summary class="flex min-h-11 cursor-pointer items-center justify-between px-3 text-sm font-medium">
        More: date and notes
        <span class="font-mono text-xs font-normal text-text-tertiary">{spentOn === today ? 'today' : spentOn}</span>
      </summary>
      <div class="space-y-4 border-t border-border-subtle p-3">
        <div>
          <label for="{id}-date" class={label}>Date</label>
          <input
            bind:this={dateInput}
            bind:value={spentOn}
            onblur={() => (touched.date = true)}
            id="{id}-date"
            type="date"
            max={today}
            aria-invalid={shows('date') && dateError ? 'true' : undefined}
            aria-describedby={shows('date') && dateError ? `${id}-date-error` : undefined}
            class={field}
          />
          {#if shows('date') && dateError}
            <p id="{id}-date-error" class="mt-1 text-sm text-error">{dateError}</p>
          {/if}
        </div>
        <div>
          <label for="{id}-notes" class={label}>Notes <span class="font-normal text-text-tertiary">(optional)</span></label>
          <textarea bind:value={notes} id="{id}-notes" rows="2" class="{field} py-2"></textarea>
        </div>
      </div>
    </details>
  </div>

  <!-- Outside the scrolling area: on a phone's full-height sheet, Save is always in reach -->
  <div class="flex justify-end gap-3 border-t border-border-subtle bg-surface px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
    <Button onclick={oncancel}>Cancel</Button>
    <Button type="submit" variant="primary" aria-disabled={saving}>{editing ? 'Save changes' : 'Save expense'}</Button>
  </div>
</form>
