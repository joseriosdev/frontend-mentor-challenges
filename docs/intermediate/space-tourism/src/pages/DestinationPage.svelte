<script lang="ts">
  import { fade } from 'svelte/transition';
  import PageTitle from '../components/PageTitle.svelte';
  import TabList from '../components/TabList.svelte';
  import { content } from '../lib/content';
  import { motion } from '../lib/motion';
  import { router } from '../lib/router.svelte';

  type Props = { tab: string };
  let { tab }: Props = $props();

  // parseRoute guarantees a valid slug, so find() always succeeds
  const item = $derived(content.destinations.find((entry) => entry.slug === tab)!);
</script>

<section aria-labelledby="destination-title" class="page pt-6 pb-14 md:pt-10 lg:pt-12 lg:pb-12">
  <PageTitle id="destination-title" number="01" text="Pick your destination" />

  <div class="mt-6 grid justify-items-center gap-6 md:mt-14 md:gap-14 lg:mt-24 lg:grid-cols-2 lg:items-center lg:gap-8">
    {#key tab}
      <picture in:fade={motion(300)}>
        <source srcset={item.images.webp} type="image/webp" />
        <!-- Decorative: the planet's name is the heading right next to it -->
        <img src={item.images.png} alt="" width="445" height="445" class="size-37.5 md:size-75 lg:size-120" />
      </picture>
    {/key}

    <div class="flex w-full flex-col items-center text-center md:max-w-[32rem] lg:max-w-[27.8rem] lg:items-start lg:justify-self-end lg:text-left">
      <TabList
        label="Destinations"
        idPrefix="destination"
        items={content.destinations}
        selected={tab}
        onselect={(slug) => router.go({ page: 'destination', tab: slug }, { replace: true })}
        class="flex gap-8"
        tabClass="border-b-[3px] border-transparent pb-3 font-condensed text-sm tracking-[0.15em] text-blue-300 uppercase hover:border-white/50 aria-selected:border-white aria-selected:text-white motion-safe:transition-colors md:text-base"
      >
        {#snippet tabContent({ item: destination })}
          {destination.name}
        {/snippet}
      </TabList>

      <div role="tabpanel" id="destination-panel" aria-labelledby="destination-tab-{tab}" tabindex="0" class="mt-6 w-full md:mt-8 lg:mt-10">
        {#key tab}
          <div in:fade={motion(200)}>
            <h2 class="type-heading-1">{item.name}</h2>
            <p class="type-body mt-1 text-blue-300 md:mt-2">{item.description}</p>

            <dl class="mt-6 grid gap-6 border-t border-white/25 pt-6 md:mt-12 md:grid-cols-2">
              <div class="grid gap-3">
                <dt class="type-label text-blue-300">Avg. distance</dt>
                <dd class="type-stat">{item.distance}</dd>
              </div>
              <div class="grid gap-3">
                <dt class="type-label text-blue-300">Est. travel time</dt>
                <dd class="type-stat">{item.travel}</dd>
              </div>
            </dl>
          </div>
        {/key}
      </div>
    </div>
  </div>
</section>
