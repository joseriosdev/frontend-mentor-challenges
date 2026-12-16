import { useEffect, useRef } from 'react';
import type { Phase } from '../lib/game';
import type { Choice, Outcome } from '../lib/rules';
import Chip from './Chip';
import { CHIP_SIZE } from './chipStyles';

interface RoundProps {
  phase: Exclude<Phase, 'pick'>;
  player: Choice;
  house: Choice;
  outcome: Outcome | null;
  onPlayAgain: () => void;
}

const RESULT_TEXT: Record<Outcome, string> = { win: 'You win', lose: 'You lose', draw: 'Draw' };

const COLUMN = 'flex flex-col items-center gap-5 md:gap-14';
// order-last under the chip on mobile, above it from md
const LABEL = 'order-last text-center text-[0.9375rem] font-bold tracking-[0.12em] uppercase md:order-first md:text-2xl';

export default function Round({ phase, player, house, outcome, onPlayAgain }: RoundProps) {
  const roundRef = useRef<HTMLDivElement>(null);
  const playAgainRef = useRef<HTMLButtonElement>(null);
  const showResult = phase === 'result' && outcome !== null;

  // On pick, the focused chip disappears: move focus to the round so keyboard users aren't sent back to <body>
  useEffect(() => {
    roundRef.current?.focus();
  }, []);

  // When the result shows, the next useful action is Play again
  useEffect(() => {
    if (showResult) playAgainRef.current?.focus();
  }, [showResult]);

  return (
    <div
      ref={roundRef}
      tabIndex={-1}
      // isolate: the winner's glow (z-index -1) paints behind the labels and the result, never over them
      // Mobile gap: as wide as fits with "The house picked" on one line (31px at 375), 8px at 320
      className={`isolate mx-auto mt-12 grid w-fit grid-cols-[repeat(2,minmax(0,auto))] gap-x-[clamp(0.5rem,100vw_-_21.5rem,2.25rem)] [grid-template-areas:'you_house'_'result_result'] focus:outline-none md:mt-6 md:gap-x-18 lg:grid-cols-[auto_auto_auto] lg:[grid-template-areas:'you_result_house'] motion-safe:lg:transition-[column-gap] motion-safe:lg:duration-500 ${
        showResult ? 'lg:gap-x-16' : 'lg:gap-x-9'
      } ${CHIP_SIZE.round}`}
    >
      <div className={`${COLUMN} [grid-area:you]`}>
        <p className={LABEL}>You picked</p>
        <Chip choice={player} size="round" winner={outcome === 'win'} />
      </div>

      <div className={`${COLUMN} [grid-area:house]`}>
        <p className={LABEL}>The house picked</p>
        {phase === 'waiting' ? (
          // The empty slot keeps the column's size while the house "thinks"
          <div className="grid size-(--chip) place-items-center">
            <div aria-hidden className="size-[77%] rounded-full bg-black/10" />
          </div>
        ) : (
          <div className="motion-safe:animate-enter">
            <Chip choice={house} size="round" winner={outcome === 'lose'} />
          </div>
        )}
      </div>

      {showResult && (
        <div className="mt-16 flex flex-col items-center gap-4 [grid-area:result] motion-safe:animate-fade-in lg:mt-0 lg:self-center">
          <p className="text-[3.5rem] leading-none font-bold whitespace-nowrap uppercase">{RESULT_TEXT[outcome]}</p>
          <button
            ref={playAgainRef}
            type="button"
            onClick={onPlayAgain}
            className="h-12 w-[13.75rem] cursor-pointer rounded-lg bg-white text-base font-semibold tracking-[0.16em] text-navy-900 uppercase transition-[color,scale] hover:text-red-600 active:scale-95"
          >
            Play again
          </button>
        </div>
      )}
    </div>
  );
}
