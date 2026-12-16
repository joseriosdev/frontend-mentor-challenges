const LINK = 'text-white underline underline-offset-2 hover:text-gold-500';

export default function Footer() {
  return (
    <footer className="attribution pb-4 text-center text-[0.6875rem] text-white/70">
      Challenge by{' '}
      <a className={LINK} href="https://www.frontendmentor.io?ref=challenge" target="_blank" rel="noopener">
        Frontend Mentor
      </a>
      . Coded by{' '}
      <a className={LINK} href="https://joseriosdev.github.io/" target="_blank" rel="noopener">
        joseriosdev
      </a>{' '}
      |{' '}
      <a
        className={`verse ${LINK}`}
        href="https://www.biblegateway.com/passage/?search=Ecclesiastes%205%3A1&version=ESV"
        target="_blank"
        rel="noopener"
      >
        Ecclesiastes 5:1
        <span className="verse-tip">
          “Guard your steps when you go to the house of God. To draw near to listen is better than to offer the
          sacrifice of fools, for they do not know that they do evil.”
        </span>
      </a>
    </footer>
  );
}
