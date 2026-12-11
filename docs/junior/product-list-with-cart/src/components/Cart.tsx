import { For, Show, useContext } from 'solid-js'
import carbonNeutralIcon from '../assets/icons/icon-carbon-neutral.svg'
import { CartContext } from '../context/CartContext.tsx'
import { formatPrice } from '../lib/cart.ts'
import CartItem from './CartItem.tsx'
import EmptyCart from './EmptyCart.tsx'

export default function Cart() {
  const cart = useContext(CartContext)

  return (
    <aside aria-labelledby="cart-heading" class="rounded-xl bg-white p-6">
      <h2 id="cart-heading" tabindex="-1" class="text-2xl font-bold text-red">
        Your Cart (<span class="tabular-nums">{cart.count()}</span>)
      </h2>

      <Show when={cart.count() > 0} fallback={<EmptyCart />}>
        <ul role="list" class="mt-2">
          {/* Keyed by identity: reconcile() keeps each line object stable, so a quantity
              change updates that row's text instead of recreating the row. */}
          <For each={cart.lines}>{(line) => <CartItem line={line} onRemove={cart.remove} />}</For>
        </ul>

        <div class="flex items-center justify-between gap-4 py-6">
          <p class="text-sm text-rose-900">Order Total</p>
          <p class="text-2xl font-bold text-rose-900">{formatPrice(cart.total())}</p>
        </div>

        <p class="flex items-center justify-center gap-2 rounded-lg bg-rose-50 p-4 text-sm text-rose-900">
          <img src={carbonNeutralIcon} alt="" width="21" height="20" />
          <span>
            This is a <strong class="font-semibold">carbon-neutral</strong> delivery
          </span>
        </p>

        <button
          type="button"
          onClick={() => cart.confirmOrder()}
          class="mt-6 w-full rounded-full bg-red p-4 font-semibold text-white transition-colors hover:bg-red-dark motion-reduce:transition-none"
        >
          Confirm Order
        </button>
      </Show>
    </aside>
  )
}
