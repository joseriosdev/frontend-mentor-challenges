import { useEffect, useState, type FocusEvent } from 'react';
import type { ToastData } from '@/state/toast-context.ts';
import styles from './Toast.module.scss';

export const TOAST_MS = 5000;

interface ToastProps {
  toast: ToastData | null;
  onDismiss: () => void;
}

/** The live region. It is always rendered; only its content comes and goes. */
export function Toast({ toast, onDismiss }: ToastProps) {
  return (
    <div role="status" className={styles.region}>
      {toast && <ToastCard key={toast.id} toast={toast} onDismiss={onDismiss} />}
    </div>
  );
}

/**
 * Closes itself after 5 s, but the clock stops while the pointer is over it or
 * focus is inside it (WCAG 2.2.1: people who need longer can take it), and
 * starts again from 5 s when they leave. Keyed by id: a new toast = a new timer.
 */
function ToastCard({ toast, onDismiss }: { toast: ToastData; onDismiss: () => void }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;

  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(onDismiss, TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [paused, onDismiss]);

  function leaveFocus(event: FocusEvent<HTMLDivElement>) {
    // focus moved between our own children: still inside
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
  }

  return (
    <div
      className={styles.toast}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={leaveFocus}
    >
      <p className={styles.message}>{toast.message}</p>
      <button
        type="button"
        className={styles.action}
        onClick={() => {
          toast.onAction();
          onDismiss();
        }}
      >
        {toast.actionLabel}
      </button>
    </div>
  );
}
