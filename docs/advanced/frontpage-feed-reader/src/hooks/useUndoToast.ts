import { use, useCallback } from 'react';
import { ToastContext } from '@/state/toast-context.ts';

/** Shows "message [Undo]" for 5 s; Undo runs `undo`. */
export function useUndoToast(): (message: string, undo: () => void) => void {
  const show = use(ToastContext);
  if (!show) throw new Error('useUndoToast must be used inside <ToastProvider>');
  return useCallback((message, undo) => show({ message, actionLabel: 'Undo', onAction: undo }), [show]);
}
