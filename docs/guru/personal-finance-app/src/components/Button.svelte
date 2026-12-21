<script lang="ts">
  import type { HTMLButtonAttributes } from 'svelte/elements';

  type Props = HTMLButtonAttributes & { variant?: 'primary' | 'destructive' };
  let { variant = 'primary', type = 'button', class: className, children, ...rest }: Props = $props();

  const LOOK = {
    primary: 'bg-grey-900 not-disabled:hover:bg-grey-500',
    destructive: 'bg-red not-disabled:hover:opacity-80',
  };
</script>

<button
  {type}
  class={[
    'h-13.25 rounded-lg px-4 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition',
    LOOK[variant],
    className,
  ]}
  {...rest}
>
  {@render children?.()}
</button>
