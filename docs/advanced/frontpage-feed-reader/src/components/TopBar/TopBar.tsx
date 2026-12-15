import { Menu, PanelLeftClose, PanelLeftOpen, Plus, Settings } from 'lucide-react';
import { Link } from 'react-router';
import { Logo } from '@/components/Logo/Logo.tsx';
import { SearchBox } from '@/components/SearchBox/SearchBox.tsx';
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
 * always describe what it controls now. On the right: search, add feed and
 * settings.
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
        <Logo wordClassName={styles.logoWord} />
      </Link>
      <div className={styles.actions}>
        <SearchBox />
        {/* #add: Manage feeds opens with focus in the URL field */}
        <Link to="/app/feeds#add" className={styles.iconButton} aria-label="Add feed" title="Add feed">
          <Plus size={20} aria-hidden="true" />
        </Link>
        <Link to="/app/settings" className={styles.iconButton} aria-label="Settings" title="Settings">
          <Settings size={20} aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
