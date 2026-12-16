import { Link } from 'react-router';
import type { CountryDetail } from '../lib/types';

/** "Border Countries:" with one chip link per neighbour, or a note when there are none. */
export function BorderList({ borders }: { borders: CountryDetail['borders'] }) {
  return (
    <section aria-labelledby="borders-heading" className="mt-8 lg:mt-[4.25rem] lg:flex lg:items-baseline lg:gap-4">
      <h2 id="borders-heading" className="shrink-0 text-base font-semibold">
        Border Countries:
      </h2>
      {borders.length > 0 ? (
        <ul className="mt-4 flex flex-wrap gap-2.5 lg:mt-0">
          {borders.map(({ code, name }) => (
            <li key={code}>
              <Link
                to={`/country/${code}`}
                className="bg-element shadow-chip hover:bg-element-hover inline-block min-w-24 rounded-[2px] px-4 py-1 text-center text-xs font-light motion-safe:transition-colors lg:text-sm"
              >
                {name}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm font-light lg:mt-0 lg:text-base">None (island or no land borders)</p>
      )}
    </section>
  );
}
