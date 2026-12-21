<script lang="ts">
  import { toHash } from '../../lib/routes';
  import Logo from '../ui/Logo.svelte';
  import GroupNav from './GroupNav.svelte';
  import ThemeSwitch from './ThemeSwitch.svelte';
</script>

<!-- The same content in the permanent sidebar (from lg) and in the drawer (below lg) -->
<div class="flex h-full flex-col gap-6 overflow-y-auto p-3">
  <a href={toHash({ page: 'groups' })} class="flex min-h-11 items-center rounded-md px-2">
    <Logo />
  </a>

  <GroupNav />

  <div class="mt-auto space-y-3 border-t border-border pt-4">
    <div class="flex items-center justify-between gap-3 px-2">
      <span class="text-sm text-text-secondary" aria-hidden="true">Theme</span>
      <ThemeSwitch />
    </div>
    <p class="px-2 text-sm text-text-tertiary">Exploring as a guest</p>
  </div>
</div>
