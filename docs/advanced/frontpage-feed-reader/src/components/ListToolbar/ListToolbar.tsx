import type { ReactNode } from 'react';
import styles from './ListToolbar.module.scss';

interface ListToolbarProps {
  title: string;
  unread: number;
  /** The view's actions: sort, refresh, mark all read… */
  children?: ReactNode;
}

/**
 * The list header: the view's h1 with its unread count, then the actions.
 * The actions are a labelled group, not role="toolbar": that role promises
 * arrow-key navigation between the controls, which plain Tab order is not.
 */
export function ListToolbar({ title, unread, children }: ListToolbarProps) {
  return (
    <div className={styles.toolbar}>
      <div className={styles.heading}>
        <h1 tabIndex={-1} className={styles.title}>
          {title}
        </h1>
        <span className={styles.count}>{unread} unread</span>
      </div>
      <div role="group" aria-label="List actions" className={styles.actions}>
        {children}
      </div>
    </div>
  );
}
