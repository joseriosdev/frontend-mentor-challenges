import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface SearchInputProps {
  /** The query in the URL. */
  value: string;
  onChange: (value: string) => void;
}

/**
 * Labelled search field. It owns the text it shows: the URL (value) updates asynchronously,
 * because setSearchParams is a router navigation, and a field bound straight to it could drop
 * keystrokes or jump the cursor. It adopts value only when the URL changes from outside.
 */
export function SearchInput({ value, onChange }: SearchInputProps) {
  const [text, setText] = useState(value);
  const lastSent = useRef(value);

  useEffect(() => {
    // Our own updates come back as value === lastSent: ignore them. Anything else
    // (the home link clearing ?q=) is an outside change the field must show.
    if (value !== lastSent.current) {
      lastSent.current = value;
      setText(value);
    }
  }, [value]);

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
          lastSent.current = next;
          onChange(next);
        }}
        className="bg-element shadow-control placeholder:text-input h-12 w-full rounded-[5px] pr-6 pl-[4.625rem] text-xs font-light motion-safe:transition-colors md:h-14 md:text-sm"
      />
    </form>
  );
}
