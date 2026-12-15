import type { MouseEvent } from 'react';

/**
 * "Skip to content", the first focusable element on the page.
 * With a hash router, a plain href="#main" would change the URL hash and the
 * router would try to show a route called "main". So the click is handled in
 * JavaScript: move focus to the target (it has tabIndex={-1}) and scroll to it.
 */
export function SkipLink({ targetId = 'main' }: { targetId?: string }) {
  function skip(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    const target = document.getElementById(targetId);
    target?.focus();
    target?.scrollIntoView();
  }

  return (
    <a className="skip-link" href={`#${targetId}`} onClick={skip}>
      Skip to content
    </a>
  );
}
