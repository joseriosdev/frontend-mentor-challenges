import { createHashRouter } from 'react-router';
import { Layout } from './components/Layout';
import { loadCountries } from './lib/countries-api';
import { CountryPage } from './pages/CountryPage';
import { ErrorPage } from './pages/ErrorPage';
import { HomePage } from './pages/HomePage';
import { LoadingPage } from './pages/LoadingPage';
import { NotFoundPage } from './pages/NotFoundPage';

/**
 * Hash routing (…/dist/#/country/BEL): the part after # never reaches the server,
 * so deep links and reloads work from any sub-path on static hosting.
 */
export const router = createHashRouter([
  {
    id: 'root',
    path: '/',
    element: <Layout />,
    // Runs before any page renders; pages read the result with useCountries()
    loader: () => loadCountries(),
    HydrateFallback: LoadingPage,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'country/:code', element: <CountryPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
