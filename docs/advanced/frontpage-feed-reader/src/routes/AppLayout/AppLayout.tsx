import { useEffect, useState } from 'react';
import { Outlet } from 'react-router';
import { Drawer } from '@/components/Drawer/Drawer.tsx';
import { Sidebar } from '@/components/Sidebar/Sidebar.tsx';
import { SkipLink } from '@/components/SkipLink/SkipLink.tsx';
import { TopBar } from '@/components/TopBar/TopBar.tsx';
import { useFeedRefresh } from '@/hooks/useFeedRefresh.ts';
import { DESKTOP_QUERY, useMediaQuery } from '@/hooks/useMediaQuery.ts';
import { usePrefs } from '@/hooks/usePrefs.ts';
import { useRouteFocus } from '@/hooks/useRouteFocus.ts';
import { setMeta } from '@/lib/db.ts';
import { LibraryProvider } from '@/state/LibraryProvider.tsx';
import { ToastProvider } from '@/state/ToastProvider.tsx';
import styles from './AppLayout.module.scss';

const NAV_ID = 'feeds-nav';

/**
 * The dashboard route. It brings the library with it: LibraryProvider (and so
 * IndexedDB, the reducer and the sample feeds) lives in this lazy chunk, not
 * in the bundle the landing page loads.
 */
export function AppLayout() {
  return (
    <LibraryProvider>
      <AppShell />
    </LibraryProvider>
  );
}

/**
 * The dashboard shell: skip link → top bar → sidebar (persistent from lg, a
 * modal drawer below) → main. The sidebar is rendered once, in one place or
 * the other, so its ids and links never exist twice.
 */
function AppShell() {
  const feedRefresh = useFeedRefresh();
  useRouteFocus();
  const { prefs, dispatch } = usePrefs();
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Growing the window past lg while the drawer is open: the sidebar becomes
  // persistent, so the drawer must not stay open (and keep the page inert).
  // This is an adjustment during render (React's recommended pattern for
  // "state derived from a changing input"), not an effect.
  if (isDesktop && drawerOpen) setDrawerOpen(false);

  useEffect(() => {
    // Lets the landing page say "Continue reading" next time
    void setMeta('lastVisitAt', new Date().toISOString()).catch(() => {});
  }, []);

  const sidebarShown = isDesktop && !prefs.sidebarCollapsed;

  function toggleNav() {
    if (isDesktop) dispatch({ type: 'prefsChanged', patch: { sidebarCollapsed: !prefs.sidebarCollapsed } });
    else setDrawerOpen(true);
  }

  return (
    <ToastProvider>
      <div className={styles.shell} data-sidebar={sidebarShown ? 'shown' : 'hidden'}>
        <SkipLink />
        <TopBar
          isDesktop={isDesktop}
          navExpanded={isDesktop ? sidebarShown : drawerOpen}
          navId={NAV_ID}
          onMenuClick={toggleNav}
        />
        <div className={styles.body}>
          {isDesktop ? (
            sidebarShown && (
              <aside className={styles.sidebar}>
                <Sidebar id={NAV_ID} />
              </aside>
            )
          ) : (
            <Drawer id={`${NAV_ID}-drawer`} label="Feeds" open={drawerOpen} onClose={() => setDrawerOpen(false)}>
              <Sidebar id={NAV_ID} onNavigate={() => setDrawerOpen(false)} />
            </Drawer>
          )}
          <main id="main" tabIndex={-1} className={styles.main}>
            {/* The routes below reach refreshAll / retryFeed with useOutletContext */}
            <Outlet context={feedRefresh} />
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
