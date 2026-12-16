import { ArrowLeft } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { BorderList } from '../components/BorderList';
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
  const navigate = useNavigate();
  const location = useLocation();
  const headingRef = useRef<HTMLHeadingElement>(null);

  // A new country (also border → border, where this component is reused): move focus to its
  // name so screen-reader users hear where they are. ScrollRestoration owns the scrolling.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [upperCode]);

  function goBack() {
    // 'default' = the first entry of this visit (a deep link): there's no in-app page to go back to.
    if (location.key !== 'default') navigate(-1);
    else navigate('/');
  }

  if (!detail) {
    return <NotFoundPage message={`We couldn't find a country with the code "${upperCode}".`} />;
  }

  return (
    // page-container gives 16px on mobile; the detail design uses 28px, so add 12px there only.
    <div className="page-container">
      <title>{`${detail.name} | REST Countries`}</title>
      <div className="px-3 pt-10 md:px-0 lg:pt-20">
        <button
          type="button"
          onClick={goBack}
          className="bg-element shadow-chip hover:bg-element-hover flex items-center gap-2 rounded-md px-6 py-1.5 text-sm font-light motion-safe:transition-colors lg:px-8 lg:py-2.5 lg:text-base"
        >
          <ArrowLeft aria-hidden="true" className="size-4 lg:size-5" />
          Back
        </button>
        <article className="mt-16 lg:mt-20 lg:grid lg:grid-cols-2 lg:items-center lg:gap-x-[7.5rem]">
          {/* Own aspect ratio (no cropping); width/height give the box a ratio until the SVG loads. */}
          <img
            src={detail.flag.src}
            alt={detail.flag.alt}
            width={560}
            height={400}
            className="drop-shadow-flag h-auto w-full max-w-[35rem]"
          />
          <div className="mt-11 lg:mt-0">
            {/* tabIndex -1: focusable by script only; no ring for that programmatic focus */}
            <h1 ref={headingRef} tabIndex={-1} className="text-[1.375rem] leading-tight font-extrabold focus:outline-none lg:text-[2rem]">
              {detail.name}
            </h1>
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
            <BorderList borders={detail.borders} />
          </div>
        </article>
      </div>
    </div>
  );
}
