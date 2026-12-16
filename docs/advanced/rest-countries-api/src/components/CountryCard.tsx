import { Link } from 'react-router';
import { formatPopulation } from '../lib/format';
import type { Country } from '../lib/types';
import { InfoRow } from './InfoRow';

/**
 * One country in the home grid. The name is the only link, "stretched" over the whole card
 * with ::after: one tab stop, the name as link text, and the card is clickable everywhere.
 */
export function CountryCard({ country }: { country: Country }) {
  return (
    <article className="bg-element shadow-card hover:shadow-control has-[:focus-visible]:outline-ink relative h-full overflow-hidden rounded-[5px] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 motion-safe:transition motion-safe:duration-200 motion-safe:hover:-translate-y-1">
      {/* Decorative: the name next to it says which country it is. width/height reserve the space (no layout shift). */}
      <img
        src={country.flags.png}
        alt=""
        width={320}
        height={213}
        loading="lazy"
        decoding="async"
        className="bg-ink/5 h-40 w-full object-cover"
      />
      <div className="px-6 pt-6 pb-11">
        <h2 className="mb-4 text-lg leading-[1.625rem] font-extrabold">
          <Link
            to={`/country/${country.alpha3Code}`}
            // The ring is drawn by the <article> (has-[:focus-visible]), so the link draws none.
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {country.name}
          </Link>
        </h2>
        <dl className="text-sm leading-6">
          <InfoRow label="Population" value={formatPopulation(country.population)} />
          <InfoRow label="Region" value={country.region} />
          <InfoRow label="Capital" value={country.capital ?? 'N/A'} />
        </dl>
      </div>
    </article>
  );
}
