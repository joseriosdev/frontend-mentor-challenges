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
  const member = $derived(content.crew.find((entry) => entry.slug === tab)!);
</script>

<section
  aria-labelledby="crew-title"
  class="page flex h-full flex-col pt-6 md:pt-10 lg:grid lg:grid-cols-[1fr_auto] lg:grid-rows-[auto_1fr] lg:gap-x-8 lg:pt-12"
>
  <div class="lg:col-span-2">
    <PageTitle id="crew-title" number="02" text="Meet your crew" />
  </div>

  <div class="mt-6 flex flex-col items-center text-center md:mt-14 lg:mt-0 lg:items-start lg:pb-12 lg:text-left">
    <div role="tabpanel" id="crew-panel" aria-labelledby="crew-tab-{tab}" tabindex="0" class="lg:my-auto">
      {#key tab}
        <div in:fade={motion(200)}>
          <p class="type-heading-3 text-white/50">{member.role}</p>
          <h2 class="type-heading-2 mt-2 md:mt-4">{member.name}</h2>
          <p class="type-body mx-auto mt-6 max-w-[32rem] text-blue-300 lg:mx-0 lg:max-w-[33rem]">{member.bio}</p>
        </div>
      {/key}
    </div>

    <TabList
      label="Crew members"
      idPrefix="crew"
      items={content.crew}
      selected={tab}
      onselect={(slug) => router.go({ page: 'crew', tab: slug }, { replace: true })}
      class="mt-6 flex gap-4 md:mt-10 lg:mt-0 lg:gap-10"
      tabClass="relative size-2.5 rounded-full bg-white/17 after:absolute after:-inset-2 hover:bg-white/50 aria-selected:bg-white motion-safe:transition-colors lg:size-3.75"
    >
      {#snippet tabContent({ item: crewMember })}
        <!-- The dot has no visible text: this is the tab's accessible name -->
        <span class="sr-only">{crewMember.name}, {crewMember.role}</span>
      {/snippet}
    </TabList>
  </div>

  {#key tab}
    <picture in:fade={motion(300)} class="mx-auto mt-8 flex justify-center md:mt-10 lg:relative lg:mx-0 lg:mt-0 lg:h-full lg:max-h-[42rem] lg:w-[min(40vw,33rem)] lg:self-end">
      <source srcset={member.images.webp} type="image/webp" />
      <!-- Content image: it shows the person; the bottom fades into the background -->
      <img
        src={member.images.png}
        alt={member.name}
        class="h-80 w-auto [mask-image:linear-gradient(black_80%,transparent)] md:h-[30rem] lg:absolute lg:inset-0 lg:size-full lg:object-contain lg:object-bottom"
      />
    </picture>
  {/key}
</section>
