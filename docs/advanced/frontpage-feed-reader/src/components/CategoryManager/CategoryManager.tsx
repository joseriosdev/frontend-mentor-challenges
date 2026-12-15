import { ArrowDown, ArrowUp, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type RefObject } from 'react';
import { ConfirmDialog } from '@/components/ConfirmDialog/ConfirmDialog.tsx';
import { useAnnounce } from '@/hooks/useAnnounce.ts';
import { useLibrary } from '@/hooks/useLibrary.ts';
import { categoryNameError } from '@/lib/library.ts';
import type { Category } from '@/lib/types.ts';
import styles from './CategoryManager.module.scss';

interface CategoryManagerProps {
  /** The section's h2: focus goes there after a delete (its row is gone) */
  headingRef: RefObject<HTMLHeadingElement | null>;
}

type Direction = 'up' | 'down';
const moveButtonId = (id: string, direction: Direction) => `move-${direction}-${id}`;

/**
 * Categories in sidebar order: rename inline, Move up / Move down (ordering
 * without drag and drop, so it works by keyboard and screen reader), delete
 * with a choice of where its feeds go, and a form to add one.
 */
export function CategoryManager({ headingRef }: CategoryManagerProps) {
  const { state, actions } = useLibrary();
  const announce = useAnnounce();
  const { categories } = state;
  const feedCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const feed of Object.values(state.feeds)) if (feed.categoryId) counts[feed.categoryId] = (counts[feed.categoryId] ?? 0) + 1;
    return counts;
  }, [state.feeds]);

  // After a move, the list re-renders in the new order: put focus back on the
  // button that was pressed (a moved DOM node can lose focus). A new object
  // each time, so two moves in a row both run the effect.
  const [moved, setMoved] = useState<{ id: string; direction: Direction } | null>(null);
  useEffect(() => {
    if (moved) document.getElementById(moveButtonId(moved.id, moved.direction))?.focus();
  }, [moved]);

  function move(category: Category, direction: Direction) {
    const index = categories.findIndex((c) => c.id === category.id);
    const to = direction === 'up' ? index - 1 : index + 1;
    if (to < 0 || to >= categories.length) return; // at the end: aria-disabled
    actions.moveCategory(category.id, direction);
    setMoved({ id: category.id, direction });
    announce(`${category.name} moved ${direction}, now ${to + 1} of ${categories.length}`);
  }

  // Delete: the category stays in state after closing so the dialog keeps its
  // text while it fades out
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [moveTo, setMoveTo] = useState('');
  const deletingCount = deleting ? (feedCounts[deleting.id] ?? 0) : 0;
  const feedsNoun = (n: number) => `${n} ${n === 1 ? 'feed' : 'feeds'}`;

  function closeDeleteDialog(confirmed: boolean) {
    setDeleteOpen(false);
    if (!confirmed || !deleting) return;
    const target = categories.find((c) => c.id === moveTo);
    actions.deleteCategory(deleting.id, target?.id ?? null);
    announce(
      `Deleted ${deleting.name}` +
        (deletingCount ? `. ${feedsNoun(deletingCount)} moved to ${target?.name ?? 'Uncategorized'}` : ''),
    );
    headingRef.current?.focus();
  }

  return (
    <div className={styles.manager}>
      {categories.length === 0 ? (
        <p className={styles.empty}>No categories yet. Feeds without one are listed under Uncategorized.</p>
      ) : (
        <ol role="list" className={styles.list}>
          {categories.map((category, index) => (
            <CategoryItem
              key={category.id}
              category={category}
              feeds={feedCounts[category.id] ?? 0}
              first={index === 0}
              last={index === categories.length - 1}
              onRename={(name) => {
                actions.renameCategory(category.id, name);
                announce(`Renamed to ${name.trim()}`);
              }}
              onMove={(direction) => move(category, direction)}
              onDelete={() => {
                setDeleting(category);
                setMoveTo('');
                setDeleteOpen(true);
              }}
            />
          ))}
        </ol>
      )}

      <AddCategoryForm />

      <ConfirmDialog
        open={deleteOpen}
        title={deleting ? `Delete ${deleting.name}?` : ''}
        confirmLabel="Delete category"
        onClose={closeDeleteDialog}
        fields={
          deletingCount > 0 && (
            <div className={styles.field}>
              <label htmlFor="move-feeds-to" className={styles.label}>
                Move its {feedsNoun(deletingCount)} to
              </label>
              <select
                id="move-feeds-to"
                className={styles.input}
                value={moveTo}
                onChange={(event) => setMoveTo(event.target.value)}
              >
                <option value="">Uncategorized</option>
                {categories
                  .filter((c) => c.id !== deleting?.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>
          )
        }
      >
        {deletingCount > 0
          ? `Its ${feedsNoun(deletingCount)} won't be deleted. Choose where they go.`
          : 'It has no feeds. Nothing else changes.'}
      </ConfirmDialog>
    </div>
  );
}

interface CategoryItemProps {
  category: Category;
  feeds: number;
  first: boolean;
  last: boolean;
  onRename: (name: string) => void;
  onMove: (direction: Direction) => void;
  onDelete: () => void;
}

function CategoryItem({ category, feeds, first, last, onRename, onMove, onDelete }: CategoryItemProps) {
  const [renaming, setRenaming] = useState(false);
  const renameButton = useRef<HTMLButtonElement>(null);
  const wasRenaming = useRef(false);
  const dot = { '--dot': `var(--cat-${category.colorIndex})` } as CSSProperties;

  // Back from the rename form: focus "Rename" again (not on mount)
  useEffect(() => {
    if (wasRenaming.current && !renaming) renameButton.current?.focus();
    wasRenaming.current = renaming;
  }, [renaming]);

  if (renaming) {
    return (
      <li className={styles.item}>
        <RenameForm
          category={category}
          onSave={(name) => {
            onRename(name);
            setRenaming(false);
          }}
          onCancel={() => setRenaming(false)}
        />
      </li>
    );
  }

  return (
    <li className={styles.item}>
      <p className={styles.name}>
        <span className={styles.dot} style={dot} aria-hidden="true" />
        <span>{category.name}</span>
        <span className={styles.count}>
          {feeds} {feeds === 1 ? 'feed' : 'feeds'}
        </span>
      </p>
      <div className={styles.actions}>
        <button ref={renameButton} type="button" className={styles.action} onClick={() => setRenaming(true)}>
          <Pencil size={16} aria-hidden="true" />
          Rename<span className="visually-hidden"> {category.name}</span>
        </button>
        <button
          id={moveButtonId(category.id, 'up')}
          type="button"
          className={styles.action}
          aria-disabled={first}
          onClick={() => onMove('up')}
        >
          <ArrowUp size={16} aria-hidden="true" />
          <span className={styles.actionText}>Move up</span>
          <span className="visually-hidden"> {category.name}</span>
        </button>
        <button
          id={moveButtonId(category.id, 'down')}
          type="button"
          className={styles.action}
          aria-disabled={last}
          onClick={() => onMove('down')}
        >
          <ArrowDown size={16} aria-hidden="true" />
          <span className={styles.actionText}>Move down</span>
          <span className="visually-hidden"> {category.name}</span>
        </button>
        <button type="button" className={`${styles.action} ${styles.danger}`} onClick={onDelete}>
          <Trash2 size={16} aria-hidden="true" />
          Delete<span className="visually-hidden"> {category.name}</span>
        </button>
      </div>
    </li>
  );
}

interface RenameFormProps {
  category: Category;
  onSave: (name: string) => void;
  onCancel: () => void;
}

function RenameForm({ category, onSave, onCancel }: RenameFormProps) {
  const { state } = useLibrary();
  const [name, setName] = useState(category.name);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const ids = `rename-${category.id}`;

  useEffect(() => {
    input.current?.focus();
    input.current?.select();
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = categoryNameError(name, state.categories, category.id);
    if (problem) {
      setError(problem);
      input.current?.focus();
      return;
    }
    if (name.trim() === category.name) return onCancel(); // nothing changed
    onSave(name);
  }

  function cancelOnEscape(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      onCancel();
    }
  }

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Escape pressed in the input bubbles up here; Cancel is the visible equivalent
    <form className={styles.rename} aria-label={`Rename ${category.name}`} noValidate onSubmit={submit} onKeyDown={cancelOnEscape}>
      <div className={styles.field}>
        <label htmlFor={`${ids}-name`} className={styles.label}>
          Name
        </label>
        <input
          ref={input}
          id={`${ids}-name`}
          className={styles.input}
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-required="true"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${ids}-error` : undefined}
        />
        {error && (
          <p id={`${ids}-error`} className={styles.error}>
            {error}
          </p>
        )}
      </div>
      <div className={styles.formButtons}>
        <button type="submit" className={styles.primary}>
          Save
        </button>
        <button type="button" className={styles.action} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

/** "New category": names are checked case-insensitively against the others. */
function AddCategoryForm() {
  const { state, actions } = useLibrary();
  const announce = useAnnounce();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = categoryNameError(name, state.categories);
    if (problem) {
      setError(problem);
      input.current?.focus();
      return;
    }
    const category = actions.addCategory(name);
    setName('');
    setError(null);
    announce(`Added category ${category.name}`);
  }

  return (
    <form className={styles.add} noValidate onSubmit={submit}>
      <div className={styles.field}>
        <label htmlFor="new-category" className={styles.label}>
          New category
        </label>
        <input
          ref={input}
          id="new-category"
          className={styles.input}
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-required="true"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'new-category-error' : undefined}
        />
        {error && (
          <p id="new-category-error" className={styles.error}>
            {error}
          </p>
        )}
      </div>
      <button type="submit" className={styles.primary}>
        Add category
      </button>
    </form>
  );
}
