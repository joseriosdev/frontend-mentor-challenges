import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { AddFeedForm } from '@/components/AddFeedForm/AddFeedForm.tsx';
import styles from './ManageFeedsView.module.scss';

/**
 * Manage feeds: add a feed, look after the ones you follow, organize the
 * categories. Each <section> is labelled by its h2, so it is a region
 * landmark too: heading and landmark navigation both jump between them.
 */
export function ManageFeedsView() {
  const location = useLocation();
  const urlInput = useRef<HTMLInputElement>(null);

  // #/app/feeds#add (the top bar's "+"): straight to the URL field. Keyed on
  // location.key, so pressing "+" again while already here focuses it again.
  useEffect(() => {
    if (location.hash !== '#add') return;
    const input = urlInput.current;
    input?.focus({ preventScroll: true });
    input?.scrollIntoView({ block: 'center' });
  }, [location.hash, location.key]);

  return (
    <div className={styles.page}>
      <title>Manage feeds · Frontpage</title>
      <header className={styles.header}>
        <h1 tabIndex={-1} className={styles.title}>
          Manage feeds
        </h1>
      </header>

      <section id="add" className={styles.section} aria-labelledby="add-feed-heading">
        <h2 id="add-feed-heading" className={styles.heading}>
          Add a feed
        </h2>
        <AddFeedForm inputRef={urlInput} />
      </section>
    </div>
  );
}
