<script lang="ts">
  import type { ShortLink } from '../lib/types';
  import LinkItem from './LinkItem.svelte';

  let { links }: { links: ShortLink[] } = $props();

  const COPIED_MS = 2000;

  // One id for the whole list, so only the last clicked button shows "Copied!"
  let copiedId = $state<string | null>(null);
  let announcement = $state('');
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function copy(link: ShortLink) {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(link.short);
      copiedId = link.id;
      announcement = `Copied ${link.short} to the clipboard`;
    } catch {
      // Permission denied or not a secure context: the button doesn't change
      copiedId = null;
      announcement = 'Could not copy the link';
    }
    timer = setTimeout(() => {
      copiedId = null;
      announcement = ''; // so copying the same link again is announced again
    }, COPIED_MS);
  }

  // Clear a pending timer if the list is ever removed from the page
  $effect(() => () => clearTimeout(timer));
</script>

{#if links.length > 0}
  <ul aria-label="Your shortened links" class="mt-6 grid gap-6 md:gap-4">
    {#each links as link (link.id)}
      <LinkItem {link} copied={copiedId === link.id} oncopy={() => copy(link)} />
    {/each}
  </ul>
{/if}

<!-- Always in the page, so screen readers are already listening when the text changes -->
<p class="sr-only" aria-live="polite">{announcement}</p>
