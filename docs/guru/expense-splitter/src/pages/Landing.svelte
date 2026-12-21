<script lang="ts">
  import SiteHeader from '../components/shell/SiteHeader.svelte';
  import Button from '../components/ui/Button.svelte';
  import { toHash } from '../lib/routes';
</script>

<svelte:head><title>Expense Splitter: split expenses, settle up, stay friends</title></svelte:head>

<SiteHeader />

<main id="main" tabindex="-1" class="mx-auto w-full max-w-page px-4 py-16 md:px-6">
  <h1 tabindex="-1" class="text-3xl font-extrabold">Split expenses. Settle up. Stay friends.</h1>
  <Button class="mt-8" variant="primary" href={toHash({ page: 'guest' })}>Try as guest</Button>
</main>
