<script lang="ts">
  import type { MemberBalance } from '../../lib/domain/balances';
  import type { Group } from '../../lib/domain/types';
  import { memberOf } from '../../lib/members';
  import Avatar from '../ui/Avatar.svelte';
  import Money from '../ui/Money.svelte';

  let { group, balances }: { group: Group; balances: MemberBalance[] } = $props();

  const LIMIT = 8;
  let showAll = $state(false);

  // Removed members are always at 0: listing them would only add noise
  const current = $derived(balances.filter(({ memberId }) => !memberOf(group, memberId).removedAt));
  const shown = $derived(showAll ? current : current.slice(0, LIMIT));
  // Bars are sized against the largest balance, so the biggest one reaches the edge
  const largest = $derived(Math.max(1, ...balances.map(({ net }) => Math.abs(net))));
</script>

<section aria-labelledby="members-heading" class="rounded-lg border border-border bg-surface">
  <h2 id="members-heading" class="border-b border-border-subtle px-4 py-3 font-semibold">Member balances</h2>
  <ul class="divide-y divide-border-subtle">
    {#each shown as { memberId, net } (memberId)}
      {const member = $derived(memberOf(group, memberId))}
      <li class="px-4 py-3">
        <div class="flex items-center gap-2">
          <Avatar {member} />
          <span class="min-w-0 flex-1 text-sm">
            {member.name}
            {#if member.isSelf}<span class="text-text-tertiary">(you)</span>{/if}
          </span>
          <span class="text-right text-sm">
            <Money
              amount={net}
              currency={group.currency}
              signed
              class={['font-medium', net > 0 ? 'text-owed' : net < 0 ? 'text-owe' : 'text-text-tertiary'].join(' ')}
            />
            <span class="block text-xs text-text-tertiary">{net > 0 ? 'is owed' : net < 0 ? 'owes' : 'settled'}</span>
          </span>
        </div>
        <!-- Diverging bar: owing grows left of the middle, being owed grows right. The text says it too. -->
        <div aria-hidden="true" class="relative mt-2 h-1.5 rounded-full bg-bg-tertiary">
          <span class="absolute inset-y-[-2px] left-1/2 w-px bg-border"></span>
          {#if net !== 0}
            <span
              class={['absolute inset-y-0 rounded-full forced-colors:bg-[CanvasText]', net > 0 ? 'left-1/2 bg-owed' : 'right-1/2 bg-owe']}
              style:width="{(Math.abs(net) / largest) * 50}%"
            ></span>
          {/if}
        </div>
      </li>
    {/each}
  </ul>
  {#if balances.length > LIMIT}
    <button
      type="button"
      class="min-h-11 w-full border-t border-border-subtle text-sm font-semibold text-accent hover:bg-bg-tertiary"
      aria-expanded={showAll}
      onclick={() => (showAll = !showAll)}
    >
      {showAll ? 'Show fewer' : `Show all ${balances.length}`}
    </button>
  {/if}
</section>
