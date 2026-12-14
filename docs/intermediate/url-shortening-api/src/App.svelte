<script lang="ts">
  import Header from './components/Header.svelte';
  import Hero from './components/Hero.svelte';
</script>

<!-- overflow-x-clip: the hero illustration bleeds past the right edge without causing a horizontal scroll -->
<div id="top" class="overflow-x-clip">
  <Header />
  <main>
    <Hero />
  </main>
</div>
