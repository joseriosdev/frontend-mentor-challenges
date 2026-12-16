import { useState, type FormEvent } from 'react'
import { parseQuery } from '../lib/query'
import type { LookupQuery } from '../lib/types'
import ArrowIcon from './ArrowIcon'

type Props = {
  onSearch: (query: LookupQuery) => void
  pending: boolean
}

const MESSAGES = {
  empty: 'Please enter an IP address or domain',
  invalid: 'Enter a valid IP address (e.g. 8.8.8.8) or domain (e.g. example.com)',
}

// onSubmit + a controlled input, not a React 19 form `action`: an action resets the
// form after it runs, so the typed text would vanish when it is invalid.
export default function SearchForm({ onSearch, pending }: Props) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = parseQuery(text)
    if (parsed.kind === 'empty' || parsed.kind === 'invalid') {
      setError(MESSAGES[parsed.kind]) // invalid input never reaches the API
      return
    }
    setError(null)
    onSearch(parsed)
  }

  return (
    <form role="search" noValidate onSubmit={handleSubmit} className="w-full max-w-[34.6875rem]">
      <label htmlFor="query" className="sr-only">
        Search for any IP address or domain
      </label>
      {/* The focus ring goes around the whole group (input + button), drawn on the wrapper. */}
      <div className="flex h-[58px] rounded-[15px] has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-white">
        <input
          id="query"
          name="query"
          type="text"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="Search for any IP address or domain"
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            setError(null)
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'query-error' : undefined}
          className={`min-w-0 flex-1 cursor-pointer rounded-l-[15px] bg-white px-6 text-lg text-gray-950 placeholder:text-gray-400 ${
            // Outline by state only (red on error, none otherwise); the focus ring is on the wrapper.
            error ? 'outline-2 -outline-offset-2 outline-red-600' : 'outline-none'
          }`}
        />
        <button
          type="submit"
          aria-label="Search"
          aria-busy={pending}
          className="grid w-[58px] shrink-0 cursor-pointer place-items-center rounded-r-[15px] bg-black text-white hover:bg-gray-950 motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <ArrowIcon className={pending ? 'opacity-40' : undefined} />
        </button>
      </div>
      {error && (
        <p id="query-error" role="alert" className="mt-2 text-sm font-medium text-white">
          {error}
        </p>
      )}
    </form>
  )
}
