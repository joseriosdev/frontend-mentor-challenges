import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';

// Empty shell for T1.1; the router replaces this in T1.3.
createRoot(document.getElementById('root')!).render(<StrictMode>{null}</StrictMode>);
