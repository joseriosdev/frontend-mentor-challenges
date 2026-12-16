# Frontpage: a calm feed reader

A solution to the [Frontend Mentor](https://www.frontendmentor.io) **Product Challenge** "Frontpage". It's a reading-first RSS/Atom aggregator: your personal front page for tech content.

- **Live:** https://josechallenges.netlify.app/advanced/frontpage-feed-reader/dist/
- **Code:** this folder

Frontpage opens on a landing page. The dashboard comes pre-loaded with 19 curated feeds in 5 categories. Their latest articles show in a list grouped by day, and you can filter by category or feed. Full articles open in a clean reader view, and excerpt-only items open the original. You can add, edit and remove feeds, see each feed's health, manage categories, save articles, search everything, and switch between three layouts. The differentiator is **accessibility-first reading**: theme, contrast, motion and the reader's typography are all yours to set.

## Tech stack

| Part | Choice | Why |
| --- | --- | --- |
| UI | React 19 + TypeScript, Vite | Function components and hooks, typed end to end |
| Routing | React Router (hash router), lazy routes | Works on a static sub-path with no rewrite rules; the landing page doesn't download the dashboard |
| Styling | SCSS Modules, CSS custom properties | Brand-kit tokens switch by `data-theme` / `data-contrast` / `data-motion` on `<html>` |
| Data | IndexedDB (via `idb`) | Feeds, articles, read state, bookmarks and preferences stay in the browser |
| Feed proxy | One Netlify Function, zero dependencies | Browsers can't fetch most feeds (CORS); the function fetches, decodes the charset and returns the XML |
| Parsing | `DOMParser` in the browser | RSS 2.0, Atom and RSS 1.0/RDF become one normalized shape |
| Sanitizing | DOMPurify | Third-party article HTML, with no scripts, trackers or inline handlers |
| Icons, fonts | Lucide, Fontsource (Inter, JetBrains Mono, Atkinson Hyperlegible) | Self-hosted, tree-shaken |
| Tests | Vitest (7 unit tests), Playwright (3 browser tests) | Parser, dates, charsets, fetch rules and the reducer; the main user journeys against the production build |
| Lint | Oxlint | Hooks rules and a11y checks |

## Design decisions

There's no Figma file, only a preview image and a brand kit, so the layout and states were product decisions:

- **Layout customization:** Comfortable (the preview's), Compact and Cards. It's a segmented control in every list toolbar and a default in Settings. Cards fall back to a colored source block when an article has no image, so the grid never has gaps. Compact rows grow to 44px on touch screens.
- **Navigation:** a persistent sidebar from 1024px, collapsible and remembered. Below that it's a modal drawer (a native `<dialog>`). Categories are disclosures with unread counts, and feed health appears in the sidebar only when something is wrong.
- **Item design:** source and time, title, a two-line excerpt and a category tag. Unread state is a dot, a heavier title and a hidden "Unread," label, never color alone. Read items fade but stay.
- **Errors are specific:** "Feed not found (404)", "Timed out". They're split into temporary (retried with backoff) and permanent (waits for you), and the rest of the app keeps working.
- **Not built, on purpose:** Digest and Discover (the preview's top tabs), onboarding beyond the empty state's "Restore sample feeds", OPML import/export, keyboard shortcuts beyond "/", and accounts. The frontend-only path keeps everything on this device, and these features would each be a project of their own.

## The differentiator: accessibility-first reading

- **Settings:** theme (System / Light / Dark), contrast (System / Standard / High), motion (System / Reduce), default layout, and the reader's text size, line height, line length and font (Serif, Sans or Atkinson Hyperlegible). A live preview shows the result. Every change applies at once, is saved, and is announced to screen readers.
- **No flash:** a tiny script in `index.html` applies the saved appearance before the first paint (IndexedDB is async and would answer too late).
- **High contrast** reaches AAA (7:1) for body text and underlines links. **Reduced motion** stops the drawer slide, the shimmer and the spinners.
- The hyperlegible font downloads only when you choose it.
- An [accessibility statement](https://josechallenges.netlify.app/advanced/frontpage-feed-reader/dist/#/app/accessibility) inside the app lists what was done, how it was tested and the known limitations.

## Development journey and AI collaboration

The project was planned as a spec (user stories, data flow, components, tests and acceptance criteria), then built in five tickets, one commit per step:

1. Foundation: feed proxy, parser, IndexedDB, landing page
2. Reading dashboard: shell, list, read state, reader, feed errors
3. Feed and category management
4. Bookmarks, search and layouts
5. Accessibility settings, audit, performance and ship

Claude Code (Anthropic) worked as a mentor and pair programmer. It wrote the spec with me, implemented the steps while explaining each approach and its alternatives, reviewed the work after each ticket, and recorded the decisions and deviations. Several review rounds caught real bugs that the tests then pinned down:

- search dropped keystrokes while the URL updated
- a deleted category stranded its feeds
- disabling a focused button sent keyboard focus to `<body>`

## Self-assessment

| Goal | Result |
| --- | --- |
| All user stories, against the real feeds | Done (`npm run dev` and `netlify dev`) |
| No horizontal scroll at 320px and at 200% zoom | Checked on all 11 routes |
| Keyboard and screen reader | Keyboard pass of every route; the accessibility tree reads items as "Unread, title", then source and time |
| Unit and browser tests | 7 / 7 and 3 / 3 passing |

**Lighthouse** (December 2026, mobile emulation unless noted):

| Page | Performance | Accessibility | Best Practices | SEO |
| --- | --- | --- | --- | --- |
| Landing, `netlify dev` | 96-99 | 100 | 100 | 100 |
| Landing, compressed (`npx serve docs`) | 100 (TTI 1.5-1.8 s, CLS 0) | 100 | 100 | 100 |
| Article list, reader, Settings, Accessibility | n/a* | 100 | 73-100** | 100 |

\* The dashboard fetches and parses 19 live feeds (about 4 MB) when it opens, so its Performance score measures the feeds more than the app.
\*\* Lowered by feed content, not app code: two sample feeds are now dead upstream (the proxy answers 502 for them), and one image CDN sets a third-party cookie.

`netlify dev` serves JavaScript uncompressed, so it reads TTI around 3.5 s on the landing page. The live CDN serves Brotli, like the compressed run above.

## Known limitations

- **No accounts or sync:** data lives in this browser's IndexedDB, so another device or browser starts fresh.
- **Rate limiting** is per warm function instance (60 requests/minute per IP), in memory. The CDN cache absorbs most repeat requests.
- **GitHub Pages can't host the proxy:** a static-only host shows "proxy unavailable" for every feed. The app needs Netlify, or `npm run dev` locally.
- **Third-party content:** article HTML is sanitized and its headings re-leveled, but missing image descriptions can't be invented (those images are treated as decorative).
- Some sample feeds have changed since the challenge was written (Figma and Netlify now return 404).

## Running locally

Node.js 24 LTS.

```bash
# from docs/advanced/frontpage-feed-reader/
npm install          # dependencies
npm run dev          # http://localhost:5173, with the feed proxy as a Vite plugin
npm run test:run     # unit tests
npm run test:e2e     # browser tests on the production build (proxy mocked)
npm run build        # type check + build into dist/ (committed: Netlify runs no build)

# from the repo root: the site and the real function, as deployed
npx netlify-cli@latest dev --offline   # http://localhost:8888/advanced/frontpage-feed-reader/dist/
```

**Environment variables:** none.

---

Challenge by [Frontend Mentor](https://www.frontendmentor.io). Coded by [joseriosdev](https://joseriosdev.github.io/) | [Ecclesiastes 5:1](https://www.biblegateway.com/passage/?search=Ecclesiastes%205%3A1&version=ESV "“Guard your steps when you go to the house of God. To draw near to listen is better than to offer the sacrifice of fools, for they do not know that they do evil.”")
