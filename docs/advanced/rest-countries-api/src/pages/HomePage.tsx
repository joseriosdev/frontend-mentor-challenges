import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { CountryCard } from '../components/CountryCard';
import { RegionFilter } from '../components/RegionFilter';
import { SearchInput } from '../components/SearchInput';
import { StatusMessage } from '../components/StatusMessage';
import { useCountries } from '../hooks/useCountries';
import { filterCountries, parseRegion, REGIONS } from '../lib/filter';
import type { Region } from '../lib/types';

/** The URL (?q=&region=) is the only state: Back, reload and shared links keep the view. */
export function HomePage() {
  const { list } = useCountries();
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const region = parseRegion(params.get('region'));

  // Derived on render, never stored: it can't disagree with the URL.
  const visible = useMemo(() => filterCountries(list, { query, region }), [list, query, region]);

  /** Sets one param (or deletes it when empty, so the clean URL stays #/) without a new history entry. */
  function setParam(key: 'q' | 'region', value: string) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );
  }

  const regionLabel = REGIONS.find((r) => r.value === region)?.label;

  return (
    <div className="page-container pt-6 md:pt-12">
      <title>Where in the world? | REST Countries</title>
      <h1 className="sr-only">Countries</h1>

      <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
        <SearchInput value={query} onChange={(value) => setParam('q', value)} />
        <RegionFilter
          value={region}
          onChange={(next: Region | null) => setParam('region', REGIONS.find((r) => r.value === next)?.slug ?? '')}
        />
      </div>

      <p role="status" className="sr-only">
        {visible.length === 1 ? '1 country found' : `${visible.length} countries found`}
      </p>

      {visible.length > 0 ? (
        <ul className="card-grid mt-8 md:mt-12">
          {visible.map((country) => (
            <li key={country.alpha3Code} className="w-full max-w-[16.5rem] justify-self-center md:max-w-none">
              <CountryCard country={country} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-8 md:mt-12">
          <StatusMessage title={`No countries match "${query.trim()}"${regionLabel ? ` in ${regionLabel}` : ''}`} />
        </div>
      )}
    </div>
  );
}
