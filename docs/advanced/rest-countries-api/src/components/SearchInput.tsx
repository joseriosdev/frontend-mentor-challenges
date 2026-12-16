import { Search } from 'lucide-react';
import { useState } from 'react';
import { useNavigationType } from 'react-router';

interface SearchInputProps {
  /** The query in the URL. */
  value: string;
  onChange: (value: string) => void;
}

/**
 * Labelled search field. It owns the text it shows: setSearchParams is a router navigation,
 * so the URL (value) catches up asynchronously, and replies to earlier keystrokes can arrive
 * after newer ones. A field bound straight to the URL would lose characters.
 */
export function SearchInput({ value, onChange }: SearchInputProps) {
  const [text, setText] = useState(value);
  const navigationType = useNavigationType();

  // Adjust state during render (no effect): when the URL value or the way it changed is new,
  // decide whether the field follows it. The home page writes the URL with { replace: true },
  // so a REPLACE is (possibly a late) echo of typing: ignore it, whatever order it arrives in.
  // A PUSH (the home link) or a POP (Back / Forward) changed the URL from outside: show it.
  const [synced, setSynced] = useState({ value, navigationType });
  if (value !== synced.value || navigationType !== synced.navigationType) {
    setSynced({ value, navigationType });
    if (navigationType !== 'REPLACE') setText(value);
  }

  return (
    <form role="search" onSubmit={(event) => event.preventDefault()} className="relative w-full md:max-w-[30rem]">
      <label htmlFor="search" className="sr-only">
        Search for a country
      </label>
      <Search
        aria-hidden="true"
        className="text-grey-400 pointer-events-none absolute top-1/2 left-8 size-4 -translate-y-1/2 dark:text-white md:size-[1.125rem]"
        strokeWidth={2.5}
      />
      <input
        id="search"
        type="search"
        placeholder="Search for a country…"
        autoComplete="off"
        value={text}
        onChange={(event) => {
          const next = event.target.value;
          setText(next);
          onChange(next);
        }}
        className="bg-element shadow-control placeholder:text-input h-12 w-full rounded-[5px] pr-6 pl-[4.625rem] text-xs font-light motion-safe:transition-colors md:h-14 md:text-sm"
      />
    </form>
  );
}
