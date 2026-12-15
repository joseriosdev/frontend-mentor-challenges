<script lang="ts">
  type Props = { id: string; number: string; text: string };
  let { id, number, text }: Props = $props();
</script>

<!-- tabindex -1: App moves focus here after a page change -->
<h1 {id} tabindex="-1" class="type-eyebrow text-center md:text-left">
  <span aria-hidden="true" class="mr-6 font-bold text-white/25">{number}</span>{text}
</h1>
