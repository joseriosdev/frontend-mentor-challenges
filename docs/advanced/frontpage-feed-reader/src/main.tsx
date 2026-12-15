import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
// Self-hosted fonts (Fontsource): the @font-face rules; files download on first use
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import './styles/main.scss';
import { router } from './router.tsx';
import { AnnouncerProvider } from './state/AnnouncerProvider.tsx';
import { PrefsProvider } from './state/PrefsProvider.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AnnouncerProvider>
      {/* The library (IndexedDB, feeds, sample data) is provided by the lazy
          AppLayout: the landing page never downloads it */}
      <PrefsProvider>
        <RouterProvider router={router} />
      </PrefsProvider>
    </AnnouncerProvider>
  </StrictMode>,
);
