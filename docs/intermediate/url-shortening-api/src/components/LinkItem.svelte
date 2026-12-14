<script lang="ts">
  import type { ShortLink } from '../lib/types';

  let { link, copied, oncopy }: { link: ShortLink; copied: boolean; oncopy: () => void } = $props();
</script>

<li class="overflow-hidden rounded-[0.3125rem] bg-white md:flex md:items-center md:gap-6 md:py-4 md:pr-6 md:pl-8">
  <!-- Long URLs are cut with an ellipsis; the full one is in the title tooltip -->
  <p class="truncate px-4 py-3 text-base text-gray-950 md:min-w-0 md:flex-1 md:p-0 md:text-xl" title={link.original}>
    {link.original}
  </p>

  <div class="border-t border-gray-400/40 px-4 pt-2 pb-4 md:flex md:shrink-0 md:items-center md:gap-6 md:border-0 md:p-0">
    <a
      href={link.short}
      target="_blank"
      rel="noopener noreferrer"
      class="block truncate text-base text-blue-400 hover:underline md:text-xl"
    >
      {link.short}
    </a>
    <button
      type="button"
      onclick={oncopy}
      data-copied={copied ? '' : undefined}
      class="btn mt-3 h-10 w-full rounded-[0.3125rem] text-base data-copied:bg-purple-950 md:mt-0 md:w-[6.5rem] md:text-[0.9375rem]"
    >
      {copied ? 'Copied!' : 'Copy'}<span class="sr-only"> {link.short}</span>
    </button>
  </div>
</li>
