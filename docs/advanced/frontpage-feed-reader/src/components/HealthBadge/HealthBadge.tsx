import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import type { FeedHealth } from '@/lib/types.ts';
import styles from './HealthBadge.module.scss';

const ICONS = { active: CheckCircle2, stale: Clock, error: AlertTriangle } as const;

interface HealthBadgeProps {
  health: FeedHealth;
  label: string;
  /** compact: icon only, label as tooltip; the surrounding link names it (sidebar) */
  compact?: boolean;
}

/** A feed's health as icon + color + text: never color alone. */
export function HealthBadge({ health, label, compact = false }: HealthBadgeProps) {
  const Icon = ICONS[health];
  return (
    <span className={styles.badge} data-health={health} title={compact ? label : undefined}>
      <Icon size={compact ? 14 : 16} aria-hidden="true" />
      {/* compact: the surrounding link's aria-label already says it */}
      {!compact && <span>{label}</span>}
    </span>
  );
}
