<script lang="ts" generics="T extends { slug: string; name: string }">
  import type { Snippet } from 'svelte';
  import type { ClassValue } from 'svelte/elements';
  import { nextTabIndex } from '../lib/tabs';

  type Props = {
    /** Accessible name of the tablist, e.g. "Destinations" */
    label: string;
    items: readonly T[];
    /** Slug of the selected item */
    selected: string;
    /** Prefix for ids: `${idPrefix}-tab-${slug}` and the panel `${idPrefix}-panel` */
    idPrefix: string;
    orientation?: 'horizontal' | 'vertical';
    onselect: (slug: string) => void;
    /** Layout of the list (flex direction, gap...) */
    class?: ClassValue;
    /** Look of every tab button (the selected one matches aria-selected:) */
    tabClass?: ClassValue;
    /** What a tab shows: text, a dot, a number... */
    tabContent: Snippet<[{ item: T; index: number; selected: boolean }]>;
  };

  let {
    label,
    items,
    selected,
    idPrefix,
    orientation = 'horizontal',
    onselect,
    class: listClass,
    tabClass,
    tabContent,
  }: Props = $props();

  // $state so bind:this into the array is tracked (Svelte warns on a plain array)
  const buttons: HTMLButtonElement[] = $state([]);

  // Automatic activation: arrow keys move focus AND select (the panels switch instantly)
  function handleKey(event: KeyboardEvent, index: number) {
    const next = nextTabIndex(event.key, index, items.length);
    if (next === null) return;
    event.preventDefault();
    onselect(items[next].slug);
    buttons[next]?.focus();
  }
</script>

<div role="tablist" aria-label={label} aria-orientation={orientation} class={listClass}>
  {#each items as item, index (item.slug)}
    {@const isSelected = item.slug === selected}
    <button
      bind:this={buttons[index]}
      type="button"
      role="tab"
      id="{idPrefix}-tab-{item.slug}"
      aria-selected={isSelected}
      aria-controls="{idPrefix}-panel"
      tabindex={isSelected ? 0 : -1}
      class={tabClass}
      onclick={() => onselect(item.slug)}
      onkeydown={(event) => handleKey(event, index)}
    >
      {@render tabContent({ item, index, selected: isSelected })}
    </button>
  {/each}
</div>
