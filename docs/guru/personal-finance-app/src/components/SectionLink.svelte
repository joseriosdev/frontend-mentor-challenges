<script lang="ts">
  import Icon from './Icon.svelte';

  type Props = {
    href: string;
    /** 'See Details' */
    text: string;
    /**
     * 'See Details: Pots'. Several links on a page have the same text, so each needs its own
     * name. It starts with the visible text, so voice control finds the link by what is on screen.
     */
    name: string;
  };
  let { href, text, name }: Props = $props();
</script>

<a
  {href}
  aria-label={name}
  class="flex items-center gap-3 text-grey-500 hover:text-grey-900 motion-safe:transition-colors"
>
  {text}
  <Icon name="caret-right" />
</a>
