import { useEffect, useEffectEvent, type RefObject } from 'react'

export type DismissReason = 'outside' | 'escape'

/**
 * While `open`, closes a popup on a pointerdown outside `ref` or on Escape.
 * Shared by the units menu, the day selector and (T2) the search suggestions.
 * The reason lets the caller decide where focus goes (Escape → back to the trigger).
 */
export function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, onClose: (reason: DismissReason) => void) {
  // useEffectEvent: the listeners always call the latest onClose, without re-subscribing every render.
  const close = useEffectEvent(onClose)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) close('outside')
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close('escape')
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, ref])
}
