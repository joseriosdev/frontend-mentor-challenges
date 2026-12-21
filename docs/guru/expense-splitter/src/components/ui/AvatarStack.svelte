<script lang="ts">
  import type { Member } from '../../lib/domain/types';
  import Avatar from './Avatar.svelte';

  let { members, max = 5 }: { members: Member[]; max?: number } = $props();

  const shown = $derived(members.slice(0, max));
  const hidden = $derived(members.length - shown.length);
</script>

<span class="inline-flex items-center -space-x-1.5">
  {#each shown as member (member.id)}
    <Avatar {member} class="ring-2 ring-surface" />
  {/each}
  {#if hidden > 0}
    <span aria-hidden="true" class="pl-3 font-mono text-xs text-text-tertiary">+{hidden}</span>
  {/if}
</span>
