import { isRouteErrorResponse, useRouteError } from 'react-router';
import { PageFrame } from '../components/PageFrame';
import { StatusMessage, statusActionClass } from '../components/StatusMessage';
import { NotFoundMessage } from './NotFoundPage';

/** errorElement of the root route: a failed data.json fetch, or an error thrown while rendering a page. */
export function ErrorPage() {
  const error = useRouteError();

  if (isRouteErrorResponse(error) && error.status === 404) {
    return (
      <PageFrame>
        <NotFoundMessage />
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
        <button type="button" onClick={() => window.location.reload()} className={statusActionClass}>
          Try again
        </button>
      </StatusMessage>
    </PageFrame>
  );
}
