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
 *
 * The field always shows its own state (`text`), never the URL directly: a
 * router navigation lands a moment after the keystroke, and a field rendered
 * from the URL would be reset to the old value in between, dropping typed
 * characters. The URL flows back into the field only while it isn't being
 * edited (a recent search, Back/Forward, a submit from another page).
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
  const urlQuery = onSearchPage ? (params.get('q') ?? '') : '';
  const [text, setText] = useState(urlQuery);
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false);
  // On the search page the field is the page's input, so it stays expanded
  const expanded = open || onSearchPage;

  // Following the URL, adjusted during render (React's pattern for state that
  // tracks a changing input; no effect, no extra paint with the old text):
  // a new page starts from its own query (none outside search); on the
  // search page, outside changes win only while the field isn't being edited.
  const [path, setPath] = useState(location.pathname);
  if (location.pathname !== path) {
    setPath(location.pathname);
    setText(urlQuery);
  } else if (onSearchPage && !editing && text !== urlQuery) {
    setText(urlQuery);
  }

  function change(next: string) {
    setText(next);
    if (!onSearchPage) return;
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
    const query = text.trim();
    if (!query) return;
    dispatch({ type: 'prefsChanged', patch: { recentSearches: withRecentSearch(prefs.recentSearches, query) } });
    if (onSearchPage) return; // the results already follow the field
    navigate(`${SEARCH_PATH}?q=${encodeURIComponent(query)}`);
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
    setText('');
    setOpen(false);
  }

  // Escape clears the text; on an empty mobile field it closes it
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Escape') return;
    event.preventDefault(); // we clear it ourselves, the same in every browser
    if (text) change('');
    else if (open && !onSearchPage) collapse();
  }

  // An empty expanded field closes when focus leaves the whole search box
  function onBlur(event: FocusEvent<HTMLDivElement>) {
    if (container.current?.contains(event.relatedTarget as Node | null)) return;
    if (!text && !onSearchPage) setOpen(false);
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
          value={text}
          onChange={(event) => change(event.target.value)}
          onFocus={() => setEditing(true)}
          onBlur={() => setEditing(false)}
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
