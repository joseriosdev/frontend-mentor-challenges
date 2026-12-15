import { Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { FeedIcon } from '@/components/FeedIcon/FeedIcon.tsx';
import { HealthBadge } from '@/components/HealthBadge/HealthBadge.tsx';
import { formatRelativeTime } from '@/lib/format.ts';
import { existingCategoryId, feedTitle, type FeedEdit } from '@/lib/library.ts';
import type { Category, Feed, FeedHealth } from '@/lib/types.ts';
import styles from './FeedRow.module.scss';

interface FeedRowProps {
  feed: Feed;
  categories: Category[];
  health: FeedHealth;
  healthText: string;
  itemCount: number;
  unread: number;
  fetching: boolean;
  now: number;
  /** The page focuses this id after Save */
  editButtonId: string;
  onSave: (patch: FeedEdit) => void;
  onRetry: () => void;
  onRemove: () => void;
}

/**
 * One followed feed: who it is, how it's doing, and what you can do with it.
 * "Edit" swaps the row for an inline form (a routine change: no modal).
 * Focus goes into the form, and back to "Edit" after Cancel. After Save the
 * page does it (by editButtonId): a new category moves the row into another
 * group's list, so React mounts a new row and this one's ref is gone.
 */
export function FeedRow(props: FeedRowProps) {
  const { feed, categories, health, healthText, itemCount, unread, fetching, now, editButtonId, onSave, onRetry, onRemove } = props;
  const [editing, setEditing] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);
  const title = feedTitle(feed);

  // Back from the form (Cancel, Escape): focus "Edit" again, not on mount
  useEffect(() => {
    if (wasEditing.current && !editing) editButton.current?.focus();
    wasEditing.current = editing;
  }, [editing]);

  if (editing) {
    return (
      <li className={styles.row}>
        <EditFeedForm
          feed={feed}
          categories={categories}
          onSave={(patch) => {
            onSave(patch);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      </li>
    );
  }

  const status =
    health === 'error'
      ? feed.lastSuccessAt
        ? `Last success ${formatRelativeTime(feed.lastSuccessAt, now)}`
        : 'No successful fetch yet'
      : feed.lastFetchedAt
        ? `Last fetched ${formatRelativeTime(feed.lastFetchedAt, now)}`
        : 'Not fetched yet';

  return (
    <li className={styles.row}>
      <div className={styles.info}>
        <FeedIcon title={title} iconUrl={feed.iconUrl} size={1.5} />
        <div className={styles.names}>
          <h4 className={styles.title}>{title}</h4>
          {feed.customTitle && feed.customTitle !== feed.title && (
            <p className={styles.original}>Original: {feed.title}</p>
          )}
          <p className={styles.url} title={feed.url}>
            {feed.url.replace(/^https?:\/\//, '')}
          </p>
        </div>
      </div>

      <div className={styles.status}>
        <HealthBadge health={health} label={healthText} />
        <p className={styles.meta}>
          {status} · {itemCount} {itemCount === 1 ? 'item' : 'items'} · {unread} unread
        </p>
      </div>

      {/* Visible verb first, then the feed's name for screen readers:
          "Edit CSS-Tricks" (the name starts with what's on screen) */}
      <div className={styles.actions}>
        <button ref={editButton} id={editButtonId} type="button" className={styles.action} onClick={() => setEditing(true)}>
          <Pencil size={16} aria-hidden="true" />
          Edit<span className="visually-hidden"> {title}</span>
        </button>
        {health === 'error' && (
          <button
            type="button"
            className={styles.action}
            aria-busy={fetching}
            aria-disabled={fetching}
            onClick={() => {
              if (!fetching) onRetry();
            }}
          >
            <RefreshCw size={16} aria-hidden="true" className={fetching ? styles.spin : undefined} />
            Retry now<span className="visually-hidden"> {title}</span>
          </button>
        )}
        <button type="button" className={`${styles.action} ${styles.danger}`} onClick={onRemove}>
          <Trash2 size={16} aria-hidden="true" />
          Remove<span className="visually-hidden"> {title}</span>
        </button>
      </div>
    </li>
  );
}

interface EditFeedFormProps {
  feed: Feed;
  categories: Category[];
  onSave: (patch: FeedEdit) => void;
  onCancel: () => void;
}

/** Title + category. An empty title (or the feed's own) means "use the feed's title". */
function EditFeedForm({ feed, categories, onSave, onCancel }: EditFeedFormProps) {
  const [title, setTitle] = useState(feedTitle(feed));
  const [categoryId, setCategoryId] = useState(feed.categoryId ?? '');
  // Derived, not stored: a category deleted while the form is open reads as Uncategorized
  const selectedCategory = existingCategoryId(categories, categoryId) ?? '';
  const titleInput = useRef<HTMLInputElement>(null);
  const ids = `edit-${feed.id}`;

  useEffect(() => {
    titleInput.current?.focus();
    titleInput.current?.select();
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = title.trim();
    onSave({
      customTitle: trimmed && trimmed !== feed.title ? trimmed : undefined,
      categoryId: selectedCategory || null,
    });
  }

  function cancelOnEscape(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      onCancel();
    }
  }

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Escape pressed in the inputs bubbles up here; Cancel is the visible equivalent
    <form className={styles.edit} aria-label={`Edit ${feedTitle(feed)}`} onSubmit={submit} onKeyDown={cancelOnEscape}>
      <div className={styles.field}>
        <label htmlFor={`${ids}-title`} className={styles.label}>
          Title
        </label>
        <input
          ref={titleInput}
          id={`${ids}-title`}
          className={styles.input}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          aria-describedby={`${ids}-hint`}
        />
        <p id={`${ids}-hint`} className={styles.hint}>
          Leave empty to use the feed's own title ({feed.title})
        </p>
      </div>
      <div className={styles.field}>
        <label htmlFor={`${ids}-category`} className={styles.label}>
          Category
        </label>
        <select
          id={`${ids}-category`}
          className={styles.input}
          value={selectedCategory}
          onChange={(event) => setCategoryId(event.target.value)}
        >
          <option value="">Uncategorized</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div className={styles.editButtons}>
        <button type="submit" className={styles.save}>
          Save
        </button>
        <button type="button" className={styles.action} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
