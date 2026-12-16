import { Suspense, use, useState, useTransition } from 'react'
import { fetchLocation } from '../lib/lookup'
import { sameQuery } from '../lib/query'
import { INITIAL_STATE, nextState } from '../lib/state'
import type { LookupQuery, TrackerState } from '../lib/types'
import InfoCard from './InfoCard'
import SearchForm from './SearchForm'

/** The next state, built on the previous one (it needs the last good location). */
function lookup(query: LookupQuery, prev: Promise<TrackerState>): Promise<TrackerState> {
  return prev.then(async (state) => {
    // Same query as the last successful one: nothing new to show, so no request.
    // After a failure the same query runs again (a retry).
    if (state.result.ok && state.query && sameQuery(query, state.query)) return state
    return nextState(state, await fetchLocation(query), query)
  })
}

type ResultProps = { promise: Promise<TrackerState>; pending: boolean }

function CardResult({ promise, pending }: ResultProps) {
  const { result } = use(promise) // suspends until the lookup settles (it never rejects)
  return result.ok ? (
    <InfoCard info={result.data} pending={pending} />
  ) : (
    <InfoCard error={result.message} pending={pending} />
  )
}

export default function Tracker() {
  // The promise lives in state: created once here (lazy initializer) or in the event
  // handler, never during render, so use() always gets the same object back.
  const [statePromise, setStatePromise] = useState(() =>
    lookup({ kind: 'self' }, Promise.resolve(INITIAL_STATE)),
  )
  const [isPending, startTransition] = useTransition()

  function handleSearch(query: LookupQuery) {
    // Inside a transition React keeps the old card on screen (isPending = true)
    // instead of falling back to the skeleton, and the newest search always wins.
    // The current promise is passed directly, not through an updater function:
    // updaters must be pure (StrictMode calls them twice), and lookup() fetches.
    startTransition(() => setStatePromise(lookup(query, statePromise)))
  }

  return (
    <>
      <div className="absolute inset-x-0 top-[84px] z-[1100] flex flex-col items-center gap-6 px-6 lg:top-[94px] lg:gap-12">
        <SearchForm onSearch={handleSearch} pending={isPending} />
        <Suspense fallback={<InfoCard loading />}>
          <CardResult promise={statePromise} pending={isPending} />
        </Suspense>
      </div>
      <div className="min-h-[300px] flex-1 bg-[#e5e3df]" />
    </>
  )
}
