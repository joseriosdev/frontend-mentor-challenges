import { useMemo } from 'react';
import { useParams } from 'react-router';
import { InfoRow } from '../components/InfoRow';
import { useCountries } from '../hooks/useCountries';
import { toCountryDetail } from '../lib/detail';
import { NotFoundPage } from './NotFoundPage';

/** #/country/:code — one country's details. The code is matched case-insensitively. */
export function CountryPage() {
  const { code = '' } = useParams();
  const { byCode } = useCountries();
  const upperCode = code.toUpperCase();
  const country = byCode.get(upperCode);
  const detail = useMemo(() => (country ? toCountryDetail(country, byCode) : null), [country, byCode]);

  if (!detail) {
    return <NotFoundPage message={`We couldn't find a country with the code "${upperCode}".`} />;
  }

  return (
    // page-container gives 16px on mobile; the detail design uses 28px, so add 12px there only.
    <div className="page-container">
      <div className="px-3 pt-10 md:px-0 lg:pt-20">
        <article className="mt-16 lg:mt-20 lg:grid lg:grid-cols-2 lg:items-center lg:gap-x-[7.5rem]">
          {/* Own aspect ratio (no cropping); width/height give the box a ratio until the SVG loads. */}
          <img
            src={detail.flag.src}
            alt={detail.flag.alt}
            width={560}
            height={400}
            className="h-auto w-full max-w-[35rem] shadow-card"
          />
          <div className="mt-11 lg:mt-0">
            <h1 className="text-[1.375rem] leading-tight font-extrabold lg:text-[2rem]">{detail.name}</h1>
            <div className="mt-4 grid gap-8 text-sm leading-8 md:mt-6 md:grid-cols-2 md:gap-x-10 lg:mt-7 lg:text-base">
              <dl>
                <InfoRow label="Native Name" value={detail.nativeName} />
                <InfoRow label="Population" value={detail.population} />
                <InfoRow label="Region" value={detail.region} />
                <InfoRow label="Sub Region" value={detail.subregion} />
                <InfoRow label="Capital" value={detail.capital} />
              </dl>
              <dl>
                <InfoRow label="Top Level Domain" value={detail.topLevelDomain} />
                <InfoRow label="Currencies" value={detail.currencies} />
                <InfoRow label="Languages" value={detail.languages} />
              </dl>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
