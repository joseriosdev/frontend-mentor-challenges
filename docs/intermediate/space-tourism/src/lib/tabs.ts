/**
 * Keyboard rules of the WAI-ARIA tabs pattern.
 * Returns the index of the tab to select, or null when the key is not a tab key.
 * Both arrow pairs work in every orientation, and the ends wrap around.
 */
export function nextTabIndex(key: string, current: number, count: number): number | null {
  switch (key) {
    case 'ArrowRight':
    case 'ArrowDown':
      return (current + 1) % count;
    case 'ArrowLeft':
    case 'ArrowUp':
      return (current - 1 + count) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}
