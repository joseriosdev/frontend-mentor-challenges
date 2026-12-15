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
  // One timer per region: a polite message must never cancel a pending
  // assertive one ("Couldn't save…" is the message that must not get lost)
  const timers = useRef<{ polite?: number; assertive?: number }>({});

  const announce = useCallback<Announce>((message, options) => {
    const region = options?.assertive ? 'assertive' : 'polite';
    const set = region === 'assertive' ? setAssertive : setPolite;
    set('');
    window.clearTimeout(timers.current[region]);
    timers.current[region] = window.setTimeout(() => set(message), 100);
  }, []);

  useEffect(
    () => () => {
      window.clearTimeout(timers.current.polite);
      window.clearTimeout(timers.current.assertive);
    },
    [],
  );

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
