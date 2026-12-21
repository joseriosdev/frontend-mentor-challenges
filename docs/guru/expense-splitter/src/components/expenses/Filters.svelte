<script lang="ts">
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
  import X from '@lucide/svelte/icons/x';
  import { tick } from 'svelte';
  import { categoryLook } from '../../lib/categories';
  import { formatDay } from '../../lib/domain/dates';
  import { categoryKey, hasFilters, NO_FILTERS, type MemberRole, type TimelineFilters } from '../../lib/domain/filters';
  import { formatMoney } from '../../lib/domain/money';
  import { PRESET_CATEGORIES, type Group, type Ledger, type Minor } from '../../lib/domain/types';
  import { memberOf } from '../../lib/members';
  import { prefs } from '../../lib/stores/prefs.svelte';

  interface Props {
    group: Group;
    ledger: Ledger;
    filters: TimelineFilters;
    /** What the filters let through, for the announced summary */
    result: { expenses: number; payments: number; total: Minor };
    onchange: (filters: TimelineFilters) => void;
  }
  let { group, ledger, filters, result, onchange }: Props = $props();

  const id = $props.id();
  let open = $state(false);
  let toggle = $state<HTMLButtonElement>();
  let chipList = $state<HTMLUListElement>();

  // Only categories the group uses, in the usual order, plus any still selected from an old link
  const categories = $derived.by(() => {
    const used = new Set(ledger.expenses.map(({ category }) => categoryKey(category)));
    const keys = [
      ...PRESET_CATEGORIES.filter((name) => used.has(name)),
      ...group.categories.map(({ id: key }) => key),
    ];
    for (const key of filters.categories) if (!keys.includes(key)) keys.push(key);
    return keys.map((key) => ({ key, name: nameOfCategory(key) }));
  });

  function nameOfCategory(key: string): string {
    const preset = PRESET_CATEGORIES.find((name) => name === key);
    return preset ? preset : categoryLook({ kind: 'custom', id: key }, group.categories).name;
  }

  const ROLES: { value: MemberRole; label: string }[] = [
    { value: 'any', label: 'Paid or included' },
    { value: 'paid', label: 'Paid' },
    { value: 'included', label: 'Included' },
  ];

  const active = $derived(hasFilters(filters));
  const count = $derived(
    filters.categories.length + (filters.from ? 1 : 0) + (filters.to ? 1 : 0) + (filters.member ? 1 : 0),
  );
  const backwards = $derived(!!filters.from && !!filters.to && filters.from > filters.to);

  const set = (change: Partial<TimelineFilters>) => onchange({ ...filters, ...change });

  function toggleCategory(key: string, checked: boolean) {
    set({ categories: checked ? [...filters.categories, key] : filters.categories.filter((k) => k !== key) });
  }

  // Each chip removes one filter. Its own button then disappears, so focus moves to the chip
  // that takes its place, or back to the Filters button when none is left.
  type Chip = { key: string; label: string; remove: () => TimelineFilters };
  const chips = $derived.by((): Chip[] => {
    const list: Chip[] = filters.categories.map((key) => ({
      key: `category:${key}`,
      label: nameOfCategory(key),
      remove: () => ({ ...filters, categories: filters.categories.filter((k) => k !== key) }),
    }));
    if (filters.from) list.push({ key: 'from', label: `From ${formatDay(filters.from)}`, remove: () => ({ ...filters, from: undefined }) });
    if (filters.to) list.push({ key: 'to', label: `Until ${formatDay(filters.to)}`, remove: () => ({ ...filters, to: undefined }) });
    if (filters.member) {
      const name = memberOf(group, filters.member).name;
      const label = filters.role === 'paid' ? `Paid by ${name}` : filters.role === 'included' ? `${name} included` : name;
      list.push({ key: 'member', label, remove: () => ({ ...filters, member: undefined, role: 'any' }) });
    }
    return list;
  });

  async function removeChip(index: number) {
    onchange(chips[index].remove());
    await tick();
    const buttons = chipList?.querySelectorAll<HTMLButtonElement>('button');
    (buttons?.[Math.min(index, buttons.length - 1)] ?? toggle)?.focus();
  }

  async function clearAll() {
    onchange(NO_FILTERS);
    await tick();
    toggle?.focus();
  }

  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const field = 'mt-1 block min-h-11 w-full rounded-md border border-border bg-bg-primary px-3 text-base';
  const chipClass =
    'inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-md border border-border px-3 text-sm has-checked:border-accent has-checked:bg-accent-subtle has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:outline-focus forced-colors:has-checked:outline-1';
