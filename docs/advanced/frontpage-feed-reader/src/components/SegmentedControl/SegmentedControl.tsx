import { useId } from 'react';
import styles from './SegmentedControl.module.scss';

export interface SegmentOption<T extends string> {
  value: T;
  /** The visible text */
  label: string;
  /** Read after the label by screen readers only: "S" + " (small)" */
  hint?: string;
}

interface SegmentedControlProps<T extends string> {
  legend: string;
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/**
 * One choice out of a few, shown as a segmented control: the LayoutSwitcher
 * pattern (native radios in a fieldset) with visible text. The legend names
 * the group, the arrow keys move between options, and the checked state comes
 * from the input itself, so nothing here needs ARIA.
 */
export function SegmentedControl<T extends string>({ legend, options, value, onChange }: SegmentedControlProps<T>) {
  const name = useId();
  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{legend}</legend>
      <div className={styles.control}>
        {options.map((option) => (
          <label key={option.value} className={styles.option}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="visually-hidden"
            />
            {option.label}
            {option.hint && <span className="visually-hidden"> ({option.hint})</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
