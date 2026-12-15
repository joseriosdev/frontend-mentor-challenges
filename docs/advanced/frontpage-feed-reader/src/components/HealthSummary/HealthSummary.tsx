import { AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';
import { Link } from 'react-router';
import type { FeedHealth } from '@/lib/types.ts';
import styles from './HealthSummary.module.scss';

interface HealthSummaryProps {
  summary: Record<FeedHealth, number>;
  /** Feeds with a fetch in flight */
  fetching: number;
  /** A link was followed (the drawer closes) */
  onNavigate?: () => void;
}

/**
 * "All feeds healthy" or "2 feeds need attention": icon + text, never color
 * alone. Stale feeds (no new posts for 30 days) are a per-feed warning, not a
 * problem to fix, so only errors count here; they link to Manage feeds,
 * where each failing feed has its message and a Retry.
 */
export function HealthSummary({ summary, fetching, onNavigate }: HealthSummaryProps) {
  if (fetching > 0) {
    return (
      <p className={styles.summary}>
        <RefreshCw size={16} aria-hidden="true" className={styles.spin} />
        Checking {fetching} {fetching === 1 ? 'feed' : 'feeds'}…
      </p>
    );
  }
  if (summary.error === 0) {
    return (
      <p className={styles.summary}>
        <CheckCircle2 size={16} aria-hidden="true" className={styles.ok} />
        All feeds healthy
      </p>
    );
  }
  return (
    <p className={styles.summary}>
      <AlertTriangle size={16} aria-hidden="true" className={styles.warn} />
      <Link to="/app/feeds" className={styles.link} onClick={onNavigate}>
        {summary.error} {summary.error === 1 ? 'feed needs' : 'feeds need'} attention
      </Link>
    </p>
  );
}
