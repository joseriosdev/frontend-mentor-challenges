import { AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';
import type { FeedHealth } from '@/lib/types.ts';
import styles from './HealthSummary.module.scss';

interface HealthSummaryProps {
  summary: Record<FeedHealth, number>;
  /** Feeds with a fetch in flight */
  fetching: number;
}

/**
 * "All feeds healthy" or "2 feeds need attention": icon + text, never color
 * alone. Stale feeds (no new posts for 30 days) are a per-feed warning, not a
 * problem to fix, so only errors count here. (It links to Manage feeds once
 * that route exists, in T3.)
 */
export function HealthSummary({ summary, fetching }: HealthSummaryProps) {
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
      {summary.error} {summary.error === 1 ? 'feed needs' : 'feeds need'} attention
    </p>
  );
}
