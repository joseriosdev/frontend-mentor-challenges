import { Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Link } from 'react-router';
import { Logo } from '@/components/Logo/Logo.tsx';
import styles from './TopBar.module.scss';

interface TopBarProps {
  isDesktop: boolean;
  /** Mobile: the drawer is open. Desktop: the sidebar is shown (not collapsed). */
  navExpanded: boolean;
  navId: string;
  onMenuClick: () => void;
}

/**
 * The sticky top bar. One button, two jobs: below lg it opens the drawer,
 * from lg it collapses the persistent sidebar. Its name and aria-expanded
 * always describe what it controls now. (Search, add feed and settings join
 * it in T3-T5, with their routes.)
 */
export function TopBar({ isDesktop, navExpanded, navId, onMenuClick }: TopBarProps) {
  const Icon = isDesktop ? (navExpanded ? PanelLeftClose : PanelLeftOpen) : Menu;
  const label = isDesktop ? (navExpanded ? 'Collapse sidebar' : 'Expand sidebar') : 'Open navigation';

  return (
    <header className={styles.topBar}>
      <button
        type="button"
        className={styles.iconButton}
        aria-label={label}
        aria-expanded={navExpanded}
        aria-controls={navId}
        onClick={onMenuClick}
      >
        <Icon size={20} aria-hidden="true" />
      </button>
      <Link to="/app" className={styles.homeLink} aria-label="Frontpage, all items">
        <Logo />
      </Link>
    </header>
  );
}
