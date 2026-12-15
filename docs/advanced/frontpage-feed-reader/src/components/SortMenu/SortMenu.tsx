import { ArrowDownWideNarrow } from 'lucide-react';
import { useId } from 'react';
import styles from './SortMenu.module.scss';

interface SortMenuProps<T extends string> {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

/**
 * A native <select> dressed as the preview's "Newest" button. Native means the
 * keyboard, screen reader and mobile picker all work without custom code.
 * Generic over its values: lists sort by Newest/Oldest, Saved by date saved/published.
 */
export function SortMenu<T extends string>({ value, options, onChange }: SortMenuProps<T>) {
  const id = useId();
  return (
    <div className={styles.sort}>
      <label htmlFor={id} className="visually-hidden">
        Sort
      </label>
      <ArrowDownWideNarrow size={16} aria-hidden="true" className={styles.icon} />
      <select id={id} className={styles.select} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
