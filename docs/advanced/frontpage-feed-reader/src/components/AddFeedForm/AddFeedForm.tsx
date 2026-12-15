import { CheckCircle2 } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';
import { Link } from 'react-router';
import { FeedIcon } from '@/components/FeedIcon/FeedIcon.tsx';
import { useAnnounce } from '@/hooks/useAnnounce.ts';
import { useLibrary } from '@/hooks/useLibrary.ts';
import { addFeedErrorMessage, checkFeed } from '@/lib/add-feed.ts';
import { addFeed } from '@/lib/db.ts';
import { existingCategoryId, feedTitle } from '@/lib/library.ts';
import type { Feed } from '@/lib/types.ts';
import styles from './AddFeedForm.module.scss';

const HINT_ID = 'feed-url-hint';
const ERROR_ID = 'feed-url-error';

/** One value, so "checking" and "showing an error" can never both be true. */
type FormState =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'error'; message: string }
  | { status: 'added'; feed: Feed; itemCount: number };

interface AddFeedFormProps {
  /** The page focuses it for #add (the top bar's "+") */
  inputRef: RefObject<HTMLInputElement | null>;
}

/**
 * Add a feed by URL. The address is validated, checked against the feeds we
 * follow, fetched and parsed before anything is saved, so a feed is only
 * added once we know it works. Errors stay next to the field (linked with
 * aria-describedby), the typed text is kept, and focus returns to the field.
 */
export function AddFeedForm({ inputRef }: AddFeedFormProps) {
  const { state, dispatch } = useLibrary();
  const announce = useAnnounce();
  const [url, setUrl] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [form, setForm] = useState<FormState>({ status: 'idle' });
  const checking = form.status === 'checking';
  // Derived, not stored: a category deleted while it is selected reads as Uncategorized
  const selectedCategory = existingCategoryId(state.categories, categoryId) ?? '';

  // Leaving the page mid-check cancels the request
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);

  function fail(message: string) {
    setForm({ status: 'error', message });
    inputRef.current?.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (checking) return;
    setForm({ status: 'checking' });
    controller.current = new AbortController();

    let checked;
    try {
      checked = await checkFeed(url, {
        categoryId: selectedCategory || null,
        existing: Object.values(state.feeds),
        now: new Date().toISOString(),
        signal: controller.current.signal,
      });
    } catch {
      return; // aborted: the page is gone, nothing to update
    }
    if (!checked.ok) return fail(addFeedErrorMessage(checked.error));

    const saved = await addFeed(checked.feed, checked.items, checked.contents).catch(() => null);
    if (!saved) return fail("Couldn't save the feed. Try again");
    if (!saved.ok) return fail(`You already follow ${feedTitle(checked.feed)}`);

    dispatch({ type: 'feedAdded', feed: checked.feed, items: saved.items });
    setForm({ status: 'added', feed: checked.feed, itemCount: saved.items.length });
    setUrl('');
    announce(`Added ${feedTitle(checked.feed)}`);
  }

  const error = form.status === 'error' ? form.message : null;

  return (
    <div className={styles.wrapper}>
      <form className={styles.form} noValidate onSubmit={(event) => void submit(event)}>
        {/* noValidate: our specific, linked message replaces the browser's tooltip */}
        <div className={styles.field}>
          <label htmlFor="feed-url" className={styles.label}>
            Feed URL
          </label>
          <input
            ref={inputRef}
            id="feed-url"
            name="url"
            type="url"
            inputMode="url"
            autoComplete="url"
            spellCheck={false}
            className={styles.input}
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            aria-required="true"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${HINT_ID} ${ERROR_ID}` : HINT_ID}
          />
          <p id={HINT_ID} className={styles.hint}>
            Paste the RSS or Atom address, e.g. https://css-tricks.com/feed/
          </p>
          {error && (
            <p id={ERROR_ID} className={styles.error}>
              {error}
            </p>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor="feed-category" className={styles.label}>
            Category
          </label>
          <select
            id="feed-category"
            className={styles.select}
            value={selectedCategory}
            onChange={(event) => setCategoryId(event.target.value)}
          >
            <option value="">Uncategorized</option>
            {state.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <button type="submit" className={styles.submit} aria-disabled={checking}>
          {checking ? 'Checking feed…' : 'Add feed'}
        </button>
      </form>

      {form.status === 'added' && <AddedFeed feed={form.feed} itemCount={form.itemCount} />}
    </div>
  );
}

/** The preview after a successful add: what was found, and where it went. */
function AddedFeed({ feed, itemCount }: { feed: Feed; itemCount: number }) {
  const { state } = useLibrary();
  const category = state.categories.find((c) => c.id === feed.categoryId);
  const title = feedTitle(feed);
  return (
    <section className={styles.preview} aria-labelledby="added-feed-title">
      <FeedIcon title={title} iconUrl={feed.iconUrl} size={2.5} />
      <div className={styles.previewBody}>
        <p className={styles.previewStatus}>
          <CheckCircle2 size={16} aria-hidden="true" />
          Added
        </p>
        <h3 id="added-feed-title" className={styles.previewTitle}>
          {title}
        </h3>
        {feed.description && <p className={styles.previewText}>{feed.description}</p>}
        <p className={styles.previewMeta}>
          {itemCount} {itemCount === 1 ? 'item' : 'items'} · {category?.name ?? 'Uncategorized'}
        </p>
        <Link to={`/app/feed/${feed.id}`} className={styles.previewLink}>
          Read {title}
        </Link>
      </div>
    </section>
  );
}
