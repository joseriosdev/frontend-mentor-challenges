import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { REGIONS } from '../lib/filter';
import { nextOptionIndex } from '../lib/listbox';
import type { Region } from '../lib/types';

interface RegionFilterProps {
  value: Region | null;
  onChange: (region: Region | null) => void;
}

/** "All regions" first, so a filter can be cleared; then the five regions. */
const OPTIONS: { value: Region | null; label: string }[] = [
  { value: null, label: 'All regions' },
  ...REGIONS.map(({ value, label }) => ({ value, label })),
];

/**
 * Select-only combobox (WAI-ARIA listbox pattern): a button opens a role="listbox" popup that
 * takes focus and points at the active option with aria-activedescendant.
 */
export function RegionFilter({ value, onChange }: RegionFilterProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selectedIndex = OPTIONS.findIndex((o) => o.value === value);
  const buttonLabel = value === null ? 'Filter by Region' : OPTIONS[selectedIndex].label;

  function openList() {
    setActiveIndex(selectedIndex);
    setOpen(true);
  }

  function close({ returnFocus }: { returnFocus: boolean }) {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  }

  function select(index: number) {
    onChange(OPTIONS[index].value);
    close({ returnFocus: true });
  }

  // Focus moves into the list when it opens (after the <ul> exists).
  useEffect(() => {
    if (open) listRef.current?.focus();
  }, [open]);

  // Keep the active option visible if the list ever scrolls.
  useEffect(() => {
    if (open) document.getElementById(`region-option-${activeIndex}`)?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

  // A press anywhere outside the widget closes it (focus stays where the user clicked).
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  function onButtonKeyDown(event: KeyboardEvent) {
    // Enter and Space already turn into a click on a native <button>.
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      openList();
    }
  }

  function onListKeyDown(event: KeyboardEvent) {
    const next = nextOptionIndex(event.key, activeIndex, OPTIONS.length);
    if (next !== null) {
      event.preventDefault();
      setActiveIndex(next);
      return;
    }
    switch (event.key) {
      case 'Enter':
      case ' ':
        event.preventDefault();
        select(activeIndex);
        break;
      case 'Escape':
        event.preventDefault();
        close({ returnFocus: true });
        break;
      case 'Tab':
        // The focused <ul> is removed before the browser moves focus, which would drop focus to
        // <body>. Focus the button first (no preventDefault), so Tab continues from there.
        close({ returnFocus: true });
        break;
    }
  }

  return (
    <div ref={wrapperRef} className="relative w-50 text-xs font-light md:text-sm">
      <span id="region-label" className="sr-only">
        Filter by region
      </span>
      <button
        ref={buttonRef}
        id="region-button"
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="region-listbox"
        // With nothing selected the visible text already says "Filter by Region"; don't repeat it.
        aria-labelledby={value === null ? 'region-button' : 'region-label region-button'}
        onClick={() => (open ? close({ returnFocus: true }) : openList())}
        onKeyDown={onButtonKeyDown}
        className="bg-element shadow-control hover:bg-ink/5 flex h-12 w-full items-center justify-between rounded-[5px] px-6 motion-safe:transition-colors md:h-14"
      >
        {buttonLabel}
        <ChevronDown
          aria-hidden="true"
          className={`size-4 motion-safe:transition-transform ${open ? 'rotate-180' : ''}`}
          strokeWidth={2.5}
        />
      </button>
      {open && (
        <ul
          ref={listRef}
          id="region-listbox"
          role="listbox"
          tabIndex={-1}
          aria-labelledby="region-label"
          aria-activedescendant={`region-option-${activeIndex}`}
          onKeyDown={onListKeyDown}
          className="bg-element shadow-control absolute z-10 mt-1 w-full rounded-[5px] py-4 focus:outline-none"
        >
          {OPTIONS.map((option, index) => (
            // Keyboard handling lives on the listbox (aria-activedescendant), as the pattern requires.
            // oxlint-disable-next-line jsx-a11y/click-events-have-key-events
            <li
              key={option.label}
              id={`region-option-${index}`}
              role="option"
              aria-selected={option.value === value}
              onClick={() => select(index)}
              onPointerMove={() => setActiveIndex(index)}
              className={`cursor-pointer px-6 py-1 ${index === activeIndex ? 'bg-ink/10' : ''} ${
                option.value === value ? 'font-semibold' : ''
              }`}
            >
              {option.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
