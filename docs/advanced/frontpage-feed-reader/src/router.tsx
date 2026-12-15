import { createHashRouter } from 'react-router';
import { LandingPage } from './routes/LandingPage/LandingPage.tsx';
import { NotFoundView } from './routes/NotFoundView/NotFoundView.tsx';

// Hash router: URLs look like …/dist/#/app. The part after "#" never reaches
// the server, so the static host needs no rewrite rules and deep links and
// reloads work under /advanced/frontpage-feed-reader/dist/.
//
// The landing page is in the main bundle (first impression, fast). Every
// /app route is lazy: its code downloads only when the dashboard opens.
export const router = createHashRouter([
  { path: '/', Component: LandingPage },
  {
    path: '/app',
    lazy: async () => ({ Component: (await import('./routes/AppLayout/AppLayout.tsx')).AppLayout }),
    children: [
      {
        index: true,
        lazy: async () => ({ Component: (await import('./routes/FeedView/FeedView.tsx')).FeedView }),
      },
    ],
  },
  { path: '*', Component: NotFoundView },
]);
