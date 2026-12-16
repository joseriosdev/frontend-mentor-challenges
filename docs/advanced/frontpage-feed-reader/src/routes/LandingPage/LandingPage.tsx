import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { BookOpen, Layers, Rss, SlidersHorizontal, type LucideIcon } from 'lucide-react';
import { Logo } from '@/components/Logo/Logo.tsx';
import { SkipLink } from '@/components/SkipLink/SkipLink.tsx';
import { useShownTheme } from '@/hooks/useShownTheme.ts';
import { getMeta } from '@/lib/db.ts';
import styles from './LandingPage.module.scss';

// Captured from the finished dashboard at 1280×800 (light and dark), WebP.
// In public/ with fixed names, not imported: the script in index.html
// preloads the same URLs before React runs, so the hero image (the LCP)
// starts downloading with the bundle instead of after it.
const shotUrl = (theme: 'light' | 'dark', width: 640 | 1280) => `./images/app-screenshot-${theme}-${width}.webp`;

const FEATURES: Array<{ icon: LucideIcon; title: string; text: string }> = [
  { icon: Rss, title: 'All your sources, one feed', text: 'RSS and Atom from any site, newest first.' },
  { icon: Layers, title: 'Organized by category', text: 'Frontend, Design, DevOps, AI… with unread counts.' },
  { icon: BookOpen, title: 'Read now or save for later', text: 'A distraction-free reader view and a Saved list.' },
  {
    icon: SlidersHorizontal,
    title: 'Read your way',
    text: 'Three layouts, dark mode, text size, contrast and a hyperlegible font.',
  },
];

export function LandingPage() {
  const theme = useShownTheme();
  // A returning visitor has opened the dashboard before
  const [returning, setReturning] = useState(false);
  useEffect(() => {
    getMeta<string>('lastVisitAt')
      .then((lastVisit) => setReturning(Boolean(lastVisit)))
      .catch(() => {});
  }, []);

  return (
    <div className={styles.page}>
      <title>Frontpage: your front page for tech content</title>
      <SkipLink />

      <header className={styles.header}>
        <Link to="/" className={styles.homeLink} aria-label="Frontpage home">
          <Logo />
        </Link>
        <Link to="/app" className={styles.headerLink}>
          Open app
        </Link>
      </header>

      <main id="main" tabIndex={-1} className={styles.main}>
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.heroText}>
            <h1 id="hero-title" className={styles.title}>
              Your personalized front page for tech content
            </h1>
            <p className={styles.lead}>
              Frontpage pulls the blogs, newsletters and changelogs you follow into one calm, organized
              reading dashboard.
            </p>
            <div className={styles.actions}>
              <Link to="/app" className={styles.cta}>
                {returning ? 'Continue reading' : 'Open your front page'}
              </Link>
              <p className={styles.note}>No sign-up. Everything stays in your browser.</p>
            </div>
          </div>

          {/* width/height reserve the 16:10 box before the file arrives (no CLS);
              srcset lets phones take the 640px file */}
          <img
            className={styles.screenshot}
            src={shotUrl(theme, 1280)}
            srcSet={`${shotUrl(theme, 640)} 640w, ${shotUrl(theme, 1280)} 1280w`}
            sizes="(min-width: 64rem) min(40rem, 50vw), 100vw"
            width={1280}
            height={800}
            fetchPriority="high"
            alt="The Frontpage dashboard showing articles grouped by day"
          />
        </section>

        <section className={styles.features} aria-labelledby="features-title">
          <h2 id="features-title" className={styles.featuresTitle}>
            A calm home for everything you read
          </h2>
          <ul role="list" className={styles.featureList}>
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className={styles.feature}>
                <Icon className={styles.featureIcon} size={24} aria-hidden="true" />
                <h3 className={styles.featureTitle}>{title}</h3>
                <p className={styles.featureText}>{text}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className={styles.footer}>
        <p>
          Challenge by{' '}
          <a href="https://www.frontendmentor.io" target="_blank" rel="noopener noreferrer">
            Frontend Mentor
          </a>
          . Coded by{' '}
          <a href="https://joseriosdev.github.io/" target="_blank" rel="noopener noreferrer">
            joseriosdev
          </a>{' '}
          |{' '}
          <a
            className="verse"
            href="https://www.biblegateway.com/passage/?search=Ecclesiastes%205%3A1&version=ESV"
            target="_blank"
            rel="noopener noreferrer"
          >
            Ecclesiastes 5:1
            <span className="verse-tip">“Guard your steps when you go to the house of God. To draw near to listen is better than to offer the sacrifice of fools, for they do not know that they do evil.”</span>
          </a>
        </p>
        <p>
          <Link to="/app/accessibility">Accessibility statement</Link>
        </p>
      </footer>
    </div>
  );
}
