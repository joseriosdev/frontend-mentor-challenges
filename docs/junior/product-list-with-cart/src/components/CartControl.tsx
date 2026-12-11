import cartIcon from '../assets/icons/icon-add-to-cart.svg'
import type { Product } from '../types.ts'

type Props = { product: Product }

/** The pill under each photo. T1.4: the "Add to Cart" state only; the stepper comes with the cart store. */
export default function CartControl(props: Props) {
  return (
    <button
      type="button"
      class="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-rose-400 bg-white text-sm font-semibold text-rose-900 transition-colors hover:border-red hover:text-red motion-reduce:transition-none"
    >
      <img src={cartIcon} alt="" width="20" height="20" />
      {/* Accessible name "Add to Cart: Waffle with Berries": it starts with the visible label
          (WCAG 2.5.3 Label in Name, for voice control) and still says which product. */}
      <span>
        Add to Cart<span class="sr-only">: {props.product.name}</span>
      </span>
    </button>
  )
}
