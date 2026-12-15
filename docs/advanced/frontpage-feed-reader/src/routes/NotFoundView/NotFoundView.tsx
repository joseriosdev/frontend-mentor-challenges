import { Link } from 'react-router';
import styles from './NotFoundView.module.scss';

export function NotFoundView() {
  return (
    <main id="main" className={styles.view}>
      <title>Not found · Frontpage</title>
      <h1 className={styles.title}>This page doesn’t exist</h1>
      <p className={styles.text}>
        Go to <Link to="/app">All items</Link> or back to the <Link to="/">home page</Link>.
      </p>
    </main>
  );
}