</script>

<div class="space-y-3">
  <button
    bind:this={toggle}
    type="button"
    aria-expanded={open}
    aria-controls="{id}-panel"
    onclick={() => (open = !open)}
    class="group inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-sm font-medium text-text-secondary hover:bg-bg-tertiary hover:text-text-primary"
  >
    <SlidersHorizontal size={16} strokeWidth={1.75} aria-hidden="true" />
    Filters
    {#if count > 0}
      <span class="rounded-full bg-accent-subtle px-2 font-mono text-xs text-accent">{count}</span>
      <span class="sr-only">active</span>
    {/if}
    <ChevronDown size={16} strokeWidth={1.75} aria-hidden="true" class="transition-transform group-aria-expanded:rotate-180" />
  </button>

  <div id="{id}-panel" hidden={!open} class="space-y-5 rounded-lg border border-border bg-surface p-4">
    <fieldset>
      <legend class="text-sm font-medium">Categories</legend>
      <div class="mt-2 flex flex-wrap gap-2">
        {#each categories as { key, name } (key)}
          <label class={chipClass}>
            <input
              type="checkbox"
              class="sr-only"
              checked={filters.categories.includes(key)}
              onchange={(event) => toggleCategory(key, event.currentTarget.checked)}
            />
            {name}
          </label>
        {/each}
      </div>
    </fieldset>

    <fieldset>
      <legend class="text-sm font-medium">Date range</legend>
      <div class="mt-1 grid grid-cols-2 gap-3">
        <label class="block text-sm text-text-secondary">
          From
          <input type="date" class={field} value={filters.from ?? ''} onchange={(event) => set({ from: event.currentTarget.value || undefined })} />
        </label>
        <label class="block text-sm text-text-secondary">
          Until
          <input type="date" class={field} value={filters.to ?? ''} onchange={(event) => set({ to: event.currentTarget.value || undefined })} />
        </label>
      </div>
      {#if backwards}
        <p class="mt-1 text-sm text-warning">The start date is after the end date, so nothing can match.</p>
      {/if}
    </fieldset>

    <fieldset>
      <legend class="text-sm font-medium">Member</legend>
      <select
        class={field}
        aria-label="Member"
        value={filters.member ?? ''}
        onchange={(event) => set({ member: event.currentTarget.value || undefined, role: filters.role })}
      >
        <option value="">Anyone</option>
        {#each group.members as member (member.id)}
          <option value={member.id}>{member.isSelf ? `${member.name} (you)` : member.name}</option>
        {/each}
      </select>
      {#if filters.member}
        <div role="radiogroup" aria-label="Show expenses the member" class="mt-2 flex flex-wrap gap-2">
          {#each ROLES as { value, label } (value)}
            <label class={chipClass}>
              <input
                type="radio"
                name="{id}-role"
                class="sr-only"
                {value}
                checked={filters.role === value}
                onchange={() => set({ role: value })}
              />
              {label}
            </label>
          {/each}
        </div>
      {/if}
    </fieldset>
  </div>

  {#if active}
    <div class="flex flex-wrap items-center gap-2">
      <ul bind:this={chipList} aria-label="Active filters" class="contents">
        {#each chips as chip, index (chip.key)}
          <li>
            <button
              type="button"
              onclick={() => removeChip(index)}
              class="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-accent-subtle py-1 pr-2 pl-3 text-sm text-accent hover:text-accent-hover"
            >
              {chip.label}
              <X size={14} strokeWidth={2} aria-hidden="true" />
              <span class="sr-only">, remove filter</span>
            </button>
          </li>
        {/each}
      </ul>
      <button type="button" onclick={clearAll} class="min-h-9 rounded-md px-2 text-sm text-text-secondary underline underline-offset-2 hover:text-text-primary">
        Clear all
      </button>
    </div>
  {/if}

  <!-- Announced when the filters change: how much is left, not just that something changed -->
  <p role="status" class={active ? 'text-sm text-text-secondary' : 'sr-only'}>
    {#if active}
      {plural(result.expenses, 'expense', 'expenses')} and {plural(result.payments, 'payment', 'payments')} match,
      {formatMoney(result.total, group.currency, prefs.numberFormat)} in expenses.
    {/if}
  </p>
</div>
