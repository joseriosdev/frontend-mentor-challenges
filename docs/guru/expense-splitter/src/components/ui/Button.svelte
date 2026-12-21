<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';

  type Shared = { variant?: 'primary' | 'secondary'; children: Snippet };
  /** A link when it has an href, a button otherwise */
  type Props = Shared &
    (({ href: string } & HTMLAnchorAttributes) | ({ href?: undefined } & HTMLButtonAttributes));

  let { variant = 'secondary', children, class: className, ...rest }: Props = $props();

  const variants = {
    primary: 'border-transparent bg-accent-solid text-on-accent hover:bg-accent-solid-hover',
    secondary: 'border-border bg-surface text-text-primary hover:bg-bg-tertiary',
  };
  const classes = $derived([
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-md border px-4 text-sm font-semibold transition-colors active:translate-y-px disabled:opacity-50',
    variants[variant],
    className,
  ]);
</script>

{#if rest.href !== undefined}
  <a {...rest} class={classes}>{@render children()}</a>
{:else}
  <button type="button" {...rest} class={classes}>{@render children()}</button>
{/if}
