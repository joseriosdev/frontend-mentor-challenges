import logo from '../assets/images/logo.svg';
import logoBonus from '../assets/images/logo-bonus.svg';
import type { Mode } from '../lib/rules';

interface HeaderProps {
  mode: Mode;
  score: number;
}

const GAME_NAME: Record<Mode, string> = {
  original: 'Rock, Paper, Scissors',
  bonus: 'Rock, Paper, Scissors, Lizard, Spock',
};

export default function Header({ mode, score }: HeaderProps) {
  return (
    <header className="mx-auto mt-8 flex w-full max-w-[43.75rem] items-center justify-between rounded-[6px] border-[3px] border-gray-600 py-[9px] pr-[9px] pl-[21px] md:mt-12 md:rounded-[15px] md:py-[15px] md:pr-[21px] md:pl-[29px]">
      <h1>
        {/* Height, not width: the two logos have different aspect ratios but the header keeps one height */}
        <img
          src={mode === 'bonus' ? logoBonus : logo}
          alt={GAME_NAME[mode]}
          className="h-12 w-auto md:h-[6.1875rem]"
        />
      </h1>
      <div className="flex h-[4.5rem] w-20 flex-col items-center justify-center rounded-[4px] bg-linear-to-b from-white to-[hsl(0_0%_95%)] shadow-[0_3px_3px_hsl(0_0%_0%/0.2)] md:h-[7.125rem] md:w-[9.375rem] md:rounded-lg">
        {/* One paragraph, so screen readers read "Score 0" together (aria-labelledby on a <p> is ignored:
            ARIA doesn't allow naming generic elements) */}
        <p className="flex flex-col items-center">
          <span className="text-[0.625rem] font-semibold tracking-[0.16em] text-blue-700 uppercase md:text-base">
            Score
          </span>{' '}
          {/* key: a new element on every change, so the pop animation replays */}
          <span
            key={score}
            className="text-[2.5rem] leading-none font-bold text-navy-900 motion-safe:animate-pop md:text-[4rem]"
          >
            {score}
          </span>
        </p>
      </div>
    </header>
  );
}
