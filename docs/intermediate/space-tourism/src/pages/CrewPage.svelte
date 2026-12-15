<script lang="ts">
  import PageTitle from '../components/PageTitle.svelte';

  type Props = { tab: string };
  let { tab }: Props = $props();
</script>

<section aria-labelledby="crew-title" class="page pt-6 md:pt-10 lg:pt-12" data-tab={tab}>
  <PageTitle id="crew-title" number="02" text="Meet your crew" />
</section>
