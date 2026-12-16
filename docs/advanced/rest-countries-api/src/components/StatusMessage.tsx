import type { ReactNode } from 'react';

/** Style of the action inside a message ("Back to all countries", "Try again"). */
export const statusActionClass =
  'bg-element shadow-chip hover:bg-ink/5 inline-block rounded-md px-8 py-2 font-semibold motion-safe:transition-colors';

interface StatusMessageProps {
  /** h1 when the message is the whole page (error, not found), h2 inside a page (empty results). */
  headingLevel?: 1 | 2;
  title: ReactNode;
  children?: ReactNode;
}

/** Centered box for loading / error / empty / not-found messages. */
export function StatusMessage({ headingLevel = 2, title, children }: StatusMessageProps) {
  const Heading = headingLevel === 1 ? 'h1' : 'h2';
  return (
    <div className="bg-element shadow-card mx-auto max-w-xl rounded-[5px] p-8 text-center">
      <Heading className="text-lg font-extrabold">{title}</Heading>
      {children && <div className="mt-4 space-y-4 text-sm font-light">{children}</div>}
    </div>
  );
}
