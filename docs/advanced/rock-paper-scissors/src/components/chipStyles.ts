import lizardIcon from '../assets/images/icon-lizard.svg';
import paperIcon from '../assets/images/icon-paper.svg';
import rockIcon from '../assets/images/icon-rock.svg';
import scissorsIcon from '../assets/images/icon-scissors.svg';
import spockIcon from '../assets/images/icon-spock.svg';
import type { Choice } from '../lib/rules';

// Every class string is written out in full: Tailwind only generates classes it finds in the source,
// so `from-${color}-500` built at runtime would produce nothing.

export const CHIP_STYLES: Record<Choice, { label: string; icon: string; ring: string }> = {
  scissors: {
    label: 'Scissors',
    icon: scissorsIcon,
    ring: 'from-[hsl(40_84%_53%)] to-gold-500 [--shade:var(--color-gold-600)]',
  },
  paper: {
    label: 'Paper',
    icon: paperIcon,
    ring: 'from-[hsl(230_89%_65%)] to-blue-500 [--shade:var(--color-blue-700)]',
  },
  rock: {
    label: 'Rock',
    icon: rockIcon,
    ring: 'from-[hsl(349_70%_56%)] to-red-600 [--shade:var(--color-red-800)]',
  },
  lizard: {
    label: 'Lizard',
    icon: lizardIcon,
    ring: 'from-[hsl(261_72%_63%)] to-purple-600 [--shade:var(--color-purple-700)]',
  },
  spock: {
    label: 'Spock',
    icon: spockIcon,
    ring: 'from-[hsl(189_58%_57%)] to-cyan-400 [--shade:var(--color-cyan-500)]',
  },
};

export type ChipSize = 'board-3' | 'board-5' | 'round';

/** The chip's outer diameter per breakpoint. Everything inside the chip is derived from --chip. */
export const CHIP_SIZE: Record<ChipSize, string> = {
  'board-3': '[--chip:8.125rem] md:[--chip:12.375rem]', // 130px → 198px
  'board-5': '[--chip:6rem] md:[--chip:9.0625rem]', // 96px → 145px
  round: '[--chip:min(8.125rem,38vw)] md:[--chip:13.125rem] lg:[--chip:18.3125rem]', // 130 → 210 → 293px
};
