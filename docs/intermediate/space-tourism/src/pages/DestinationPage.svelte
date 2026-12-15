<script lang="ts">
  import PageTitle from '../components/PageTitle.svelte';

  type Props = { tab: string };
  let { tab }: Props = $props();
</script>

<section aria-labelledby="destination-title" class="page pt-6 md:pt-10 lg:pt-12" data-tab={tab}>
  <PageTitle id="destination-title" number="01" text="Pick your destination" />
</section>
