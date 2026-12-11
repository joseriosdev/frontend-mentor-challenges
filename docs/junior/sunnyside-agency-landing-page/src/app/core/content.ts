// Content as data: every text, image path and alt of the page. Templates only render it.

/** Same query as the `md` breakpoint in styles/_mixins.scss (48rem). */
export const DESKTOP_MEDIA = '(min-width: 48rem)';

export type Size = readonly [width: number, height: number];

export interface ResponsiveImg {
  mobile: string;
  desktop: string;
  alt: string;
  mobileSize: Size;
  desktopSize: Size;
}

export interface NavLink {
  label: string;
  href: '#about' | '#services' | '#projects' | '#contact';
}

export interface Feature {
  title: string;
  body: string;
  accent: 'yellow' | 'red';
  image: ResponsiveImg;
}

export interface Service {
  title: string;
  body: string;
  tone: 'green' | 'blue';
  image: ResponsiveImg;
}

export interface Testimonial {
  quote: string;
  name: string;
  role: string;
  avatar: string;
}

const GALLERY_SIZES = { mobile: [376, 376], desktop: [720, 894] } as const;

/** Intrinsic sizes of each photo (mobile and desktop crops differ). */
const IMAGE_SIZES: Record<string, { mobile: Size; desktop: Size }> = {
  header: { mobile: [750, 1076], desktop: [2880, 1600] },
  transform: { mobile: [750, 624], desktop: [720, 600] },
  'stand-out': { mobile: [750, 624], desktop: [720, 600] },
  'graphic-design': { mobile: [750, 1200], desktop: [720, 600] },
  photography: { mobile: [750, 1200], desktop: [720, 600] },
  'gallery-milkbottles': GALLERY_SIZES,
  'gallery-orange': GALLERY_SIZES,
  'gallery-cone': GALLERY_SIZES,
  'gallery-sugarcubes': GALLERY_SIZES,
};

/**
 * Builds both paths of a photo from its name. Paths are relative (no leading "/"),
 * so they work under /junior/sunnyside-agency-landing-page/dist/.
 */
export function responsiveImage(name: string, alt: string): ResponsiveImg {
  const sizes = IMAGE_SIZES[name];
  if (!sizes) {
    throw new Error(`Unknown image "${name}"`);
  }
  return {
    mobile: `images/mobile/image-${name}.jpg`,
    desktop: `images/desktop/image-${name}.jpg`,
    alt,
    mobileSize: sizes.mobile,
    desktopSize: sizes.desktop,
  };
}

export const NAV_LINKS: readonly NavLink[] = [
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Projects', href: '#projects' },
  { label: 'Contact', href: '#contact' },
];

export const HERO_IMAGE = responsiveImage('header', '');

export const FEATURES: readonly Feature[] = [
  {
    title: 'Transform your brand',
    body: 'We are a full-service creative agency specializing in helping brands grow fast. Engage your clients through compelling visuals that do most of the marketing for you.',
    accent: 'yellow',
    image: responsiveImage('transform', 'A white egg on a yellow background'),
  },
  {
    title: 'Stand out to the right audience',
    body: 'Using a collaborative formula of designers, researchers, photographers, videographers, and copywriters, we’ll build and extend your brand in digital places.',
    accent: 'red',
    image: responsiveImage('stand-out', 'A pink cup on a coral background'),
  },
];

export const SERVICES: readonly Service[] = [
  {
    title: 'Graphic design',
    body: 'Great design makes you memorable. We deliver artwork that underscores your brand message and captures potential clients’ attention.',
    tone: 'green',
    image: responsiveImage('graphic-design', ''),
  },
  {
    title: 'Photography',
    body: 'Increase your credibility by getting the most stunning, high-quality photos that improve your business image.',
    tone: 'blue',
    image: responsiveImage('photography', ''),
  },
];

export const TESTIMONIALS: readonly Testimonial[] = [
  {
    quote: 'We put our trust in Sunnyside and they delivered, making sure our needs were met and deadlines were always hit.',
    name: 'Emily R.',
    role: 'Marketing Director',
    avatar: 'images/image-emily.jpg',
  },
  {
    quote: 'Sunnyside’s enthusiasm coupled with their keen interest in our brand’s success made it a satisfying and enjoyable experience.',
    name: 'Thomas S.',
    role: 'Chief Operating Officer',
    avatar: 'images/image-thomas.jpg',
  },
  {
    quote: 'Incredible end result! Our sales increased over 400% when we worked with Sunnyside. Highly recommended!',
    name: 'Jennie F.',
    role: 'Business Owner',
    avatar: 'images/image-jennie.jpg',
  },
];

export const GALLERY: readonly ResponsiveImg[] = [
  responsiveImage('gallery-milkbottles', 'Milk bottles under a cloud'),
  responsiveImage('gallery-orange', 'Half an orange on a plate'),
  responsiveImage('gallery-cone', 'An ice cream cone on blue'),
  responsiveImage('gallery-sugarcubes', 'Sugar cubes stacked like a city'),
];
