import type raw from '../data/data.json';

/** The shape of data.json, inferred from the file itself (resolveJsonModule). */
export type RawData = typeof raw;

export type PageId = 'home' | 'destination' | 'crew' | 'technology';
export type TabbedPage = Exclude<PageId, 'home'>;

/** Home is the only page without tabs; the union makes TypeScript enforce that. */
export type Route = { page: 'home' } | { page: TabbedPage; tab: string };

/** Tab slugs per tabbed page, in data order (the first one is the default tab). */
export type Tabs = Record<TabbedPage, string[]>;

export type Destination = RawData['destinations'][number] & { slug: string };
export type CrewMember = RawData['crew'][number] & { slug: string };
export type Technology = RawData['technology'][number] & { slug: string };

export type Content = {
  destinations: Destination[];
  crew: CrewMember[];
  technology: Technology[];
  tabs: Tabs;
};
