<script lang="ts">
  import Minus from '@lucide/svelte/icons/minus';
  import Plus from '@lucide/svelte/icons/plus';
  import { decimalsOf, formatMoney } from '../../lib/domain/money';
  import { convertSplit, type SplitError, type SplitInput, type SplitPart } from '../../lib/domain/splits';
  import type { Currency, Member, Minor, Result, SplitType } from '../../lib/domain/types';
  import { toDraft, type SplitDraft } from '../../lib/split-draft';
  import { prefs } from '../../lib/stores/prefs.svelte';
  import Avatar from '../ui/Avatar.svelte';
  import MemberPicker from './MemberPicker.svelte';

  interface Props {
    members: Member[];
    /** What is typed: owned by the form, changed here */
    draft: SplitDraft;
    /** The draft read as numbers, and its result: computed once by the form */
    input: SplitInput;
    invalid: string[];
    result: Result<SplitPart[], SplitError> | null;
    total: Minor | null;
    currency: Currency;
    payerId: string;
    /** The error below the editor, read with every field */
    errorId?: string;
  }
  let { members, draft = $bindable(), input, invalid, result, total, currency, payerId, errorId }: Props = $props();

  const id = $props.id();
  const statusId = `${id}-status`;
  const describedby = $derived([statusId, errorId].filter(Boolean).join(' '));

  const TYPES: { value: SplitType; label: string }[] = [
    { value: 'equal', label: 'Equally' },
    { value: 'exact', label: 'Amounts' },
    { value: 'percent', label: 'Percent' },
    { value: 'shares', label: 'Shares' },
  ];

  const memberIds = $derived(members.map((member) => member.id));
  const money = (value: Minor) => formatMoney(value, currency, prefs.numberFormat);
  const name = (member: Member) => (member.isSelf ? 'You' : member.name);
  const partOf = (memberId: string) => (result?.ok ? result.value.find((part) => part.memberId === memberId)?.amount : undefined);

  /** Starts the new type from the current result, with the same members */
  function switchTo(type: SplitType) {
    draft = toDraft(convertSplit(input, type, total, memberIds, payerId), currency, prefs.numberFormat, draft);
  }

  // What is typed so far, against what it must add up to. Invalid text counts as 0 here.
  const typedSum = $derived(
    input.type === 'equal' ? 0 : input.values.reduce((sum, { value }) => sum + (Number.isNaN(value) ? 0 : value), 0),
  );
  const status = $derived.by(() => {
    switch (draft.type) {
      case 'equal':
        return `${draft.included.length} of ${members.length} members`;
      case 'exact': {
        if (total === null) return 'Enter the total first, then each part.';
        const left = total - typedSum;
        return left === 0 ? `Adds up to ${money(total)}.` : left > 0 ? `${money(left)} left to assign.` : `${money(-left)} too much.`;
      }
      case 'percent': {
        const percent = (typedSum / 100).toLocaleString(prefs.numberFormat, { maximumFractionDigits: 2 });
        return `${percent}% of 100%`;
      }
      case 'shares':
        return `${typedSum} ${typedSum === 1 ? 'share' : 'shares'} in total`;
    }
  });
  const statusTone = $derived(
    draft.type === 'equal' || draft.type === 'shares'
      ? 'text-text-tertiary'
      : (draft.type === 'exact' && total !== null && typedSum === total) || (draft.type === 'percent' && typedSum === 100_00)
        ? 'text-success'
        : 'text-warning',
  );

  function step(memberId: string, by: number) {
    draft.shares[memberId] = Math.min(99, Math.max(0, (draft.shares[memberId] ?? 0) + by));
  }

  const segment =
    'flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-md px-2 text-sm font-medium text-text-secondary transition-colors hover:text-text-primary has-checked:bg-surface has-checked:text-text-primary has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-focus forced-colors:has-checked:outline-2';
  const partInput =
    'block min-h-11 w-full rounded-md border border-border bg-bg-primary pl-3 text-right font-mono text-base tabular-nums aria-invalid:border-error';
  const link = 'min-h-8 rounded-sm px-1.5 font-medium text-accent hover:text-accent-hover hover:underline';
</script>

