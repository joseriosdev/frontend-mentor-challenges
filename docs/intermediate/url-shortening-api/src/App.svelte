<script lang="ts">
  import BoostCta from './components/BoostCta.svelte';
  import Footer from './components/Footer.svelte';
  import Header from './components/Header.svelte';
  import Hero from './components/Hero.svelte';
  import LinkList from './components/LinkList.svelte';
  import ShortenForm from './components/ShortenForm.svelte';
  import Statistics from './components/Statistics.svelte';
  import { linkHistory } from './lib/links.svelte';
</script>

<!-- overflow-x-clip: the hero illustration bleeds past the right edge without causing a horizontal scroll -->
<div id="top" class="overflow-x-clip">
  <Header />
  <main>
    <Hero />

    <!-- One gray background behind the shorten box, the results and the statistics.
         flow-root stops the form's negative top margin from collapsing through this wrapper
         (which would move the gray background up with it). -->
    <div class="flow-root bg-gray-50">
      <section aria-label="Shorten a link" class="page">
        <ShortenForm onshorten={(link) => linkHistory.add(link)} />
        <LinkList links={linkHistory.items} />
      </section>
      <Statistics />
    </div>

    <BoostCta />
  </main>
  <Footer />
</div>
