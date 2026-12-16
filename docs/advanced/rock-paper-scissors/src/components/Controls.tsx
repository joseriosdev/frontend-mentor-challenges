import type { Mode } from '../lib/rules';

interface ControlsProps {
  mode: Mode;
  /** The switch only works between rounds. */
  canSwitch: boolean;
  onToggleMode: () => void;
  onOpenRules: () => void;
}

const OUTLINE_BUTTON =
  'flex h-10 w-32 cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/80 text-base font-semibold tracking-[0.16em] uppercase transition-colors enabled:hover:bg-white enabled:hover:text-navy-900';

export default function Controls({ mode, canSwitch, onToggleMode, onOpenRules }: ControlsProps) {
  return (
    <div className="flex justify-center gap-4 py-8 lg:justify-between">
      <button
        type="button"
        role="switch"
        aria-checked={mode === 'bonus'}
        disabled={!canSwitch}
        onClick={onToggleMode}
        className={`group ${OUTLINE_BUTTON} disabled:cursor-not-allowed disabled:opacity-50`}
      >
        {/* The dot shows the state; aria-checked drives it, so look and semantics can't disagree */}
        <span aria-hidden className="size-2.5 rounded-full border-2 border-current group-aria-checked:bg-current" />
        Bonus
      </button>
      <button type="button" aria-haspopup="dialog" onClick={onOpenRules} className={OUTLINE_BUTTON}>
        Rules
      </button>
    </div>
  );
}
