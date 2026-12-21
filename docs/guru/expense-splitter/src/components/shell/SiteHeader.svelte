<script lang="ts">
  import { toHash } from '../../lib/routes';
  import Logo from '../ui/Logo.svelte';
  import ThemeSwitch from './ThemeSwitch.svelte';
</script>

<header class="mx-auto flex w-full max-w-page flex-wrap items-center justify-between gap-3 px-4 py-4 md:px-6">
  <a href={toHash({ page: 'landing' })} class="flex min-h-11 items-center rounded-md"><Logo /></a>
  <ThemeSwitch />
</header>
