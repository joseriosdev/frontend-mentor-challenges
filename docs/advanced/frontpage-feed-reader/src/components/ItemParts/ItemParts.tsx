// The pieces every item layout shares (Comfortable and Compact rows, Cards).
// Their accessibility decisions live here once, so the three layouts can't
// drift apart: the hidden "Unread, " prefix, where a title opens, which
// toggle uses aria-pressed and which one changes its name.

import { Bookmark, BookmarkCheck, Circle, CircleCheck, ExternalLink } from 'lucide-react';
import { Link } from 'react-router';
import { Highlight } from '@/components/Highlight/Highlight.tsx';
import type { Item } from '@/lib/types.ts';

interface TitleLinkProps {
  item: Item;
  unread: boolean;
  highlight?: string[];
  className?: string;
  onOpen: (item: Item) => void;
}

/** Full articles open in the reader; summaries open the original site in a new tab. */
export function ItemTitleLink({ item, unread, highlight, className, onOpen }: TitleLinkProps) {
  const text = (
    <>
      {unread && <span className="visually-hidden">Unread, </span>}
      <Highlight text={item.title || 'Untitled'} terms={highlight} />
    </>
  );
  if (item.hasFullContent) {
    return (
      <Link to={`/app/read/${encodeURIComponent(item.id)}`} className={className} onClick={() => onOpen(item)}>
        {text}
      </Link>
    );
  }
  return (
    <a href={item.link} target="_blank" rel="noopener noreferrer" className={className} onClick={() => onOpen(item)}>
      {text}
      <span className="visually-hidden"> (opens in new tab)</span>
    </a>
  );
}

interface ToggleProps {
  item: Item;
  className?: string;
  size?: number;
}

/** The name says what the button does next; it changes with the state, so no aria-pressed. */
export function ReadToggle({ item, unread, className, size = 18, onToggle }: ToggleProps & { unread: boolean; onToggle: (item: Item, unread: boolean) => void }) {
  const label = unread ? 'Mark as read' : 'Mark as unread';
  return (
    <button type="button" className={className} aria-label={label} title={label} onClick={() => onToggle(item, unread)}>
      {unread ? <CircleCheck size={size} aria-hidden="true" /> : <Circle size={size} aria-hidden="true" />}
    </button>
  );
}

/** A true toggle: the name stays "Save", aria-pressed (and the filled icon) say whether it is. */
export function SaveToggle({ item, saved, className, size = 18, onToggle }: ToggleProps & { saved: boolean; onToggle: (item: Item) => void }) {
  return (
    <button type="button" className={className} aria-label="Save" aria-pressed={saved} title={saved ? 'Saved' : 'Save'} onClick={() => onToggle(item)}>
      {saved ? <BookmarkCheck size={size} aria-hidden="true" /> : <Bookmark size={size} aria-hidden="true" />}
    </button>
  );
}

/** The original article, in a new tab; opening it marks the item read. */
export function OpenOriginal({ item, className, size = 18, onOpen }: ToggleProps & { onOpen: (item: Item) => void }) {
  return (
    <a
      href={item.link}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      aria-label="Open original (opens in new tab)"
      title="Open original"
      onClick={() => onOpen(item)}
    >
      <ExternalLink size={size} aria-hidden="true" />
    </a>
  );
}
