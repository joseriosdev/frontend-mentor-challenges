import { Moon } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

/** "Dark Mode" toggle button: the label stays the same (as in the design), aria-pressed carries the state. */
export function ThemeToggle() {
  const [theme, toggle] = useTheme();
  return (
    <button
      type="button"
      aria-pressed={theme === 'dark'}
      onClick={toggle}
      className="flex items-center gap-2 rounded-sm text-xs font-semibold hover:underline md:text-base"
    >
      <Moon aria-hidden="true" className="size-4 dark:fill-current md:size-5" strokeWidth={1.75} />
      Dark Mode
    </button>
  );
}
