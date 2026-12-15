<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity';
  import { fade } from 'svelte/transition';
  import PageTitle from '../components/PageTitle.svelte';
  import TabList from '../components/TabList.svelte';
  import { content } from '../lib/content';
  import { motion } from '../lib/motion';
  import { router } from '../lib/router.svelte';

  type Props = { tab: string };
  let { tab }: Props = $props();

  // parseRoute guarantees a valid slug, so find() always succeeds
  const item = $derived(content.technology.find((entry) => entry.slug === tab)!);

  // Only for aria-orientation: the layout itself switches in CSS
  const desktop = new MediaQuery('min-width: 64rem');
</script>

<section aria-labelledby="technology-title" class="page flex h-full flex-col pt-6 pb-12 md:pt-10 lg:pt-12 lg:pb-8">
  <PageTitle id="technology-title" number="03" text="Space launch 101" />

  <div class="mt-16 grid justify-items-center gap-8 md:mt-14 md:gap-14 lg:my-auto lg:grid-cols-[auto_1fr_auto] lg:items-center lg:gap-10 xl:gap-16">
    {#key tab}
      <!-- Art direction: landscape crop below lg, portrait from lg. The browser downloads only one. -->
      <picture
        in:fade={motion(300)}
        class="-mx-6 block w-[calc(100%+3rem)] md:-mx-10 md:w-[calc(100%+5rem)] lg:order-last lg:mx-0 lg:mr-[calc(-1*max(2.5rem,(100vw_-_69.375rem)/2))] lg:w-[min(40vw,38rem)]"
      >
        <source media="(min-width: 64rem)" srcset={item.images.portrait} width="515" height="527" />
        <img
          src={item.images.landscape}
          alt={item.name}
          width="768"
          height="310"
          class="h-64 w-full object-cover md:h-[22rem] lg:h-auto"
        />
      </picture>
    {/key}

    <TabList
      label="Technologies"
      idPrefix="technology"
      items={content.technology}
      selected={tab}
      orientation={desktop.current ? 'vertical' : 'horizontal'}
      onselect={(slug) => router.go({ page: 'technology', tab: slug }, { replace: true })}
      class="flex gap-4 lg:flex-col lg:gap-8"
      tabClass="type-heading-3 grid size-10 place-items-center rounded-full border border-white/25 hover:border-white aria-selected:border-white aria-selected:bg-white aria-selected:text-blue-900 motion-safe:transition-colors md:size-14 lg:size-20"
    >
      {#snippet tabContent({ item: technology, index })}
        <!-- The visible number stays in the name; the hidden text says what it is -->
        <span aria-hidden="true">{index + 1}</span>
        <span class="sr-only">{index + 1}: {technology.name}</span>
      {/snippet}
    </TabList>

    <div role="tabpanel" id="technology-panel" aria-labelledby="technology-tab-{tab}" tabindex="0" class="text-center lg:text-left">
      {#key tab}
        <div in:fade={motion(200)}>
          <p class="type-heading-3 text-white/50">The terminology…</p>
          <h2 class="type-heading-2 mt-2 md:mt-4">{item.name}</h2>
          <p class="type-body mx-auto mt-4 max-w-[32rem] text-blue-300 lg:mx-0 lg:max-w-[30rem]">{item.description}</p>
        </div>
      {/key}
    </div>
  </div>
</section>
