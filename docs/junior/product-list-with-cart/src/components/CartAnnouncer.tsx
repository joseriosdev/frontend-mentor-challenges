import { useContext } from 'solid-js'
import { CartContext } from '../context/CartContext.tsx'

/**
 * Polite live region: screen readers read its text whenever it changes, without moving focus.
 * Sighted users see the cart update; this gives the same feedback to screen-reader users.
 * Rendered outside <main> on purpose: while the modal dialog is open the rest of the page is
 * inert, and an inert live region is not announced.
 */
export default function CartAnnouncer() {
  const cart = useContext(CartContext)

  return (
    <p role="status" aria-live="polite" class="sr-only">
      {cart.announcement()}
    </p>
  )
}
