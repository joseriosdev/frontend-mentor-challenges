import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
// Self-hosted fonts (Fontsource): the @font-face rules; files download on first use
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import './styles/main.scss';
import { router } from './router.tsx';
import { AnnouncerProvider } from './state/AnnouncerProvider.tsx';
import { LibraryProvider } from './state/LibraryProvider.tsx';
import { PrefsProvider } from './state/PrefsProvider.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AnnouncerProvider>
      <PrefsProvider>
        <LibraryProvider>
          <RouterProvider router={router} />
        </LibraryProvider>
      </PrefsProvider>
    </AnnouncerProvider>
  </StrictMode>,
);
