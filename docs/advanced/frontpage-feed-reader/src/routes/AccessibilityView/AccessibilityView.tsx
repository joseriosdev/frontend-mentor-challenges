import { Link } from 'react-router';
import styles from './AccessibilityView.module.scss';

const ISSUES_URL = 'https://github.com/joseriosdev/frontend-mentor-challenges/issues';

/**
 * The accessibility statement: what Frontpage aims for, what it does, how it
 * was checked and where it falls short. Plain content: headings, lists, links.
 */
export function AccessibilityView() {
  return (
    <article className={styles.page} aria-labelledby="a11y-title">
      <title>Accessibility · Frontpage</title>
      <header className={styles.header}>
        <h1 id="a11y-title" tabIndex={-1} className={styles.title}>
          Accessibility statement
        </h1>
        <p className={styles.intro}>
          Frontpage is meant to be read comfortably by everyone, with any device, input and eyesight. This page says what
          that means in practice.
        </p>
      </header>

      <div className={styles.body}>
        <section aria-labelledby="a11y-target">
          <h2 id="a11y-target">Target</h2>
          <p>
            Frontpage aims to conform to the{' '}
            <a href="https://www.w3.org/TR/WCAG21/" target="_blank" rel="noopener noreferrer">
              Web Content Accessibility Guidelines (WCAG) 2.1
              <span className="visually-hidden"> (opens in new tab)</span>
            </a>{' '}
            at level AA, with some AAA extras: high contrast reaches 7:1 for body text, and the reading settings go beyond
            what the guidelines ask.
          </p>
        </section>

        <section aria-labelledby="a11y-done">
          <h2 id="a11y-done">What we built in</h2>
          <ul>
            <li>
              <strong>Your reading settings</strong>: light, dark or system theme, a high-contrast mode, reduced motion,
              and the reader's text size, line height, line length and font (including Atkinson Hyperlegible), all in{' '}
              <Link to="/app/settings">Settings</Link>. They apply at once and come back on your next visit without a
              flash of the wrong theme.
            </li>
            <li>
              <strong>Keyboard</strong>: everything works with Tab, Shift+Tab, Enter, Space, the arrow keys in option
              groups and Escape in dialogs. A "Skip to content" link comes first, "/" jumps to search, and focus is
              always visible.
            </li>
            <li>
              <strong>Screen readers</strong>: landmarks (banner, navigation, main), one h1 per page, articles in lists
              with their state in the name ("Unread, …"), named icon buttons, and announcements for what changes
              without a page load (navigation, refreshes, marking read, search results, settings).
            </li>
            <li>
              <strong>Focus management</strong>: after navigation, focus moves to the new page's heading; dialogs keep
              focus inside and return it to the button that opened them; "Back" returns you to the article you left.
            </li>
            <li>
              <strong>Never color alone</strong>: unread items have a dot, a heavier title and a hidden "Unread" label;
              feed health is an icon plus text; links in text are underlined.
            </li>
            <li>
              <strong>Contrast</strong>: text meets 4.5:1 in light and dark themes. The brand's lightest gray was
              darkened (and lightened in dark mode) to get there.
            </li>
            <li>
              <strong>Reflow and zoom</strong>: no horizontal scrolling from 320px wide up, and at 200% zoom. Long words
              and links wrap; code blocks and tables scroll inside themselves.
            </li>
            <li>
              <strong>Time</strong>: the "Undo" message pauses while you hover or focus it, and nothing refreshes on a
              timer under your reading position.
            </li>
          </ul>
        </section>

        <section aria-labelledby="a11y-tested">
          <h2 id="a11y-tested">How it was tested</h2>
          <ul>
            <li>A keyboard-only pass of every page.</li>
            <li>NVDA with Chrome on Windows: browsing, opening an article, saving it and searching.</li>
            <li>Lighthouse and axe checks of the landing page, the article list, the reader and Settings.</li>
            <li>320px wide screens, 200% browser zoom, reduced motion and high contrast, in both themes.</li>
            <li>Automated browser tests that use roles and accessible names, the way assistive technology does.</li>
          </ul>
        </section>

        <section aria-labelledby="a11y-limits">
          <h2 id="a11y-limits">Known limitations</h2>
          <ul>
            <li>
              <strong>Articles come from other sites.</strong> Frontpage cleans their HTML and fixes heading levels, but it
              can't add what's missing: images without a description are treated as decorative, and some feeds have
              poorly structured content.
            </li>
            <li>
              <strong>Links to the original article</strong> open the publisher's site, whose accessibility we don't
              control.
            </li>
            <li>
              <strong>Settings stay in this browser.</strong> There are no accounts, so your choices don't follow you to
              another device.
            </li>
          </ul>
        </section>

        <section aria-labelledby="a11y-feedback">
          <h2 id="a11y-feedback">Feedback</h2>
          <p>
            Found a barrier? Please{' '}
            <a href={ISSUES_URL} target="_blank" rel="noopener noreferrer">
              open an issue on GitHub
              <span className="visually-hidden"> (opens in new tab)</span>
            </a>{' '}
            and say what you tried, with which browser and assistive technology.
          </p>
          <p className={styles.updated}>Last reviewed: December 2026.</p>
        </section>
      </div>
    </article>
  );
}
