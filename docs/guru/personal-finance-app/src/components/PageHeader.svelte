<script lang="ts">
  import type { Snippet } from 'svelte';

  let { title, action }: { title: string; action?: Snippet } = $props();
</script>

<!-- tabindex="-1": App.svelte moves focus to the heading when the page changes -->
<div class="mb-8 flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2">
  <h1 tabindex="-1" class="type-1">{title}</h1>
  {@render action?.()}
</div>
