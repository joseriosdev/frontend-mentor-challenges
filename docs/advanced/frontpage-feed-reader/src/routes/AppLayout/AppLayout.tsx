import { useEffect } from 'react';
import { Link, Outlet } from 'react-router';
import { Logo } from '@/components/Logo/Logo.tsx';
import { SkipLink } from '@/components/SkipLink/SkipLink.tsx';
import { useFeedRefresh } from '@/hooks/useFeedRefresh.ts';
import { setMeta } from '@/lib/db.ts';
import styles from './AppLayout.module.scss';

/** The dashboard shell. T1: a minimal top bar; T2.1 adds the sidebar and drawer. */
export function AppLayout() {
  useFeedRefresh();

  useEffect(() => {
    // Lets the landing page say "Continue reading" next time
    void setMeta('lastVisitAt', new Date().toISOString()).catch(() => {});
  }, []);

  return (
    <div className={styles.shell}>
      <SkipLink />
      <header className={styles.topBar}>
        <Link to="/app" className={styles.homeLink} aria-label="Frontpage, all items">
          <Logo />
        </Link>
      </header>
      <main id="main" tabIndex={-1} className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
