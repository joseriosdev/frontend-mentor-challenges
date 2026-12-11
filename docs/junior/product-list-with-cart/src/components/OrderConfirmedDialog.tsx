import { For, createEffect, flush, useContext } from 'solid-js'
import orderConfirmedIcon from '../assets/icons/icon-order-confirmed.svg'
import { CartContext } from '../context/CartContext.tsx'
import { formatPrice } from '../lib/cart.ts'
import { productsById } from '../lib/products.ts'
import type { CartLine } from '../types.ts'

/**
 * Native <dialog> + showModal(): focus moves inside and stays there, Escape closes it,
 * the page behind becomes inert and the dialog renders in the top layer, all for free.
 */
export default function OrderConfirmedDialog() {
  const cart = useContext(CartContext)
  // Assigned by the ref callback below, before the effect's first apply runs.
  let dialog!: HTMLDialogElement

  // The signal is the source of truth; this effect keeps the element in step with it.
  // Solid 2 effects have two parts: compute (tracked) returns the value, apply does the side effect.
  createEffect(
    () => cart.orderConfirmed(),
    (open) => {
      if (open && !dialog.open) dialog.showModal()
      else if (!open && dialog.open) dialog.close()
    },
  )

  const startNewOrder = () => {
    cart.startNewOrder()
    // Writes are batched until the next microtask; flush() applies them now, so the dialog is
    // closed and the cart emptied before we move focus. The browser would return focus to
    // "Confirm Order", but that button no longer exists, so focus goes to the page heading.
    flush()
    document.getElementById('desserts-heading')?.focus()
  }

  return (
    <dialog
      // Callback ref: `ref={dialog}` also works (Solid's compiler turns it into an assignment),
      // but the explicit form is what really happens, and linters can see the assignment.
      ref={(el) => (dialog = el)}
      aria-labelledby="order-title"
      aria-describedby="order-desc"
      // Escape closes the dialog without our code: sync the signal back, or Confirm Order would
      // set it to true while it is still true, and nothing would reopen the dialog.
      // cancel fires synchronously on the Escape keypress. close is queued as a separate task and
      // can arrive late, even after the dialog was reopened, so it only counts if the dialog is
      // still closed when it arrives; otherwise it would close the new dialog.
      onCancel={() => cart.dismissOrder()}
      onClose={() => {
        if (!dialog.open) cart.dismissOrder()
      }}
      class="order-dialog"
    >
      <img src={orderConfirmedIcon} alt="" width="48" height="48" />
      <h2 id="order-title" class="mt-6 text-[2.5rem] leading-[1.2] font-bold text-rose-900">
        Order Confirmed
      </h2>
      <p id="order-desc" class="mt-2 text-rose-500">
        We hope you enjoy your food!
      </p>

      <div class="mt-8 rounded-lg bg-rose-50 p-6">
        <ul role="list">
          <For each={cart.lines}>{(line) => <OrderLine line={line} />}</For>
        </ul>
        <div class="flex items-center justify-between gap-4 pt-6">
          <p class="text-sm text-rose-900">Order Total</p>
          <p class="text-2xl font-bold text-rose-900">{formatPrice(cart.total())}</p>
        </div>
      </div>

      {/* autofocus: showModal() puts focus here, the action the user most likely wants */}
      <button
        type="button"
        autofocus
        onClick={startNewOrder}
        class="mt-8 w-full rounded-full bg-red p-4 font-semibold text-white transition-colors hover:bg-red-dark motion-reduce:transition-none"
      >
        Start New Order
      </button>
    </dialog>
  )
}

function OrderLine(props: { line: CartLine }) {
  const product = () => productsById.get(props.line.id)!

  return (
    <li class="flex items-center gap-4 border-b border-rose-100 py-4 first:pt-0">
      <img
        src={product().image.thumbnail}
        alt=""
        width="48"
        height="48"
        class="size-12 shrink-0 rounded-sm object-cover"
      />
      {/* min-w-0 lets this flex child shrink below its text width, so `truncate` can add the ellipsis */}
      <div class="min-w-0 flex-1">
        <p class="mb-2 truncate text-sm font-semibold text-rose-900">{product().name}</p>
        <p class="text-sm">
          <span class="mr-4 font-semibold text-red">{props.line.quantity}x</span>
          <span class="text-rose-500">@ {formatPrice(product().price)}</span>
        </p>
      </div>
      <p class="font-semibold text-rose-900">{formatPrice(product().price * props.line.quantity)}</p>
    </li>
  )
}
