<script lang="ts">
  /** Give it the size of the content it stands for */
  let { class: className }: { class?: string } = $props();
</script>

<span aria-hidden="true" class={['block animate-pulse rounded-md bg-bg-tertiary', className]}></span>
