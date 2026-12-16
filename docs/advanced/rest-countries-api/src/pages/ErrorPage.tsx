import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { PageFrame } from '../components/PageFrame';
import { StatusMessage } from '../components/StatusMessage';

const buttonClass =
  'bg-element shadow-chip inline-block rounded-md px-8 py-2 font-semibold hover:bg-ink/5 motion-safe:transition-colors';

/** errorElement of the root route: a failed data.json fetch, or an error thrown while rendering a page. */
export function ErrorPage() {
  const error = useRouteError();

  if (isRouteErrorResponse(error) && error.status === 404) {
    return (
      <PageFrame>
        <title>Not found | REST Countries</title>
        <StatusMessage headingLevel={1} title="We couldn't find that page.">
          <Link to="/" className={buttonClass}>
            Back to all countries
          </Link>
        </StatusMessage>
      </PageFrame>
    );
  }

  const detail = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : String(error);

  return (
    <PageFrame>
      <title>Error | REST Countries</title>
      <StatusMessage headingLevel={1} title="Something went wrong loading the countries.">
        <p className="text-xs">{detail}</p>
        {/* A full reload re-runs the loader; the failed promise was already forgotten */}
        <button type="button" onClick={() => window.location.reload()} className={buttonClass}>
          Try again
        </button>
      </StatusMessage>
    </PageFrame>
  );
}

