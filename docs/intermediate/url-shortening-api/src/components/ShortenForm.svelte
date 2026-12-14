<script lang="ts">
  import { shortenUrl } from '../lib/shorten';
  import type { ShortLink } from '../lib/types';
  import { validateUrlInput } from '../lib/validate-url';

  // The form reports a new link; the parent decides where it is stored
  let { onshorten }: { onshorten: (link: ShortLink) => void } = $props();

  let value = $state('');
  let error = $state<string | null>(null);
  let invalid = $state(false); // the input itself is wrong (vs. the API failing)
  let pending = $state(false);

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (pending) return;

    const check = validateUrlInput(value);
    if (!check.ok) {
      error = check.message;
      invalid = true;
      return; // nothing is sent to the API
    }

    error = null;
    invalid = false;
    pending = true;
    const result = await shortenUrl(check.url);
    pending = false;

    if (!result.ok) {
      error = result.message; // keep the typed value so the user can retry or fix it
      return;
    }

    onshorten({ id: crypto.randomUUID(), original: check.url, short: result.shortUrl, createdAt: Date.now() });
    value = '';
  }

  // Any edit makes the last message (validation or API) out of date, so clear it
  function handleInput() {
    error = null;
    invalid = false;
  }
</script>

<!-- novalidate: show the design's own error message instead of the browser's popup -->
<form
  novalidate
  onsubmit={handleSubmit}
  class="focus-light relative z-10 -mt-20 rounded-[0.625rem] bg-purple-950 bg-shorten p-6 md:flex md:items-start md:gap-6 md:px-16 md:py-13 lg:-mt-21"
>
  <div class="relative md:flex-1">
    <label for="url" class="sr-only">URL to shorten</label>
    <input
      id="url"
      name="url"
      type="url"
      inputmode="url"
      autocomplete="url"
      placeholder="Shorten a link here..."
      bind:value
      oninput={handleInput}
      aria-invalid={invalid ? 'true' : undefined}
      aria-describedby="url-error"
      class="h-12 w-full rounded-[0.3125rem] border-[3px] border-transparent bg-white px-4 text-base text-gray-900 placeholder:text-gray-500 aria-invalid:border-red-400 aria-invalid:placeholder:text-red-400/60 md:h-16 md:rounded-[0.625rem] md:px-7 md:text-xl"
    />
    <p
      id="url-error"
      role="alert"
      class="mt-1 text-xs text-red-400 italic empty:hidden md:absolute md:top-full md:left-0 md:mt-2 md:text-base"
    >{error ?? ''}</p>
  </div>

  <button
    type="submit"
    disabled={pending}
    aria-busy={pending}
    class="btn mt-4 h-12 w-full rounded-[0.3125rem] text-lg disabled:cursor-wait disabled:opacity-70 md:mt-0 md:h-16 md:w-[11.75rem] md:shrink-0 md:rounded-[0.625rem] md:text-xl"
  >
    {pending ? 'Shortening…' : 'Shorten It!'}
  </button>
</form>
