import { useState, type CSSProperties } from 'react';
import { letterFor, sourceColor } from '@/lib/format.ts';
import styles from './FeedIcon.module.scss';

interface FeedIconProps {
  title: string;
  iconUrl?: string;
  /** rem; the tile scales its letter with it */
  size?: number;
}

/**
 * The feed's own icon, or a letter tile in a color picked from its name.
 * Always decorative: the source name is printed next to it.
 */
export function FeedIcon({ title, iconUrl, size = 1 }: FeedIconProps) {
  const [broken, setBroken] = useState(false);
  const style = { '--icon-size': `${size}rem` } as CSSProperties;

  if (iconUrl && !broken) {
    return (
      <img
        className={styles.icon}
        style={style}
        src={iconUrl}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
      />
    );
  }
  return (
    <span className={styles.tile} style={{ ...style, background: sourceColor(title) }} aria-hidden="true">
      {letterFor(title)}
    </span>
  );
}
