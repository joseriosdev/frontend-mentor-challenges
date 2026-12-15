import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { UnitsProvider } from '@/hooks/UnitsProvider'
import App from './App.tsx'
import './styles/main.scss'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <UnitsProvider>
      <App />
    </UnitsProvider>
  </StrictMode>,
)
