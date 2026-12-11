import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { DESKTOP_MEDIA } from './content';
import { MenuAction, menuReducer } from './menu.logic';

/**
 * Single source of truth for the mobile menu. Every change goes through dispatch(),
 * which delegates to the pure reducer; components only read isOpen().
 */
@Injectable({ providedIn: 'root' })
export class MenuStore {
  private readonly open = signal(false);
  readonly isOpen = this.open.asReadonly();

  constructor() {
    // A menu left open on a phone rotated to landscape (or a resized window)
    // must not come back when the viewport shrinks again.
    const desktop = matchMedia(DESKTOP_MEDIA);
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) this.dispatch('viewport-desktop');
    };
    desktop.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => desktop.removeEventListener('change', onChange));
  }

  dispatch(action: MenuAction): void {
    this.open.set(menuReducer(this.open(), action));
  }
}
