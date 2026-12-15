import { prefersReducedMotion } from 'svelte/motion';

/** Transition params that drop to 0 ms when the user prefers reduced motion. */
export function motion(duration: number) {
  return { duration: prefersReducedMotion.current ? 0 : duration };
}
