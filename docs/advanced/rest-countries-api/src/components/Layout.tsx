import { Outlet, ScrollRestoration } from 'react-router';
import { Footer } from './Footer';
import { Header } from './Header';
import { SkipLink } from './SkipLink';

/** Root route element: the frame every page shares. */
export function Layout() {
  return (
    <>
      <SkipLink />
      <Header />
      <main id="main" tabIndex={-1} className="pb-16 focus:outline-none">
        <Outlet />
      </main>
      <Footer />
      {/* New pages start at the top; Back restores the list's scroll position */}
      <ScrollRestoration />
    </>
  );
}
