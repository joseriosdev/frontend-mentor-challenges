<script lang="ts">
  import type { ClassValue } from 'svelte/elements';

  type Props = {
    src: string;
    /** 32px at every width, instead of 40px from md. */
    small?: boolean;
    class?: ClassValue;
  };
  let { src, small = false, class: className }: Props = $props();
</script>

<!-- Decorative: the name is always written next to it -->
<img
  {src}
  alt=""
  width="40"
  height="40"
  class={['size-8 shrink-0 rounded-full', !small && 'md:size-10', className]}
/>
