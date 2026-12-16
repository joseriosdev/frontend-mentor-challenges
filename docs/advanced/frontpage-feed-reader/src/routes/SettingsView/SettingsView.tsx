import { RotateCcw } from 'lucide-react';
import { SegmentedControl, type SegmentOption } from '@/components/SegmentedControl/SegmentedControl.tsx';
import { useAnnounce } from '@/hooks/useAnnounce.ts';
import { usePrefs } from '@/hooks/usePrefs.ts';
import { defaultSettings, type Prefs, type SETTINGS_KEYS } from '@/lib/prefs.ts';
import styles from './SettingsView.module.scss';

type SettingKey = (typeof SETTINGS_KEYS)[number];
type SettingValue<K extends SettingKey> = Extract<Prefs[K], string>;
/** An option plus what the live region says when it's chosen */
type SettingOption<K extends SettingKey> = SegmentOption<SettingValue<K>> & { announce: string };

const THEME: SettingOption<'theme'>[] = [
  { value: 'system', label: 'System', announce: 'Theme follows your system' },
  { value: 'light', label: 'Light', announce: 'Light theme on' },
  { value: 'dark', label: 'Dark', announce: 'Dark theme on' },
];
const CONTRAST: SettingOption<'contrast'>[] = [
  { value: 'system', label: 'System', announce: 'Contrast follows your system' },
  { value: 'standard', label: 'Standard', announce: 'Standard contrast on' },
  { value: 'more', label: 'High', announce: 'High contrast on' },
];
const MOTION: SettingOption<'motion'>[] = [
  { value: 'system', label: 'System', announce: 'Motion follows your system' },
  { value: 'reduce', label: 'Reduce', announce: 'Reduced motion on' },
];
const LAYOUT: SettingOption<'layout'>[] = [
  { value: 'comfortable', label: 'Comfortable', announce: 'Comfortable layout' },
  { value: 'compact', label: 'Compact', announce: 'Compact layout' },
  { value: 'cards', label: 'Cards', announce: 'Cards layout' },
];
// Short visible labels; the hint completes the name for screen readers
const TEXT_SIZE: SettingOption<'textSize'>[] = [
  { value: 's', label: 'S', hint: 'small', announce: 'Text size small' },
  { value: 'm', label: 'M', hint: 'medium', announce: 'Text size medium' },
  { value: 'l', label: 'L', hint: 'large', announce: 'Text size large' },
  { value: 'xl', label: 'XL', hint: 'extra large', announce: 'Text size extra large' },
];
const LINE_HEIGHT: SettingOption<'lineHeight'>[] = [
  { value: 'compact', label: 'Compact', announce: 'Compact line height' },
  { value: 'comfortable', label: 'Comfortable', announce: 'Comfortable line height' },
  { value: 'spacious', label: 'Spacious', announce: 'Spacious line height' },
];
const LINE_LENGTH: SettingOption<'lineLength'>[] = [
  { value: 'narrow', label: 'Narrow', announce: 'Narrow lines' },
  { value: 'normal', label: 'Normal', announce: 'Normal line length' },
  { value: 'wide', label: 'Wide', announce: 'Wide lines' },
];
const FONT: SettingOption<'readerFont'>[] = [
  { value: 'serif', label: 'Serif', hint: 'Georgia', announce: 'Serif font on' },
  { value: 'sans', label: 'Sans', hint: 'Inter', announce: 'Sans font on' },
  { value: 'hyperlegible', label: 'Hyperlegible', hint: 'Atkinson Hyperlegible', announce: 'Hyperlegible font on' },
];

/** One preference as a segmented control: applies, saves and announces on change. */
function Setting<K extends SettingKey>({ name, legend, options }: { name: K; legend: string; options: SettingOption<K>[] }) {
  const { prefs, dispatch } = usePrefs();
  const announce = useAnnounce();
  return (
    <SegmentedControl
      legend={legend}
      options={options}
      value={prefs[name] as SettingValue<K>}
      onChange={(value) => {
        dispatch({ type: 'prefsChanged', patch: { [name]: value } });
        announce(options.find((o) => o.value === value)?.announce ?? `${legend}: ${value}`);
      }}
    />
  );
}

/**
 * Settings: the accessibility-first differentiator. No Save button: every
 * change applies at once (PrefsProvider puts it on <html>), is stored in
 * IndexedDB and announced.
 */
export function SettingsView() {
  const { dispatch } = usePrefs();
  const announce = useAnnounce();

  function reset() {
    dispatch({ type: 'prefsChanged', patch: defaultSettings() });
    announce('Settings reset to defaults');
  }

  return (
    <div className={styles.page}>
      <title>Settings · Frontpage</title>
      <header className={styles.header}>
        <h1 tabIndex={-1} className={styles.title}>
          Settings
        </h1>
        <p className={styles.intro}>Changes apply at once and are saved in this browser.</p>
      </header>

      <section className={styles.section} aria-labelledby="appearance-heading">
        <h2 id="appearance-heading" className={styles.heading}>
          Appearance
        </h2>
        <Setting name="theme" legend="Theme" options={THEME} />
        <Setting name="contrast" legend="Contrast" options={CONTRAST} />
        <Setting name="motion" legend="Motion" options={MOTION} />
        <Setting name="layout" legend="Default layout" options={LAYOUT} />
      </section>

      <section className={styles.section} aria-labelledby="reading-heading">
        <div className={styles.headingGroup}>
          <h2 id="reading-heading" className={styles.heading}>
            Reading
          </h2>
          <p className={styles.note}>For the reader view of full articles.</p>
        </div>
        <Setting name="textSize" legend="Text size" options={TEXT_SIZE} />
        <Setting name="lineHeight" legend="Line height" options={LINE_HEIGHT} />
        <Setting name="lineLength" legend="Line length" options={LINE_LENGTH} />
        <Setting name="readerFont" legend="Font" options={FONT} />

        {/* The global .readerContent styles: exactly what the reader view uses */}
        <figure className={styles.preview}>
          <figcaption className={styles.previewLabel}>Preview</figcaption>
          <div className={`readerContent ${styles.previewText}`}>
            <p>
              Good typography disappears. When the size, spacing and line length suit your eyes, you stop noticing the
              letters and simply read: an article from any of your feeds should feel as calm as this paragraph.
            </p>
          </div>
        </figure>
      </section>

      <div className={styles.section}>
        <button type="button" className={styles.button} onClick={reset}>
          <RotateCcw size={16} aria-hidden="true" />
          Reset to defaults
        </button>
      </div>

      <p className={styles.credit}>
        Challenge by{' '}
        <a href="https://www.frontendmentor.io" target="_blank" rel="noopener noreferrer">
          Frontend Mentor
        </a>
        . Coded by{' '}
        <a href="https://joseriosdev.github.io/" target="_blank" rel="noopener noreferrer">
          joseriosdev
        </a>{' '}
        |{' '}
        <a
          className="verse"
          href="https://www.biblegateway.com/passage/?search=Ecclesiastes%205%3A1&version=ESV"
          target="_blank"
          rel="noopener noreferrer"
        >
          Ecclesiastes 5:1
          <span className="verse-tip">“Guard your steps when you go to the house of God. To draw near to listen is better than to offer the sacrifice of fools, for they do not know that they do evil.”</span>
        </a>
      </p>
    </div>
  );
}
