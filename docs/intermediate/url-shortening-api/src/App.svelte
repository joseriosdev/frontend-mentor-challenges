<script lang="ts">
  import Header from './components/Header.svelte';
  import Hero from './components/Hero.svelte';
  import LinkList from './components/LinkList.svelte';
  import ShortenForm from './components/ShortenForm.svelte';
  import { linkHistory } from './lib/links.svelte';
</script>

<!-- overflow-x-clip: the hero illustration bleeds past the right edge without causing a horizontal scroll -->
<div id="top" class="overflow-x-clip">
  <Header />
  <main>
    <Hero />

    <!-- flow-root stops the form's negative top margin from collapsing through the section
         (which would move the gray background up with it) -->
    <section aria-label="Shorten a link" class="flow-root bg-gray-50 pb-20">
      <div class="page">
        <ShortenForm onshorten={(link) => linkHistory.add(link)} />
        <LinkList links={linkHistory.items} />
      </div>
    </section>
  </main>
</div>
