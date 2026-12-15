import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { BookOpen, Layers, Rss, SlidersHorizontal, type LucideIcon } from 'lucide-react';
import { Logo } from '@/components/Logo/Logo.tsx';
import { SkipLink } from '@/components/SkipLink/SkipLink.tsx';
import { getMeta } from '@/lib/db.ts';
import styles from './LandingPage.module.scss';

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

          {/* Stand-in for the app screenshot added in T5: same box, no layout shift */}
          <div className={styles.preview} aria-hidden="true">
            <div className={styles.previewBar}>
              <span />
              <span />
              <span />
            </div>
            <div className={styles.previewBody}>
              <div className={styles.previewSidebar}>
                {Array.from({ length: 7 }, (_, i) => (
                  <span key={i} className={i === 0 ? styles.previewActive : undefined} />
                ))}
              </div>
              <div className={styles.previewList}>
                {Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className={styles.previewItem}>
                    <span className={styles.previewDot} />
                    <span className={styles.previewMeta} />
                    <span className={styles.previewTitle} />
                    <span className={styles.previewLine} />
                    <span className={styles.previewLine} />
                  </div>
                ))}
              </div>
            </div>
          </div>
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
          . Coded by joseriosdev | Thank you Jesus my LORD!
        </p>
        <p>
          <Link to="/app/accessibility">Accessibility statement</Link>
        </p>
      </footer>
    </div>
  );
}
