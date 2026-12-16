/**
 * Keyboard rules of the region listbox (WAI-ARIA listbox pattern, no wrapping at the ends).
 * Returns the new active index, or null when the key is not handled, so the caller
 * knows whether to call preventDefault() and lets other keys (Tab…) behave normally.
 */
export function nextOptionIndex(key: string, current: number, count: number): number | null {
  switch (key) {
    case 'ArrowDown':
      return Math.min(current + 1, count - 1);
    case 'ArrowUp':
      return Math.max(current - 1, 0);
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}
