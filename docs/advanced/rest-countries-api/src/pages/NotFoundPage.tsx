import { Link } from 'react-router';
import { StatusMessage } from '../components/StatusMessage';

/** Unknown route (and, from T2, an unknown country code). */
export function NotFoundPage({ message = "We couldn't find that page." }: { message?: string }) {
  return (
    <div className="page-container pt-12">
      <title>Not found | REST Countries</title>
      <StatusMessage headingLevel={1} title={message}>
        <Link
          to="/"
          className="bg-element shadow-chip hover:bg-ink/5 inline-block rounded-md px-8 py-2 font-semibold motion-safe:transition-colors"
        >
          Back to all countries
        </Link>
      </StatusMessage>
    </div>
  );
}
