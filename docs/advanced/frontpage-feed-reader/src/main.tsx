import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Placeholder until T1.5 adds the styles, providers and router.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <main>
      <h1>Frontpage</h1>
    </main>
  </StrictMode>,
);
