import type { CSSProperties } from 'react';
import type { Category } from '@/lib/types.ts';
import styles from './CategoryTag.module.scss';

/** The category label on an item, in its category color (text + tinted background). */
export function CategoryTag({ category }: { category: Category }) {
  const style = {
    '--tag': `var(--cat-${category.colorIndex})`,
    '--tag-bg': `var(--cat-${category.colorIndex}-bg)`,
  } as CSSProperties;
  return (
    <span className={styles.tag} style={style}>
      {category.name}
    </span>
  );
}
