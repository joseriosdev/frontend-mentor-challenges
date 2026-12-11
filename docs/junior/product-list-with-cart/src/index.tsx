/* @refresh reload */
import { render } from '@solidjs/web'
// Order matters: Tailwind first declares the cascade layers that main.scss then fills.
import './styles/tailwind.css'
import './styles/main.scss'
import App from './App.tsx'

const root = document.getElementById('root')

render(() => <App />, root!)
