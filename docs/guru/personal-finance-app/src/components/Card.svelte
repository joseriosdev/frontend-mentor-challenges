<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { ClassValue } from 'svelte/elements';

  let { class: className, children }: { class?: ClassValue; children: Snippet } = $props();
</script>

<div class={['rounded-xl bg-white p-5 md:p-8', className]}>
  {@render children()}
</div>
