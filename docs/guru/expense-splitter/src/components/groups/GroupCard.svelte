<script lang="ts">
  import type { GroupSummary } from '../../lib/domain/summary';
  import { toHash } from '../../lib/routes';
  import AvatarStack from '../ui/AvatarStack.svelte';
  import Money from '../ui/Money.svelte';

  let { group }: { group: GroupSummary } = $props();

  // Words and sign as well as color, so the direction never depends on seeing green or red
  const balance = $derived(
    group.net > 0
      ? { label: 'You are owed', color: 'text-owed' }
      : group.net < 0
        ? { label: 'You owe', color: 'text-owe' }
        : { label: 'You are settled up', color: 'text-text-secondary' },
  );
</script>

<!-- One link per card, stretched over it with ::after: one tab stop, and the whole card clicks -->
<article
  class="relative flex h-full flex-col gap-4 rounded-lg border border-border bg-surface p-4 transition-colors hover:border-accent/60 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus md:p-6"
>
  <div class="flex-1">
    <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
      <h2 class="text-lg font-semibold">
        <a
          href={toHash({ page: 'group', groupId: group.id, tab: 'expenses' })}
          class="outline-none after:absolute after:inset-0 after:rounded-lg">{group.name}</a
        >
      </h2>
      {#if group.settled}
        <span class="rounded-sm bg-owed-subtle px-1.5 py-0.5 font-mono text-xs text-owed">Settled</span>
      {/if}
    </div>
    <p class="mt-1 text-sm text-text-secondary">{group.description}</p>
  </div>

  <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-text-secondary">
    <span class="inline-flex items-center gap-2">
      <AvatarStack members={group.members} />
      {group.members.length}
      {group.members.length === 1 ? 'member' : 'members'}
    </span>
    <span>{group.expenseCount} {group.expenseCount === 1 ? 'expense' : 'expenses'}</span>
  </div>

  <dl class="grid grid-cols-2 gap-4 border-t border-border-subtle pt-4">
    <div>
      <dt class="text-sm text-text-secondary">{balance.label}</dt>
      <dd class={balance.color}>
        <Money amount={Math.abs(group.net)} currency={group.currency} class="text-lg font-semibold" />
      </dd>
    </div>
    <div>
      <dt class="text-sm text-text-secondary">Total spent</dt>
      <dd><Money amount={group.total} currency={group.currency} class="text-lg" /></dd>
    </div>
  </dl>
</article>
