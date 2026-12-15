import { Search, X } from 'lucide-react';
import { useEffect, useEffectEvent, useId, useRef, useState, type FocusEvent, type FormEvent, type KeyboardEvent } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { usePrefs } from '@/hooks/usePrefs.ts';
import { withRecentSearch } from '@/lib/prefs.ts';
import styles from './SearchBox.module.scss';

export const SEARCH_PATH = '/app/search';

/** "/" outside a text field, with no modifier and no modal open, focuses search. */
function isSearchShortcut(event: globalThis.KeyboardEvent): boolean {
  if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return false;
  const target = event.target as HTMLElement | null;
  if (target?.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return false;
  return !document.querySelector('dialog[open]');
}

/**
 * The top bar search. On the search page the URL holds the query: typing
 * updates ?q= in place (replace, so Back doesn't walk every keystroke) and
 * the results follow it. Elsewhere it is a draft until submitted, which opens
 * the search page. Below md it is an icon that expands over the logo.
 */
export function SearchBox() {
  const location = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { prefs, dispatch } = usePrefs();
  const inputId = useId();
  const formId = useId();
  const input = useRef<HTMLInputElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const container = useRef<HTMLDivElement>(null);

  const onSearchPage = location.pathname === SEARCH_PATH;
  const [draft, setDraft] = useState('');
  const [open, setOpen] = useState(false);
  // On the search page the field is the page's input, so it stays expanded
  const expanded = open || onSearchPage;
  const value = onSearchPage ? (params.get('q') ?? '') : draft;

  function change(next: string) {
    if (!onSearchPage) return setDraft(next);
    setParams(
      (current) => {
        const updated = new URLSearchParams(current);
        if (next) updated.set('q', next);
        else updated.delete('q');
        return updated;
      },
      { replace: true },
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = value.trim();
    if (!query) return;
    dispatch({ type: 'prefsChanged', patch: { recentSearches: withRecentSearch(prefs.recentSearches, query) } });
    if (onSearchPage) return; // the results already follow the field
    navigate(`${SEARCH_PATH}?q=${encodeURIComponent(query)}`);
    setDraft('');
    setOpen(false);
  }

  // Focus follows the expanded state: into the field when it opens, back to
  // the toggle when the user closes it (not when it closes on blur)
  const returnFocus = useRef(false);
  useEffect(() => {
    if (open) input.current?.focus();
    else if (returnFocus.current) toggle.current?.focus();
    returnFocus.current = false;
  }, [open]);

  function collapse() {
    returnFocus.current = true;
    setDraft('');
    setOpen(false);
  }

  // Escape clears the text; on an empty mobile field it closes it
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Escape') return;
    event.preventDefault(); // we clear it ourselves, the same in every browser
    if (value) change('');
    else if (open && !onSearchPage) collapse();
  }

  // An empty expanded field closes when focus leaves the whole search box
  function onBlur(event: FocusEvent<HTMLDivElement>) {
    if (container.current?.contains(event.relatedTarget as Node | null)) return;
    if (!value && !onSearchPage) setOpen(false);
  }

  // One listener for the page's lifetime; the Effect Event sees fresh state
  const onShortcut = useEffectEvent((event: globalThis.KeyboardEvent) => {
    if (!isSearchShortcut(event)) return;
    event.preventDefault(); // don't type the "/" into the field
    if (open || input.current?.checkVisibility()) input.current?.focus();
    else setOpen(true); // mobile: the effect above focuses it once it shows
  });
  useEffect(() => {
    const listener = (event: globalThis.KeyboardEvent) => onShortcut(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  return (
    <div ref={container} className={styles.searchBox} data-search-open={expanded} onBlur={onBlur}>
      <button
        ref={toggle}
        type="button"
        className={styles.toggle}
        aria-label="Search"
        aria-expanded={expanded}
        aria-controls={formId}
        onClick={() => setOpen(true)}
      >
        <Search size={20} aria-hidden="true" />
      </button>
      <form id={formId} role="search" className={styles.form} onSubmit={submit}>
        <label htmlFor={inputId} className="visually-hidden">
          Search articles
        </label>
        <Search size={16} aria-hidden="true" className={styles.icon} />
        <input
          ref={input}
          id={inputId}
          type="search"
          className={styles.input}
          placeholder="Search articles…"
          autoComplete="off"
          enterKeyHint="search"
          value={value}
          onChange={(event) => change(event.target.value)}
          onKeyDown={onKeyDown}
        />
        <kbd className={styles.hint} aria-hidden="true">
          /
        </kbd>
      </form>
      {open && !onSearchPage && (
        <button type="button" className={styles.close} aria-label="Close search" onClick={collapse}>
          <X size={20} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
