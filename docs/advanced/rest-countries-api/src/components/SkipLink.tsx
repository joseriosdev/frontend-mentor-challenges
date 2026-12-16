/** First focusable element: jumps keyboard users past the header to <main id="main">. */
export function SkipLink() {
  return (
    <a
      href="#main"
      onClick={(event) => {
        // With hash routing, href="#main" would be read as a route. Move focus by hand instead.
        event.preventDefault();
        document.getElementById('main')?.focus();
      }}
      className="bg-element shadow-control sr-only z-30 rounded-[5px] px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
    >
      Skip to content
    </a>
  );
}
