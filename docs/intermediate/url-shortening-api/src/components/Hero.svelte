<script lang="ts">
  import illustration from '../assets/images/illustration-working.svg';
</script>

<section
  aria-labelledby="hero-title"
  class="page grid grid-cols-[minmax(0,1fr)] pt-6 pb-40 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:pt-19 lg:pb-38"
>
  <div class="mt-9 text-center lg:mt-0 lg:text-left">
    <h1
      id="hero-title"
      class="text-[2.625rem] leading-[1.15] font-bold tracking-tight lg:text-[clamp(3.5rem,5.55vw,5rem)] lg:tracking-[-0.03em]"
    >
      More than just shorter links
    </h1>
    <p class="mt-4 leading-[1.7] text-gray-500 md:mx-auto md:max-w-[33rem] lg:mx-0 lg:mt-1 lg:text-[1.375rem]">
      Build your brand’s recognition and get detailed insights on how your links are performing.
    </p>
    <a href="#top" class="btn mt-8 rounded-full px-10 py-3.5 text-lg lg:mt-10 lg:text-xl">Get Started</a>
  </div>

  <!-- After the text in the DOM (reading order), shown first on mobile with order-first -->
  <img
    src={illustration}
    alt=""
    width="733"
    height="482"
    class="order-first h-auto w-[min(122vw,40rem)] max-w-none lg:order-none lg:hero-bleed lg:w-[51vw] lg:max-w-[45.8rem]"
  />
</section>