<div class="space-y-3">
  <fieldset>
    <legend class="text-sm font-medium">Split</legend>
    <!-- Native radios: arrow keys move between the four types, as in any radio group -->
    <div class="mt-1 flex gap-1 rounded-lg bg-bg-tertiary p-1">
      {#each TYPES as { value, label } (value)}
        <label class={segment}>
          <input
            type="radio"
            class="sr-only"
            name="{id}-type"
            {value}
            checked={draft.type === value}
            onchange={() => switchTo(value)}
          />
          {label}
        </label>
      {/each}
    </div>
  </fieldset>

  {#if draft.type === 'equal'}
    <MemberPicker
      mode="checkbox"
      legend="Split equally between"
      {members}
      selected={draft.included}
      onchange={(next) => (draft.included = next)}
      {describedby}
    >
      {#snippet aside()}
        <span id={statusId} class="font-mono text-xs text-text-tertiary">{status}</span>
        <button type="button" class={link} onclick={() => (draft.included = memberIds)}>All</button>
        <button type="button" class={link} onclick={() => (draft.included = [])}>None</button>
      {/snippet}
    </MemberPicker>
  {:else}
    <fieldset>
      <legend class="sr-only">
        {draft.type === 'exact' ? 'Amount for each member' : draft.type === 'percent' ? 'Percentage for each member' : 'Shares for each member'}
      </legend>
      <ul class="divide-y divide-border-subtle rounded-md border border-border">
        {#each members as member (member.id)}
          {const label = $derived(`${name(member)}: ${draft.type === 'exact' ? 'amount' : draft.type === 'percent' ? 'percentage' : 'shares'}`)}
          {const part = $derived(partOf(member.id))}
          <li class="flex items-center gap-3 px-3 py-2">
            <span class="flex min-w-0 flex-1 items-center gap-2 text-sm">
              <Avatar {member} />
              <span class="min-w-0">
                <span class="block">{name(member)}</span>
                <!-- The result in money, under the name, for parts that aren't money already -->
                {#if draft.type !== 'exact' && part !== undefined}
                  <span class="block font-mono text-xs whitespace-nowrap text-text-tertiary">{money(part)}</span>
                {/if}
              </span>
            </span>
            {#if draft.type === 'shares'}
              <span class="flex items-center gap-1">
                <button
                  type="button"
                  class="grid size-11 place-items-center rounded-md border border-border hover:bg-bg-tertiary disabled:opacity-40"
                  disabled={(draft.shares[member.id] ?? 0) === 0}
                  onclick={() => step(member.id, -1)}
                >
                  <Minus size={16} strokeWidth={1.75} aria-hidden="true" />
                  <span class="sr-only">One share less for {name(member)}</span>
                </button>
                <input
                  type="number"
                  inputmode="numeric"
                  min="0"
                  max="99"
                  aria-label={label}
                  aria-describedby={describedby}
                  value={draft.shares[member.id] ?? 0}
                  oninput={(event) => {
                    const typed = event.currentTarget.valueAsNumber;
                    draft.shares[member.id] = Number.isInteger(typed) ? Math.min(99, Math.max(0, typed)) : 0;
                  }}
                  class="block min-h-11 w-12 rounded-md border border-border bg-bg-primary text-center font-mono text-base tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  class="grid size-11 place-items-center rounded-md border border-border hover:bg-bg-tertiary disabled:opacity-40"
                  disabled={(draft.shares[member.id] ?? 0) >= 99}
                  onclick={() => step(member.id, 1)}
                >
                  <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
                  <span class="sr-only">One share more for {name(member)}</span>
                </button>
              </span>
            {:else}
              <span class="relative w-32 shrink-0">
                <input
                  type="text"
                  inputmode="decimal"
                  autocomplete="off"
                  placeholder="0"
                  aria-label={label}
                  aria-describedby={describedby}
                  aria-invalid={invalid.includes(member.id) ? 'true' : undefined}
                  bind:value={draft.texts[member.id]}
                  class="{partInput} {draft.type === 'exact' ? 'pr-12' : 'pr-8'}"
                />
                <span class="pointer-events-none absolute inset-y-0 right-3 grid place-items-center font-mono text-xs text-text-tertiary">
                  {draft.type === 'exact' ? currency : '%'}
                </span>
              </span>
            {/if}
          </li>
        {/each}
      </ul>
      <p id={statusId} class={['mt-1.5 text-sm', statusTone]}>
        {status}
        {#if draft.type === 'exact' && decimalsOf(currency) === 0}
          <span class="text-text-tertiary">Whole {currency} only.</span>
        {/if}
      </p>
    </fieldset>
  {/if}
</div>
