<script lang="ts">
  import type { HTMLButtonAttributes } from 'svelte/elements';

  type Props = HTMLButtonAttributes & { variant?: 'primary' | 'secondary' | 'destructive' };
  let { variant = 'primary', type = 'button', class: className, children, ...rest }: Props = $props();

  const LOOK = {
    primary: 'bg-grey-900 text-white not-disabled:hover:bg-grey-500',
    secondary:
      'border border-transparent bg-beige-100 not-disabled:hover:border-beige-500 not-disabled:hover:bg-white',
    destructive: 'bg-red text-white not-disabled:hover:opacity-80',
  };
</script>

<button
  {type}
  class={[
    'h-13.25 rounded-lg px-4 font-bold disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition',
    LOOK[variant],
    className,
  ]}
  {...rest}
>
  {@render children?.()}
</button>
