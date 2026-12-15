import { createHashRouter } from 'react-router';
import { LandingPage } from './routes/LandingPage/LandingPage.tsx';
import { NotFoundView } from './routes/NotFoundView/NotFoundView.tsx';

// Hash router: URLs look like …/dist/#/app. The part after "#" never reaches
// the server, so the static host needs no rewrite rules and deep links and
// reloads work under /advanced/frontpage-feed-reader/dist/.
//
// The landing page is in the main bundle (first impression, fast). Every
// /app route is lazy: its code downloads only when the dashboard opens.
// The same list screen serves All Items, one category and one feed
const feedView = async () => ({ Component: (await import('./routes/FeedView/FeedView.tsx')).FeedView });

export const router = createHashRouter([
  { path: '/', Component: LandingPage },
  {
    path: '/app',
    lazy: async () => ({ Component: (await import('./routes/AppLayout/AppLayout.tsx')).AppLayout }),
    // Rendered while the lazy dashboard code downloads on a first load of #/app
    // (a few ms from cache); without it React Router warns on every cold start
    HydrateFallback: () => null,
    children: [
      { index: true, lazy: feedView },
      { path: 'category/:categoryId', lazy: feedView },
      { path: 'feed/:feedId', lazy: feedView },
      {
        path: 'saved',
        lazy: async () => ({ Component: (await import('./routes/SavedView/SavedView.tsx')).SavedView }),
      },
      {
        path: 'search',
        lazy: async () => ({ Component: (await import('./routes/SearchView/SearchView.tsx')).SearchView }),
      },
      {
        path: 'read/:itemId',
        lazy: async () => ({ Component: (await import('./routes/ReaderView/ReaderView.tsx')).ReaderView }),
      },
      {
        path: 'feeds',
        lazy: async () => ({ Component: (await import('./routes/ManageFeedsView/ManageFeedsView.tsx')).ManageFeedsView }),
      },
      {
        path: 'settings',
        lazy: async () => ({ Component: (await import('./routes/SettingsView/SettingsView.tsx')).SettingsView }),
      },
      {
        path: 'accessibility',
        lazy: async () => ({ Component: (await import('./routes/AccessibilityView/AccessibilityView.tsx')).AccessibilityView }),
      },
    ],
  },
  { path: '*', Component: NotFoundView },
]);
