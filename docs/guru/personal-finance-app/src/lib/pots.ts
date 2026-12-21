import type { Cents } from './types';

export const POT_NAME_LENGTH = 30;

/** Pot names are compared as people read them: 'Savings' and ' savings' are the same name. */
export function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/** How much of the target is saved, from 0 to 100. */
export function percentSaved(total: Cents, target: Cents): number {
  return Math.min(100, (total / target) * 100);
}
