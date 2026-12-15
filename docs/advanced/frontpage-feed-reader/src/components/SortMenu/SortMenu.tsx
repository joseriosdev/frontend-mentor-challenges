import { ArrowDownWideNarrow } from 'lucide-react';
import { useId } from 'react';
import type { SortOrder } from '@/lib/types.ts';
import styles from './SortMenu.module.scss';

/**
 * A native <select> dressed as the preview's "Newest" button. Native means the
 * keyboard, screen reader and mobile picker all work without custom code.
 */
export function SortMenu({ value, onChange }: { value: SortOrder; onChange: (sort: SortOrder) => void }) {
  const id = useId();
  return (
    <div className={styles.sort}>
      <label htmlFor={id} className="visually-hidden">
        Sort
      </label>
      <ArrowDownWideNarrow size={16} aria-hidden="true" className={styles.icon} />
      <select id={id} className={styles.select} value={value} onChange={(e) => onChange(e.target.value as SortOrder)}>
        <option value="newest">Newest</option>
        <option value="oldest">Oldest</option>
      </select>
    </div>
  );
}
