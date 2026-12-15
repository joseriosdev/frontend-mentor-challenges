import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';
import styles from './Drawer.module.scss';

interface DrawerProps {
  id: string;
  label: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}

/**
 * A side drawer on the native <dialog>. showModal() gives us, for free: the
 * backdrop, a focus trap, the rest of the page made inert, Escape to close,
 * and focus returned to the element that opened it (the menu button).
 *
 * React owns `open`; the effect syncs the element to it. The dialog's own
 * close event (Escape) reports back through onClose, so both stay in step.
 */
export function Drawer({ id, label, open, onClose, children }: DrawerProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // A click on the backdrop targets the <dialog> itself (its content fills the
  // box, so a click inside lands on a child). Keyboard users have Escape.
  function closeOnBackdrop(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) onClose();
  }

  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- backdrop click; Escape is the keyboard equivalent
    <dialog ref={ref} id={id} aria-label={label} className={styles.drawer} onClose={onClose} onClick={closeOnBackdrop}>
      <div className={styles.panel}>{children}</div>
    </dialog>
  );
}
