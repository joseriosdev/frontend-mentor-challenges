<script lang="ts">
  import Receipt from '@lucide/svelte/icons/receipt';
  import { activeMembers } from '../../lib/domain/groups';
  import type { Group, Ledger } from '../../lib/domain/types';
  import AvatarStack from '../ui/AvatarStack.svelte';
  import Money from '../ui/Money.svelte';

  let { group, ledger }: { group: Group; ledger: Ledger } = $props();

  const members = $derived(activeMembers(group));

  const total = $derived(ledger.expenses.reduce((sum, { baseAmount }) => sum + baseAmount, 0));
  const count = $derived(ledger.expenses.length);
</script>

<!-- One cell of the page header's grid -->
<div class="md:col-start-1">
{#if group.description}
  <p class="mt-1 text-text-secondary">{group.description}</p>
{/if}

<p class="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-text-tertiary">
  <span class="inline-flex items-center gap-1.5">
    <Receipt size={16} strokeWidth={1.75} aria-hidden="true" />
    <Money amount={total} currency={group.currency} class="font-semibold text-text-primary" />
    total spent
  </span>
  <span class="font-mono">{count} {count === 1 ? 'expense' : 'expenses'}</span>
  <span class="inline-flex items-center gap-2">
    <AvatarStack {members} />
    {members.length}
    {members.length === 1 ? 'member' : 'members'}
  </span>
</p>
</div>
