import { PageFrame } from '../components/PageFrame';

/** HydrateFallback of the root route: shown while data.json loads (the Layout isn't rendered yet). */
export function LoadingPage() {
  return (
    <PageFrame>
      <p role="status" className="mb-10 text-sm font-semibold md:mb-12">
        Loading countries…
      </p>
      <ul aria-hidden="true" className="card-grid">
        {Array.from({ length: 8 }, (_, i) => (
          <li
            key={i}
            className="bg-element shadow-card w-full max-w-[16.5rem] justify-self-center overflow-hidden rounded-[5px] motion-safe:animate-pulse md:max-w-none"
          >
            <div className="bg-ink/10 h-40" />
            <div className="space-y-3 px-6 pt-6 pb-11">
              <div className="bg-ink/10 h-5 w-2/3 rounded-sm" />
              <div className="bg-ink/10 h-3 w-1/2 rounded-sm" />
              <div className="bg-ink/10 h-3 w-1/3 rounded-sm" />
              <div className="bg-ink/10 h-3 w-2/5 rounded-sm" />
            </div>
          </li>
        ))}
      </ul>
    </PageFrame>
  );
}
