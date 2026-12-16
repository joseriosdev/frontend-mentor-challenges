const linkClass = 'font-bold underline';

/** Attribution footer, shared by Layout and PageFrame. */
export function Footer() {
  return (
    <footer className="page-container pb-8 text-center text-xs leading-relaxed text-ink">
      Challenge by{' '}
      <a href="https://www.frontendmentor.io?ref=challenge" target="_blank" rel="noopener noreferrer" className={linkClass}>
        Frontend Mentor
      </a>
      . Coded by{' '}
      <a href="https://joseriosdev.github.io/" target="_blank" rel="noopener noreferrer" className={linkClass}>
        joseriosdev
      </a>{' '}
      |{' '}
      <a
        href="https://www.biblegateway.com/passage/?search=Romans%205%3A8&version=ESV"
        target="_blank"
        rel="noopener noreferrer"
        className={`${linkClass} verse`}
      >
        Romans 5:8
        <span className="verse-tip">“but God shows his love for us in that while we were still sinners, Christ died for us.”</span>
      </a>
    </footer>
  );
}
