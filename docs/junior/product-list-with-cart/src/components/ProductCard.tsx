import { useContext } from 'solid-js'
import { CartContext } from '../context/CartContext.tsx'
import { formatPrice } from '../lib/cart.ts'
import type { Product } from '../types.ts'
import CartControl from './CartControl.tsx'

type Props = {
  product: Product
  /** First row: load right away instead of lazily (it is visible on load). */
  eager?: boolean
}

// Props are read as props.x inside the JSX, never destructured: the property access is what
// Solid tracks. (Here the product never changes, but the habit matters.)
export default function ProductCard(props: Props) {
  const cart = useContext(CartContext)
  const inCart = () => cart.quantityOf(props.product.id) > 0

  return (
    <article>
      {/* mb = half the pill's height (it hangs below the photo) + 1rem gap to the text */}
      <div class="relative mb-[2.375rem]">
        {/* Art direction: a different crop per breakpoint. Each <source> carries its own
            width/height, so the browser reserves the right box before the image arrives. */}
        <picture>
          <source
            media="(min-width: 64rem)"
            srcset={props.product.image.desktop}
            width="502"
            height="480"
          />
          <source
            media="(min-width: 48rem)"
            srcset={props.product.image.tablet}
            width="427"
            height="424"
          />
          {/* alt="": the product name is the <h2> right below; repeating it is noise */}
          <img
            src={props.product.image.mobile}
            width="654"
            height="424"
            alt=""
            loading={props.eager ? 'eager' : 'lazy'}
            // Solid 2 class object: the outline toggles with inCart(). An inset outline (negative
            // offset) draws the 2px red frame without changing the image size, so nothing shifts.
            class={[
              'block h-auto w-full rounded-lg object-cover',
              { 'outline-2 -outline-offset-2 outline-red': inCart() },
            ]}
          />
        </picture>

        {/* The pill sits on the photo's bottom edge: anchored at bottom-0, then pushed down by half its height */}
        <div class="absolute bottom-0 left-1/2 w-40 max-w-[calc(100%-1rem)] -translate-x-1/2 translate-y-1/2">
          <CartControl product={props.product} />
        </div>
      </div>

      <p class="mb-1 text-sm text-rose-500">{props.product.category}</p>
      <h2 class="font-semibold text-rose-900">{props.product.name}</h2>
      <p class="font-semibold text-red">{formatPrice(props.product.price)}</p>
    </article>
  )
}
