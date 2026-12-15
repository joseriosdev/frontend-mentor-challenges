import { highlightSegments } from '@/lib/search.ts';
import styles from './Highlight.module.scss';

/**
 * Text with the search terms wrapped in <mark>. Screen readers read the text
 * as usual (most don't announce marks); the result count says what matched.
 */
export function Highlight({ text, terms }: { text: string; terms?: string[] }) {
  if (!terms?.length) return text;
  return highlightSegments(text, terms).map((segment, i) =>
    segment.match ? (
      <mark key={i} className={styles.mark}>
        {segment.text}
      </mark>
    ) : (
      segment.text
    ),
  );
}
