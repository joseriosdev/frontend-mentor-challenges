<script lang="ts">
  import type { Member } from '../../lib/domain/types';

  interface Props {
    member: Pick<Member, 'name' | 'color'>;
    size?: 'sm' | 'md';
    class?: string;
  }
  let { member, size = 'md', class: className }: Props = $props();

  const initials = $derived(
    member.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word.charAt(0).toUpperCase())
      .join(''),
  );
</script>

<!-- Decorative: the name is always written next to it -->
<span
  aria-hidden="true"
  style:background-color={member.color}
  class={[
    'inline-grid shrink-0 place-items-center rounded-full font-mono font-semibold text-avatar-text',
    size === 'sm' ? 'size-5 text-[0.5rem]' : 'size-7 text-[0.625rem]',
    className,
  ]}>{initials}</span
>
