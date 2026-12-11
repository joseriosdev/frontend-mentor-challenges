import { describe, expect, it } from 'vitest';
import { GALLERY, NAV_LINKS, TESTIMONIALS, responsiveImage } from './content';

const fileName = (path: string) => path.split('/').pop();

describe('content', () => {
  it('5. responsiveImage builds relative mobile and desktop paths with their sizes', () => {
    const image = responsiveImage('transform', 'An egg');

    expect(image).toEqual({
      mobile: 'images/mobile/image-transform.jpg',
      desktop: 'images/desktop/image-transform.jpg',
      alt: 'An egg',
      mobileSize: [750, 624],
      desktopSize: [720, 600],
    });
    expect(image.mobile.startsWith('/')).toBe(false);
    expect(image.desktop.startsWith('/')).toBe(false);
  });

  it('6. the 4 gallery photos share a file name across crops and have an alt', () => {
    expect(GALLERY).toHaveLength(4);
    for (const photo of GALLERY) {
      expect(fileName(photo.mobile)).toBe(fileName(photo.desktop));
      expect(photo.alt.trim()).not.toBe('');
    }
  });

  it('7. testimonials are complete and nav links point to unique sections', () => {
    expect(TESTIMONIALS).toHaveLength(3);
    for (const t of TESTIMONIALS) {
      expect([t.quote, t.name, t.role, t.avatar].every((value) => value.trim() !== '')).toBe(true);
    }

    const hrefs = NAV_LINKS.map((link) => link.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect([...hrefs].sort()).toEqual(['#about', '#contact', '#projects', '#services']);
  });
});
