import { useEffect, useId, useRef, type ReactNode } from 'react';
import styles from './ConfirmDialog.module.scss';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  /** The consequence, in plain words */
  children: ReactNode;
  /** Extra controls inside the form (e.g. "Move its feeds to") */
  fields?: ReactNode;
  confirmLabel: string;
  /** Called after the dialog closed: true when the user confirmed */
  onClose: (confirmed: boolean) => void;
}

/**
 * "Are you sure?" on the native <dialog> + showModal(): the browser traps
 * focus, makes the page inert, closes on Escape and returns focus to the
 * button that opened it.
 *
 * The buttons live in a <form method="dialog">: pressing one closes the
 * dialog by itself and leaves its `value` in dialog.returnValue. Escape
 * leaves returnValue empty, so it counts as Cancel. React only syncs `open`.
 */
export function ConfirmDialog({ open, title, children, fields, confirmLabel, onClose }: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.returnValue = '';
      dialog.showModal();
      // The safe choice first: Enter right away must not destroy anything
      cancelRef.current?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby={titleId}
      onClose={(event) => onClose(event.currentTarget.returnValue === 'confirm')}
    >
      <form method="dialog" className={styles.form}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <p className={styles.text}>{children}</p>
        {fields}
        <div className={styles.buttons}>
          <button ref={cancelRef} type="submit" value="cancel" className={styles.cancel}>
            Cancel
          </button>
          <button type="submit" value="confirm" className={styles.confirm}>
            {confirmLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
}
