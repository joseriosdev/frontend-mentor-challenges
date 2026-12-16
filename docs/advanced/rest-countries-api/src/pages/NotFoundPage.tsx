import { Link } from 'react-router';
import { StatusMessage, statusActionClass } from '../components/StatusMessage';

const DEFAULT_MESSAGE = "We couldn't find that page.";

/** The not-found box with its way home, shared by the route page and the error page's 404. */
export function NotFoundMessage({ message = DEFAULT_MESSAGE }: { message?: string }) {
  return (
    <>
      <title>Not found | REST Countries</title>
      <StatusMessage headingLevel={1} title={message}>
        <Link to="/" className={statusActionClass}>
          Back to all countries
        </Link>
      </StatusMessage>
    </>
  );
}

/** Unknown route (and, from T2, an unknown country code), inside the Layout's <main>. */
export function NotFoundPage({ message = DEFAULT_MESSAGE }: { message?: string }) {
  return (
    <div className="page-container pt-6 md:pt-12">
      <NotFoundMessage message={message} />
    </div>
  );
}
