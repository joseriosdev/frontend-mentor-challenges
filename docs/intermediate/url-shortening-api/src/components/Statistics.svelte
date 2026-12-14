<script lang="ts">
  import brandRecognition from '../assets/images/icon-brand-recognition.svg';
  import detailedRecords from '../assets/images/icon-detailed-records.svg';
  import fullyCustomizable from '../assets/images/icon-fully-customizable.svg';
  import FeatureCard from './FeatureCard.svelte';

  const features = [
    {
      icon: brandRecognition,
      title: 'Brand Recognition',
      text: 'Boost your brand recognition with each click. Generic links don’t mean a thing. Branded links help instil confidence in your content.',
    },
    {
      icon: detailedRecords,
      title: 'Detailed Records',
      text: 'Gain insights into who is clicking your links. Knowing when and where people engage with your content helps inform better decisions.',
    },
    {
      icon: fullyCustomizable,
      title: 'Fully Customizable',
      text: 'Improve brand awareness and content discoverability through customizable links, supercharging audience engagement.',
    },
  ];

  // Desktop stagger: each card starts 44px lower than the previous one
  const offsets = ['', 'lg:mt-11', 'lg:mt-22'];
</script>

<section aria-labelledby="stats-title" class="page pt-22 pb-20 lg:pt-30 lg:pb-30">
  <div class="mx-auto max-w-[33.75rem] text-center">
    <h2 id="stats-title" class="text-[1.75rem] font-bold lg:text-[2.5rem]">Advanced Statistics</h2>
    <p class="mt-4 text-base leading-[1.75] text-gray-500 lg:mt-3 lg:text-lg">
      Track how your links are performing across the web with our advanced statistics dashboard.
    </p>
  </div>

  <!-- The cyan connector is the list's ::before, painted behind the cards (isolate + -z-10):
       a vertical bar on mobile, a horizontal one on desktop -->
  <ul
    class="relative isolate mt-24 grid gap-23 before:absolute before:inset-y-0 before:left-1/2 before:-z-10 before:w-2 before:-translate-x-1/2 before:bg-blue-400 lg:mt-26 lg:grid-cols-3 lg:items-start lg:gap-7.5 lg:before:inset-x-0 lg:before:inset-y-auto lg:before:top-[45%] lg:before:h-2 lg:before:w-auto lg:before:translate-x-0"
  >
    {#each features as feature, i (feature.title)}
      <li class={offsets[i]}>
        <FeatureCard {...feature} />
      </li>
    {/each}
  </ul>
</section>
