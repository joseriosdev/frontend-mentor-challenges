import { useId, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react'
import iconLoading from '@/assets/images/icon-loading.svg'
import iconSearch from '@/assets/images/icon-search.svg'
import { useCitySearch } from '@/hooks/useCitySearch'
import { placeLabel } from '@/lib/geocoding'
import type { Place } from '@/lib/types'
import styles from './SearchBar.module.scss'

type Props = { onSelect: (place: Place) => void; onSearch: (query: string) => void }

/**
 * Combobox with list autocomplete (WAI-ARIA APG). Like the day selector, focus never leaves the
 * input: aria-activedescendant tells assistive tech which suggestion the arrows are on.
 */
export function SearchBar({ onSelect, onSearch }: Props) {
  const id = useId()
  const inputId = `${id}-input`
  const listId = `${id}-list`
  const optionId = (i: number) => `${id}-option-${i}`

  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)

  // Closed → '' → no request. So choosing a place (which writes its label in the input) doesn't
  // search for "London, United Kingdom" in the background.
  const { status, suggestions } = useCitySearch(open ? query : '')
  const showList = open && (status === 'loading' || suggestions.length > 0)
  const count = status === 'done' ? suggestions.length : 0
  // Derived: an index from an older, longer list counts as "none"
  const activeIndex = active < count ? active : -1

  function close() {
    setOpen(false)
    setActive(-1)
  }

  function select(place: Place) {
    onSelect(place)
    setQuery(placeLabel(place))
    close()
  }

  function onChange(event: ChangeEvent<HTMLInputElement>) {
    setQuery(event.target.value)
    setOpen(true)
    setActive(-1)
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault() // keep the caret where it is
        if (!showList) {
          setOpen(true) // reopen the list for the current text
          return
        }
        if (count === 0) return
        const down = event.key === 'ArrowDown'
        if (activeIndex === -1) setActive(down ? 0 : count - 1) // from "none": first or last
        else setActive((activeIndex + (down ? 1 : -1) + count) % count) // wraps at both ends
        return
      }
      case 'Enter':
        if (showList && activeIndex >= 0) {
          event.preventDefault() // pick the option instead of submitting the form
          select(suggestions[activeIndex])
        }
        return
      case 'Escape':
        // First Escape closes the list, a second one clears the text (APG combobox)
        if (showList) close()
        else setQuery('')
        return
    }
  }

  // The Search button, or Enter with no highlighted option (Enter on an option is handled in
  // onKeyDown and never reaches the form). Empty text does nothing: focus stays where it is.
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault() // a JS app: no page reload
    const text = query.trim()
    if (!text) return
    onSearch(text)
    close()
  }

  return (
    <search className={styles.search}>
      <form className={styles.form} onSubmit={onSubmit}>
        <label htmlFor={inputId} className="visually-hidden">
          Search for a place
        </label>
        <div className={styles.field}>
          <img src={iconSearch} alt="" className={styles.searchIcon} />
          <input
            id={inputId}
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={showList}
            aria-controls={listId}
            aria-activedescendant={activeIndex >= 0 ? optionId(activeIndex) : undefined}
            autoComplete="off"
            spellCheck={false}
            placeholder="Search for a place..."
            className={styles.input}
            value={query}
            onChange={onChange}
            onKeyDown={onKeyDown}
            // The list only opens while the input has focus, so losing focus (a click elsewhere,
            // Tab) is the one place to close it
            onBlur={close}
          />
          {showList && (
            <ul id={listId} role="listbox" aria-label="Suggestions" className={styles.list}>
              {status === 'loading' ? (
                <li className={styles.progress} aria-disabled="true">
                  <img src={iconLoading} alt="" className={styles.spinner} />
                  Search in progress
                </li>
              ) : (
                suggestions.map((place, i) => (
                  <li
                    key={place.id}
                    id={optionId(i)}
                    role="option"
                    aria-selected={i === activeIndex}
                    className={`${styles.option} ${i === activeIndex ? styles.active : ''}`}
                    // preventDefault: the input keeps focus, so its blur doesn't close the list
                    // before the click lands
                    onPointerDown={(e) => e.preventDefault()}
                    onPointerMove={() => setActive(i)}
                    onClick={() => select(place)}
                  >
                    {placeLabel(place)}
                    {place.admin1 && <span className={styles.region}>{place.admin1}</span>}
                  </li>
                ))
              )}
            </ul>
          )}
        </div>
        <button type="submit" className={styles.submit}>
          Search
        </button>
      </form>
    </search>
  )
}
