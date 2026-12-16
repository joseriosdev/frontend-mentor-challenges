import type { LocationInfo } from '../lib/types'

type Props = {
  info?: LocationInfo
  error?: string
  pending?: boolean
  loading?: boolean
}

const FACTS = [
  { label: 'IP Address', key: 'ip' },
  { label: 'Location', key: 'location' },
  { label: 'Timezone', key: 'timezone' },
  { label: 'ISP', key: 'isp' },
] as const

export default function InfoCard({ info, error, pending = false, loading = false }: Props) {
  return (
    <section
      aria-labelledby="results-heading"
      aria-live="polite"
      aria-busy={pending || loading}
      className={`w-full rounded-[15px] bg-white px-6 py-[26px] shadow-[0_50px_50px_-25px_hsl(0_0%_0%/0.1)] motion-safe:transition-opacity md:max-w-[44rem] md:p-8 lg:min-h-[10.25rem] lg:max-w-[69.375rem] lg:py-[37px] ${
        pending ? 'opacity-60' : ''
      }`}
    >
      <h2 id="results-heading" className="sr-only">
        Search result
      </h2>
      {error ? (
        <p className="flex min-h-[7rem] items-center justify-center text-center text-lg font-medium text-gray-950 lg:min-h-[4.6875rem]">
          {error}
        </p>
      ) : (
        <dl className="grid gap-6 text-center md:grid-cols-2 md:text-left lg:grid-cols-4 lg:gap-0">
          {FACTS.map(({ label, key }, index) => (
            <div key={key} className={index > 0 ? 'lg:border-l lg:border-gray-200 lg:pl-8' : 'lg:pr-8'}>
              <dt className="text-[0.625rem] font-bold tracking-[0.15em] text-gray-500 uppercase lg:text-xs">
                {label}
              </dt>
              <dd className="mt-2 text-xl leading-[1.2] font-medium wrap-anywhere text-gray-950 lg:mt-3 lg:pr-4 lg:text-[1.625rem]">
                {loading ? (
                  <span className="mx-auto block h-[1.2em] w-3/4 rounded bg-gray-200 motion-safe:animate-pulse md:mx-0">
                    <span className="sr-only">Loading</span>
                  </span>
                ) : (
                  (info?.[key] ?? '—')
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}
