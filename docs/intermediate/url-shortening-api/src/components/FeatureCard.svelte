<script lang="ts">
  let { icon, title, text }: { icon: string; title: string; text: string } = $props();
</script>

<article class="relative rounded-[0.3125rem] bg-white px-8 pt-20 pb-10 text-center lg:pt-19 lg:text-left">
  <!-- The icon circle sits half above the card -->
  <div
    class="absolute -top-11 left-1/2 grid size-22 -translate-x-1/2 place-items-center rounded-full bg-purple-950 lg:left-8 lg:translate-x-0"
  >
    <img src={icon} alt="" />
  </div>
  <h3 class="text-[1.375rem] font-bold">{title}</h3>
  <p class="mt-3 text-[0.9375rem] leading-[1.75] text-gray-500 md:mx-auto md:max-w-[28rem] lg:mt-5 lg:max-w-none">{text}</p>
</article>
