import { LayoutGrid, List, Rows3, type LucideIcon } from 'lucide-react';
import { useId } from 'react';
import type { Layout } from '@/lib/types.ts';
import styles from './LayoutSwitcher.module.scss';

const OPTIONS: { value: Layout; label: string; icon: LucideIcon }[] = [
  { value: 'comfortable', label: 'Comfortable', icon: Rows3 },
  { value: 'cards', label: 'Cards', icon: LayoutGrid },
  { value: 'compact', label: 'Compact', icon: List },
];

/**
 * The preview's three layout buttons, built as a radio group: one choice out
 * of three is exactly what radios mean. Native inputs give arrow keys, the
 * checked state and the group name ("Layout") for free; CSS draws them as a
 * segmented control.
 */
export function LayoutSwitcher({ value, onChange }: { value: Layout; onChange: (layout: Layout) => void }) {
  const name = useId();
  return (
    <fieldset className={styles.switcher}>
      <legend className="visually-hidden">Layout</legend>
      {OPTIONS.map(({ value: option, label, icon: Icon }) => (
        <label key={option} className={styles.option} title={label}>
          <input
            type="radio"
            name={name}
            value={option}
            checked={value === option}
            onChange={() => onChange(option)}
            className="visually-hidden"
          />
          <Icon size={16} aria-hidden="true" />
          <span className="visually-hidden">{label}</span>
        </label>
      ))}
    </fieldset>
  );
}
