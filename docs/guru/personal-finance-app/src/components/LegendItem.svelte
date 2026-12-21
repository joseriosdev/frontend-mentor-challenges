<script lang="ts">
  type Props = {
    label: string;
    /** Already formatted. */
    amount: string;
    color: string;
  };
  let { label, amount, color }: Props = $props();
</script>

<!--
  One name and amount of a <dl>, with a color bar on the left. The bar is a pseudo-element:
  a div in a dl may only hold dt and dd.
-->
<div
  class="relative flex min-w-0 flex-col gap-1 pl-5 before:absolute before:inset-y-0 before:left-0 before:w-1 before:rounded-sm before:bg-(--bar) before:forced-color-adjust-none"
  style:--bar={color}
>
  <dt class="type-5 wrap-anywhere text-grey-500">{label}</dt>
  <dd class="font-bold wrap-anywhere">{amount}</dd>
</div>
