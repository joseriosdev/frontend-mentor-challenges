<script lang="ts">
  import { untrack } from 'svelte';
  import { categoryKey } from '../../lib/domain/filters';
  import { buildExpense, DESCRIPTION_MAX, expenseErrorText } from '../../lib/domain/expenses';
  import { amountErrorText, formatMoney, parseAmount } from '../../lib/domain/money';
  import { computeSplits, membersIn, splitErrorText } from '../../lib/domain/splits';
  import { PRESET_CATEGORIES, type CategoryRef, type Day, type Expense, type Group, type Minor, type Result, type SplitType } from '../../lib/domain/types';
  import { memberOf } from '../../lib/members';
  import { readSplit, type SplitDraft } from '../../lib/split-draft';
  import type { SaveError } from '../../lib/stores/group.svelte';
  import { prefs } from '../../lib/stores/prefs.svelte';
  import Button from '../ui/Button.svelte';
  import MemberPicker from './MemberPicker.svelte';
  import SplitEditor from './SplitEditor.svelte';

  interface Props {
    group: Group;
    today: Day;
    onsave: (expense: Expense) => Promise<Result<unknown, SaveError>>;
    /** Asks to close: the page decides (it changes the address) */
    oncancel: () => void;
    /** True once something was typed or changed: closing then asks first */
    dirty?: boolean;
  }
  let { group, today, onsave, oncancel, dirty = $bindable(false) }: Props = $props();

  const id = $props.id();

  // Read once: the form starts from these, then belongs to the person typing
  const start = untrack(() => {
    const self = group.members.find(({ isSelf }) => isSelf) ?? group.members[0];
    return { payer: self.id, members: group.members.map((member) => member.id), today };
  });

  // ---- What is typed --------------------------------------------------------------------

  let amountText = $state('');
  let description = $state('');
  let category = $state<string>('Other');
  let paidBy = $state(start.payer);
  let splitDraft = $state<SplitDraft>({ type: 'equal', included: start.members, texts: {}, shares: {} });
  let spentOn = $state(start.today);
  let notes = $state('');
  let moreOpen = $state(false);

  $effect(() => {
    dirty =
      amountText !== '' ||
      description !== '' ||
      category !== 'Other' ||
      paidBy !== start.payer ||
      splitDraft.type !== 'equal' ||
      splitDraft.included.length !== start.members.length ||
      spentOn !== start.today ||
      notes !== '';
  });

  // ---- What it means ----------------------------------------------------------------------

  const currency = $derived(group.currency);
  const money = (value: Minor) => formatMoney(value, currency, prefs.numberFormat);
  const amount = $derived(parseAmount(amountText, currency, prefs.numberFormat));
  const memberIds = $derived(group.members.map((member) => member.id));
  const read = $derived(readSplit(splitDraft, memberIds, currency, prefs.numberFormat));
  const split = $derived(read.input);
  const parts = $derived(amount.ok ? computeSplits(amount.value, split, paidBy) : null);

  const categoryRef = (key: string): CategoryRef => {
    const preset = PRESET_CATEGORIES.find((name) => name === key);
    return preset ? { kind: 'preset', name: preset } : { kind: 'custom', id: key };
  };

  /**
   * Errors show once a field is left or the form is sent. That is safe here and wasn't in the
   * payment form: the save button sits in a bar that never moves, so a new error line can't
   * push it from under the pointer between mousedown and click.
   */
  let touched = $state({ amount: false, description: false, split: false, date: false });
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
    spentOn === '' ? 'Enter the date of the expense.' : spentOn > start.today ? "The date can't be in the future." : null,
  );

  // ---- The sentence that says what will happen --------------------------------------------

  const payerName = $derived(paidBy === start.payer ? 'you' : memberOf(group, paidBy).name);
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
    submitted = true;
    saveError = null;

    // The first wrong field, in the order they appear
    if (!amount.ok) return amountInput?.focus();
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
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        description,
        amount: amount.value,
        currency,
        rate: 1,
        rateIsCustom: false,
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

    <!-- 1. Amount: large, first, and focused -->
    <div>
      <label for="{id}-amount" class={label}>Amount</label>
      <div class="relative mt-1">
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
          placeholder="0.00"
          aria-invalid={shows('amount') && amountError ? 'true' : undefined}
          aria-describedby={shows('amount') && amountError ? `${id}-amount-error` : undefined}
          class="block min-h-14 w-full rounded-md border border-border bg-bg-primary pr-16 pl-3 font-mono text-2xl tabular-nums aria-invalid:border-error"
        />
        <span class="pointer-events-none absolute inset-y-0 right-3 grid place-items-center font-mono text-sm text-text-tertiary">
          {currency}
        </span>
      </div>
      {#if shows('amount') && amountError}
        <p id="{id}-amount-error" class="mt-1 text-sm text-error">{amountError}</p>
      {/if}
    </div>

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
    <MemberPicker mode="radio" legend="Paid by" members={group.members} value={paidBy} onchange={(next) => (paidBy = next)} />

    <!-- 6. Split: switching types keeps the members and starts from the current result -->
    <div bind:this={splitBox} onfocusout={() => (touched.split = true)}>
      <SplitEditor
        members={group.members}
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
        <span class="font-mono text-xs font-normal text-text-tertiary">{spentOn === start.today ? 'today' : spentOn}</span>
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
            max={start.today}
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
    <Button type="submit" variant="primary" aria-disabled={saving}>Save expense</Button>
  </div>
</form>
