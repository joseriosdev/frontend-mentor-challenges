import raw from '../data/data.json';
import { slugify } from './slug';
import type { Content, RawData } from './types';

/**
 * Adds a URL slug to every item and lists the tab slugs per page.
 * Crew slugs come from the role ("commander", "pilot"), like the starter's page names.
 * Returns new objects: `data` is never mutated.
 */
export function buildContent(data: RawData): Content {
  const destinations = data.destinations.map((item) => ({ ...item, slug: slugify(item.name) }));
  const crew = data.crew.map((item) => ({ ...item, slug: slugify(item.role) }));
  const technology = data.technology.map((item) => ({ ...item, slug: slugify(item.name) }));

  return {
    destinations,
    crew,
    technology,
    tabs: {
      destination: destinations.map((item) => item.slug),
      crew: crew.map((item) => item.slug),
      technology: technology.map((item) => item.slug),
    },
  };
}

/** The one content instance the components import. */
export const content = buildContent(raw);
