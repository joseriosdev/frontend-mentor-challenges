<script lang="ts">
  import type { ClassValue } from 'svelte/elements';

  let { src, class: className }: { src: string; class?: ClassValue } = $props();
</script>

<!-- Decorative: the name is always written next to it -->
<img {src} alt="" width="40" height="40" class={['size-8 shrink-0 rounded-full md:size-10', className]} />
