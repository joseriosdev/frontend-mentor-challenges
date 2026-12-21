<script lang="ts">
  import Icon from './Icon.svelte';

  type Props = { label: string; value: string; onsearch: (text: string) => void };
  let { label, value, onsearch }: Props = $props();

  let input: HTMLInputElement;

  export function focus() {
    input.focus();
  }
</script>

<label class="relative block min-w-0 flex-1 md:max-w-80">
  <span class="sr-only">{label}</span>
  <input
    bind:this={input}
    type="search"
    {value}
    placeholder={label}
    autocomplete="off"
    oninput={(event) => onsearch(event.currentTarget.value)}
    class="h-11.25 w-full appearance-none rounded-lg border border-beige-500 pr-11 pl-5 text-ellipsis placeholder:text-grey-500 hover:border-grey-900 focus:border-grey-900 motion-safe:transition-colors [&::-webkit-search-cancel-button]:hidden"
  />
  <Icon name="search" class="pointer-events-none absolute top-1/2 right-5 -translate-y-1/2" />
</label>
