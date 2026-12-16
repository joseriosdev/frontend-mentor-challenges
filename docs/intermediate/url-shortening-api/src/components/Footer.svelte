<script lang="ts">
  import IconFacebook from './icons/IconFacebook.svelte';
  import IconInstagram from './icons/IconInstagram.svelte';
  import IconPinterest from './icons/IconPinterest.svelte';
  import IconTwitter from './icons/IconTwitter.svelte';
  import Logo from './Logo.svelte';

  const groups = [
    { id: 'footer-features', title: 'Features', links: ['Link Shortening', 'Branded Links', 'Analytics'] },
    { id: 'footer-resources', title: 'Resources', links: ['Blog', 'Developers', 'Support'] },
    { id: 'footer-company', title: 'Company', links: ['About', 'Our Team', 'Careers', 'Contact'] },
  ];

  const socials = [
    { label: 'Facebook', Icon: IconFacebook },
    { label: 'Twitter', Icon: IconTwitter },
    { label: 'Pinterest', Icon: IconPinterest },
    { label: 'Instagram', Icon: IconInstagram },
  ];
</script>

<footer class="focus-light bg-gray-950 pt-14 pb-12 text-white lg:pt-17">
  <div
    class="page flex flex-col items-center gap-12 text-center lg:grid lg:grid-cols-[1fr_11.875rem_11.875rem_11.25rem_auto] lg:items-start lg:gap-0 lg:text-left"
  >
    <a href="#top" class="text-white">
      <Logo />
      <span class="sr-only">Shortly home</span>
    </a>

    {#each groups as group (group.id)}
      <nav aria-labelledby={group.id}>
        <h2 id={group.id} class="text-base font-bold">{group.title}</h2>
        <ul class="mt-5 grid gap-2.5 lg:mt-6">
          {#each group.links as link (link)}
            <li>
              <a href="#top" class="text-[0.9375rem] text-gray-400 motion-safe:transition-colors hover:text-blue-400">{link}</a>
            </li>
          {/each}
        </ul>
      </nav>
    {/each}

    <ul aria-label="Social media" class="flex items-center gap-6">
      {#each socials as { label, Icon } (label)}
        <li>
          <a href="#top" aria-label={label} class="block text-white motion-safe:transition-colors hover:text-blue-400">
            <Icon />
          </a>
        </li>
      {/each}
    </ul>
  </div>

  <p class="page mt-14 text-center text-xs text-gray-500 lg:mt-16">
    Challenge by <a
      href="https://www.frontendmentor.io?ref=challenge"
      target="_blank"
      rel="noopener noreferrer"
      class="text-gray-400 hover:text-blue-400">Frontend Mentor</a
    >. Coded by <a href="https://joseriosdev.github.io/" class="text-gray-400 hover:text-blue-400">joseriosdev</a>
    |
    <a href="https://www.biblegateway.com/passage/?search=Matthew%2010%3A38&amp;version=ESV" target="_blank" rel="noopener noreferrer" class="text-gray-400 hover:text-blue-400 verse">Matthew 10:38<span class="verse-tip">“And whoever does not take his cross and follow me is not worthy of me.”</span></a>
  </p>
</footer>
