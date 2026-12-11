import {
  createContext,
  createMemo,
  createSignal,
  createStore,
  reconcile,
  type ParentProps,
} from 'solid-js'
import { addToCart, changeQuantity, countItems, orderTotal, removeFromCart } from '../lib/cart.ts'
import { productsById } from '../lib/products.ts'
import type { CartLine } from '../types.ts'

/** What components get from the cart: reads (functions, so they stay reactive) and actions. */
export type Cart = {
  /** The lines, in the order they were added (a read-only store proxy). */
  readonly lines: readonly CartLine[]
  quantityOf(id: string): number
  count(): number
  total(): number
  orderConfirmed(): boolean
  /** The latest cart change, written for screen readers (read by the live region). */
  announcement(): string
  add(id: string): void
  increment(id: string): void
  decrement(id: string): void
  remove(id: string): void
  confirmOrder(): void
  /** The dialog closed without a new order (Escape): keep the cart. */
  dismissOrder(): void
  startNewOrder(): void
}

// Default-less context: useContext(CartContext) throws if no provider is above it,
// so components don't need a hand-written guard.
export const CartContext = createContext<Cart>()

export function CartProvider(props: ParentProps) {
  // State is created inside the provider, not at module level: the provider owns it
  // and disposes it with the tree.
  const [state, setState] = createStore<{ lines: CartLine[] }>({ lines: [] })
  const [orderConfirmed, setOrderConfirmed] = createSignal(false)
  const [announcement, setAnnouncement] = createSignal('')

  // Derived values: computed from the lines, never stored twice.
  const count = createMemo(() => countItems(state.lines))
  const total = createMemo(() => orderTotal(state.lines, productsById))

  // Every change goes through here: the pure function decides the next lines, and
  // reconcile() diffs them into the store by id. Unchanged lines keep their identity,
  // so <For> only touches the rows that really changed.
  const commit = (next: CartLine[]) =>
    setState((draft) => {
      reconcile(next, 'id')(draft.lines)
    })

  // One short message per action, built from the NEXT lines: the store itself only shows
  // the new value after the batched write is flushed.
  const nameOf = (id: string) => productsById.get(id)?.name ?? 'Item'
  const quantityIn = (lines: readonly CartLine[], id: string) =>
    lines.find((line) => line.id === id)?.quantity ?? 0
  const itemsInTotal = (lines: readonly CartLine[]) => {
    const total = countItems(lines)
    return `${total} ${total === 1 ? 'item' : 'items'} in total.`
  }
  const changeAndAnnounce = (id: string, next: CartLine[]) => {
    commit(next)
    const quantity = quantityIn(next, id)
    setAnnouncement(
      quantity > 0
        ? `${nameOf(id)}: ${quantity} in cart. ${itemsInTotal(next)}`
        : `${nameOf(id)} removed from cart. ${itemsInTotal(next)}`,
    )
  }

  const cart: Cart = {
    get lines() {
      return state.lines
    },
    quantityOf: (id) => state.lines.find((line) => line.id === id)?.quantity ?? 0,
    count,
    total,
    orderConfirmed,
    announcement,
    add: (id) => changeAndAnnounce(id, addToCart(state.lines, id)),
    increment: (id) => changeAndAnnounce(id, changeQuantity(state.lines, id, 1)),
    decrement: (id) => changeAndAnnounce(id, changeQuantity(state.lines, id, -1)),
    remove: (id) => changeAndAnnounce(id, removeFromCart(state.lines, id)),
    confirmOrder: () => {
      if (count() > 0) setOrderConfirmed(true)
    },
    dismissOrder: () => setOrderConfirmed(false),
    startNewOrder: () => {
      commit([])
      setOrderConfirmed(false)
      setAnnouncement('Order placed. Your cart is empty, start a new order.')
    },
  }

  // Solid 2: the context itself is the provider component.
  return <CartContext value={cart}>{props.children}</CartContext>
}
