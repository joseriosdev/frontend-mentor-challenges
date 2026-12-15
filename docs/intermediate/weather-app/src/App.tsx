import { Header } from '@/components/Header/Header'
import styles from './App.module.scss'

export default function App() {
  return (
    <div className={styles.page}>
      <Header />
      <main className={styles.main}>
        <h1 className={styles.headline}>How’s the sky looking today?</h1>
      </main>
      <footer className={styles.footer}>
        Challenge by{' '}
        <a href="https://www.frontendmentor.io?ref=challenge" target="_blank" rel="noopener noreferrer">
          Frontend Mentor
        </a>
        . Coded by <a href="https://joseriosdev.github.io/">joseriosdev</a> | Thank you <strong>Jesus</strong> my{' '}
        <strong>LORD</strong>!
      </footer>
    </div>
  )
}
