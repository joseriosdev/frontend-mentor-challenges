import type { Choice } from '../lib/rules';
import { CHIP_SIZE, CHIP_STYLES, type ChipSize } from './chipStyles';

interface ChipProps {
  choice: Choice;
  size: ChipSize;
  /** When given, the chip is a button; otherwise a static figure. */
  onClick?: () => void;
  winner?: boolean;
}

export default function Chip({ choice, size, onClick, winner = false }: ChipProps) {
  const { label, icon, ring } = CHIP_STYLES[choice];
  const ringClasses = `chip-ring grid size-(--chip) place-items-center rounded-full bg-linear-to-b ${ring} ${CHIP_SIZE[size]} ${
    winner ? 'winner-glow' : ''
  }`;

  const face = (
    <span className="grid size-[76%] place-items-center rounded-full bg-linear-to-b from-[hsl(0_0%_88%)] to-[hsl(0_0%_95%)] shadow-[inset_0_calc(var(--chip)*0.045)_0_hsl(229_25%_81%)]">
      <img src={icon} alt="" className="h-[calc(var(--chip)*0.3)] w-auto" />
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        aria-label={label}
        onClick={onClick}
        className={`${ringClasses} cursor-pointer transition-[box-shadow,translate,scale] duration-200 hover:[--halo:calc(var(--chip)*0.1)] active:scale-95 motion-safe:hover:-translate-y-0.5`}
      >
        {face}
      </button>
    );
  }

  return (
    <div role="img" aria-label={label} className={ringClasses}>
      {face}
    </div>
  );
}
