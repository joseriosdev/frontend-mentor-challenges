// PURE: no Angular, no DOM. Every change to the mobile menu goes through menuReducer,
// so the rules live in one place and can be unit-tested.

export type MenuAction = 'toggle' | 'close' | 'escape' | 'navigate' | 'viewport-desktop';

/** Returns the next "is the menu open?" value. Only 'toggle' can open it. */
export function menuReducer(isOpen: boolean, action: MenuAction): boolean {
  switch (action) {
    case 'toggle':
      return !isOpen;
    case 'close':
    case 'escape':
    case 'navigate':
    case 'viewport-desktop':
      return false;
  }
}
