import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AnnouncerContext, type Announce } from './announcer-context.ts';

/**
 * One polite and one assertive live region for the whole app.
 *
 * Live regions must exist (empty) before their text changes, or screen readers
 * miss the first message: so both are always rendered. To read the same
 * message twice ("Feeds updated" after every refresh), the region is emptied
 * first and the text set a moment later, so the DOM really changes.
 */
export function AnnouncerProvider({ children }: { children: ReactNode }) {
  const [polite, setPolite] = useState('');
  const [assertive, setAssertive] = useState('');
  const timer = useRef<number | undefined>(undefined);

  const announce = useCallback<Announce>((message, options) => {
    const set = options?.assertive ? setAssertive : setPolite;
    set('');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => set(message), 100);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <AnnouncerContext value={announce}>
      {children}
      <div className="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
        {polite}
      </div>
      <div className="visually-hidden" aria-live="assertive" aria-atomic="true">
        {assertive}
      </div>
    </AnnouncerContext>
  );
}
