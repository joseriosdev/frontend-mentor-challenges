import { Link } from 'react-router';
import { ThemeToggle } from './ThemeToggle';

/** Site header. The title is a link home, not a heading: each page owns its h1. */
export function Header() {
  return (
    <header className="bg-element shadow-control relative z-20 motion-safe:transition-colors">
      <div className="page-container flex h-20 items-center justify-between gap-4">
        <Link to="/" className="rounded-sm text-sm font-extrabold no-underline hover:underline md:text-2xl">
          Where in the world?
        </Link>
        <ThemeToggle />
      </div>
    </header>
  );
}
