import { createContext } from 'react';

export interface ToastData {
  id: number;
  message: string;
  actionLabel: string;
  onAction: () => void;
}

export type ShowToast = (toast: Omit<ToastData, 'id'>) => void;

export const ToastContext = createContext<ShowToast | null>(null);
