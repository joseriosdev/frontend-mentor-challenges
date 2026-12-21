<script lang="ts">
  import { GROUP_TABS, toHash, type GroupTab } from '../../lib/routes';

  let { groupId, current }: { groupId: string; current: GroupTab } = $props();

  const labels: Record<GroupTab, string> = { expenses: 'Expenses', insights: 'Insights', activity: 'Activity' };
</script>

<!--
  Links, not ARIA tabs: each tab has its own address, so it can be bookmarked, opened in a
  new tab and reached with Back. aria-current tells which one is shown.
-->
<nav aria-label="Group sections" class="mt-6 border-b border-border">
  <ul class="-mb-px flex gap-1 overflow-x-auto">
    {#each GROUP_TABS as tab (tab)}
      <li>
        <a
          href={toHash({ page: 'group', groupId, tab })}
          aria-current={tab === current ? 'page' : undefined}
          class="flex min-h-11 items-center border-b-2 border-transparent px-3 text-sm font-medium text-text-secondary transition-colors hover:text-text-primary aria-[current=page]:border-accent aria-[current=page]:font-semibold aria-[current=page]:text-text-primary"
        >
          {labels[tab]}
        </a>
      </li>
    {/each}
  </ul>
</nav>
