import { useRouteLoaderData } from 'react-router';
import type { CountriesData } from '../lib/types';

/** The root loader's data, typed. Every page renders under the root route, so it is always there. */
export function useCountries(): CountriesData {
  const data = useRouteLoaderData('root') as CountriesData | undefined;
  if (!data) throw new Error('useCountries() must be used inside the root route');
  return data;
}
