import { useEffect, useRef, type MouseEvent } from 'react';
import rulesOriginal from '../assets/images/image-rules.svg';
import rulesBonus from '../assets/images/image-rules-bonus.svg';
import type { Mode } from '../lib/rules';

interface RulesDialogProps {
  open: boolean;
  mode: Mode;
  onClose: () => void;
}

const RULES_IMAGE: Record<Mode, string> = { original: rulesOriginal, bonus: rulesBonus };

const RULES_ALT: Record<Mode, string> = {
  original: 'Paper beats rock, rock beats scissors, scissors beats paper.',
  bonus:
    'Scissors beats paper and lizard. Paper beats rock and Spock. Rock beats lizard and scissors. ' +
    'Lizard beats Spock and paper. Spock beats scissors and rock.',
};

export default function RulesDialog({ open, mode, onClose }: RulesDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // React state says whether it should be open; the effect syncs the native dialog to it.
  // showModal() gives the focus trap, Escape, the backdrop, an inert page and focus return for free.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // The dialog has no padding (the inner wrapper does), so a click whose target is the <dialog>
  // itself can only be on the backdrop
  function closeOnBackdrop(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) event.currentTarget.close();
  }

  return (
    // Every way of closing (X, Escape, backdrop) ends in the native close event → onClose
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- the backdrop click is a mouse shortcut; Escape and the close button are the keyboard ways
    <dialog
      ref={dialogRef}
      aria-labelledby="rules-title"
      onClose={onClose}
      onClick={closeOnBackdrop}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-white p-0 backdrop:bg-black/50 md:m-auto md:h-fit md:w-[25rem] md:rounded-lg motion-safe:transition-[opacity,scale] motion-safe:duration-200 motion-safe:starting:open:scale-95 motion-safe:starting:open:opacity-0"
    >
      <div className="flex h-full flex-col items-center justify-between py-24 md:grid md:grid-cols-[1fr_auto] md:items-center md:gap-y-12 md:p-8">
        <h2 id="rules-title" className="text-[2rem] leading-none font-bold text-navy-900 uppercase">
          Rules
        </h2>
        <img
          src={RULES_IMAGE[mode]}
          alt={RULES_ALT[mode]}
          className="max-w-full md:col-span-2 md:justify-self-center"
        />
        {/* Last in the DOM (bottom on mobile); placed top-right from md.
            It gets focus on open because showModal() focuses the dialog's first focusable element. */}
        <button
          type="button"
          aria-label="Close rules"
          onClick={() => dialogRef.current?.close()}
          className="grid size-10 cursor-pointer place-items-center text-navy-900/25 transition-colors hover:text-navy-900 focus-visible:outline-navy-900 md:col-start-2 md:row-start-1 md:-mr-2.5"
        >
          {/* Inlined (not the starter's <img>): its opacity is baked into the file, so CSS couldn't darken it on hover */}
          <svg aria-hidden width="20" height="20" viewBox="0 0 20 20">
            <path
              fill="currentColor"
              fillRule="evenodd"
              d="M16.97 0l2.122 2.121-7.425 7.425 7.425 7.425-2.121 2.12-7.425-7.424-7.425 7.425L0 16.97l7.425-7.425L0 2.121 2.121 0l7.425 7.425L16.971 0z"
            />
          </svg>
        </button>
      </div>
    </dialog>
  );
}
