<script lang="ts">
  import { finance } from '../lib/finance.svelte';
  import { ModalState } from '../lib/modal.svelte';
  import ConfirmModal from './ConfirmModal.svelte';

  const modal = new ModalState<{ kind: 'reset' }>();

  function reset() {
    finance.dispatch({ type: 'reset' });
    modal.announceOnClose('Demo data restored.');
  }
</script>

<div class="flex flex-col items-center gap-1 px-4 pb-6 text-grey-500">
  <!-- Outside the footer element: the verse tooltip is placed right above the attribution -->
  <button
    type="button"
    onclick={() => modal.open({ kind: 'reset' })}
    class="type-5 py-1.5 underline hover:text-grey-900 motion-safe:transition-colors"
  >
    Reset demo data
  </button>
  <p role="status" class="sr-only">{modal.announcement}</p>

  <footer class="attribution type-5 text-center [&_a]:hover:underline">
    Challenge by <a href="https://www.frontendmentor.io?ref=challenge" target="_blank" rel="noopener">Frontend Mentor</a>.
    Coded by <a href="https://joseriosdev.github.io/" target="_blank" rel="noopener">joseriosdev</a> |
    <a class="verse" href="https://www.biblegateway.com/passage/?search=Romans%208%3A1&amp;version=ESV" target="_blank" rel="noopener">Romans 8:1<span class="verse-tip">“There is therefore now no condemnation for those who are in Christ Jesus.”</span></a>
  </footer>
</div>

{#if modal.current}
  <ConfirmModal
    title="Reset demo data?"
    description="Your budgets, pots and balance will go back to how they were at the start. This action cannot be reversed."
    confirmLabel="Yes, Reset Everything"
    onconfirm={reset}
    onclose={modal.onclose}
  />
{/if}
