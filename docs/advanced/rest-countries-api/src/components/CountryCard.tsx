import { formatPopulation } from '../lib/format';
import type { Country } from '../lib/types';

/** One country in the home grid: flag, name and three facts. (T2 turns the name into a stretched link.) */
export function CountryCard({ country }: { country: Country }) {
  const facts: [label: string, value: string][] = [
    ['Population', formatPopulation(country.population)],
    ['Region', country.region],
    ['Capital', country.capital ?? 'N/A'],
  ];
  return (
    <article className="bg-element shadow-card relative h-full overflow-hidden rounded-[5px] motion-safe:transition motion-safe:duration-200 hover:shadow-control motion-safe:hover:-translate-y-1">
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
        <h2 className="mb-4 text-lg leading-[1.625rem] font-extrabold">{country.name}</h2>
        <dl className="text-sm leading-6">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="inline font-semibold">{label}:</dt> <dd className="inline font-light">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </article>
  );
}
