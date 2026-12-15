import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Toast } from '@/components/Toast/Toast.tsx';
import { ToastContext, type ShowToast, type ToastData } from './toast-context.ts';

/**
 * One toast at a time (a new one replaces the old), shown in a polite live
 * region that is always in the DOM, so its text is announced when it appears.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastData | null>(null);
  const nextId = useRef(1);

  const show = useCallback<ShowToast>((data) => setToast({ ...data, id: nextId.current++ }), []);
  const dismiss = useCallback(() => setToast(null), []);

  return (
    <ToastContext value={show}>
      {children}
      <Toast toast={toast} onDismiss={dismiss} />
    </ToastContext>
  );
}
