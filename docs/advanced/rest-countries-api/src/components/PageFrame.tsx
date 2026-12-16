import type { ReactNode } from 'react';
import { Footer } from './Footer';
import { Header } from './Header';
import { SkipLink } from './SkipLink';

/**
 * Skip link + header + <main> for the screens that replace the Layout
 * (HydrateFallback and errorElement), so they keep the same landmarks and first tab stop.
 */
export function PageFrame({ children }: { children: ReactNode }) {
  return (
    <>
      <SkipLink />
      <Header />
      <main id="main" tabIndex={-1} className="page-container pt-6 pb-16 focus:outline-none md:pt-12">
        {children}
      </main>
      <Footer />
    </>
  );
}
