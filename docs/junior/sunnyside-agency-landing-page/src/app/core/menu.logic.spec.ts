import { describe, expect, it } from 'vitest';
import { MenuAction, menuReducer } from './menu.logic';

describe('menuReducer', () => {
  it('1. toggle opens a closed menu', () => {
    expect(menuReducer(false, 'toggle')).toBe(true);
  });

  it('2. toggle closes an open menu', () => {
    expect(menuReducer(true, 'toggle')).toBe(false);
  });

  it('3. every other action closes an open menu', () => {
    const closing: MenuAction[] = ['close', 'escape', 'navigate', 'viewport-desktop'];
    for (const action of closing) {
      expect(menuReducer(true, action), action).toBe(false);
    }
  });

  it('4. closing a closed menu never opens it', () => {
    expect(menuReducer(false, 'escape')).toBe(false);
    expect(menuReducer(false, 'viewport-desktop')).toBe(false);
  });
});
