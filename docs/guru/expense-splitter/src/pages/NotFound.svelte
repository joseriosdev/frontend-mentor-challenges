<script lang="ts">
  import SiteHeader from '../components/shell/SiteHeader.svelte';
  import Button from '../components/ui/Button.svelte';
  import { toHash } from '../lib/routes';
  import { session } from '../lib/stores/session.svelte';

  const home = $derived(
    session.current.status === 'guest'
      ? { href: toHash({ page: 'groups' }), label: 'Back to your groups' }
      : { href: toHash({ page: 'landing' }), label: 'Go to the home page' },
  );
</script>

<svelte:head><title>Page not found · Expense Splitter</title></svelte:head>

<SiteHeader />

<main id="main" tabindex="-1" class="mx-auto w-full max-w-content px-4 py-20 text-center">
  <h1 tabindex="-1" class="text-2xl font-extrabold">Page not found</h1>
  <p class="mt-2 mb-6 text-text-secondary">This address doesn't match any page. The link may be old or mistyped.</p>
  <Button variant="primary" href={home.href}>{home.label}</Button>
</main>
