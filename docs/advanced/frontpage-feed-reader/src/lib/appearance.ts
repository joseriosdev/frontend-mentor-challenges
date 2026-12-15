// Appearance: turns the Settings prefs into exactly what goes on <html>, the
// data-* attributes _themes.scss reacts to and the --reader-* custom
// properties the reader view uses. Pure: no DOM, no React.
//
// The result is also mirrored to localStorage. The inline script in
// index.html applies that mirror before the first paint (IndexedDB is async,
// so it would answer too late and the page would flash the wrong theme). The
// script only copies values: the meaning of "L" or "Wide" lives here, once.

import type { LineHeight, LineLength, Prefs, ReaderFont, TextSize } from './prefs.ts';

export const APPEARANCE_STORAGE_KEY = 'frontpage-appearance';

export const TEXT_SIZES: Record<TextSize, string> = { s: '1rem', m: '1.125rem', l: '1.25rem', xl: '1.4375rem' };
export const LINE_HEIGHTS: Record<LineHeight, string> = { compact: '1.5', comfortable: '1.7', spacious: '1.9' };
// About 65 / 75 / 95 characters per line at the default size
export const LINE_LENGTHS: Record<LineLength, string> = { narrow: '36rem', normal: '42rem', wide: '52rem' };
export const READER_FONTS: Record<ReaderFont, string> = {
  serif: 'var(--font-serif)',
  sans: 'var(--font-sans)',
  hyperlegible: 'var(--font-hyperlegible)',
};

export type AppearanceAttr = 'theme' | 'contrast' | 'motion';
export type ReaderVar = '--reader-size' | '--reader-leading' | '--reader-measure' | '--reader-font';

export interface Appearance {
  /** data-theme / data-contrast / data-motion; a missing key means "follow the system" */
  attrs: Partial<Record<AppearanceAttr, string>>;
  vars: Record<ReaderVar, string>;
}

export function appearanceOf(prefs: Prefs): Appearance {
  const attrs: Appearance['attrs'] = {};
  if (prefs.theme !== 'system') attrs.theme = prefs.theme;
  if (prefs.contrast !== 'system') attrs.contrast = prefs.contrast;
  if (prefs.motion !== 'system') attrs.motion = prefs.motion;
  return {
    attrs,
    vars: {
      '--reader-size': TEXT_SIZES[prefs.textSize],
      '--reader-leading': LINE_HEIGHTS[prefs.lineHeight],
      '--reader-measure': LINE_LENGTHS[prefs.lineLength],
      '--reader-font': READER_FONTS[prefs.readerFont],
    },
  };
}

const ATTRS: AppearanceAttr[] = ['theme', 'contrast', 'motion'];

/** Writes an appearance on an element (<html>), removing the attributes it doesn't set. */
export function applyAppearance(root: HTMLElement, appearance: Appearance): void {
  for (const attr of ATTRS) {
    const value = appearance.attrs[attr];
    if (value) root.setAttribute(`data-${attr}`, value);
    else root.removeAttribute(`data-${attr}`);
  }
  for (const [name, value] of Object.entries(appearance.vars)) root.style.setProperty(name, value);
}
