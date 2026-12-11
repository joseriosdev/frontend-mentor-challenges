import { formatPrice } from '../lib/cart.ts'
import { productsById } from '../lib/products.ts'
import type { CartLine } from '../types.ts'
import { IconRemove } from './icons.tsx'

type Props = {
  line: CartLine
  onRemove: (id: string) => void
}

/** One cart line. It only receives { id, quantity }; name and price come from the products. */
export default function CartItem(props: Props) {
  // Functions so they re-read props.line where they are used; the ids always exist (they came from the products).
  const product = () => productsById.get(props.line.id)!
  const lineTotal = () => product().price * props.line.quantity

  return (
    <li class="flex items-center justify-between gap-4 border-b border-rose-100 py-4">
      <div>
        <p class="mb-2 text-sm font-semibold text-rose-900">{product().name}</p>
        <p class="text-sm">
          <span class="mr-4 font-semibold text-red">{props.line.quantity}x</span>
          <span class="mr-2 text-rose-500">@ {formatPrice(product().price)}</span>
          <span class="font-semibold text-rose-500">{formatPrice(lineTotal())}</span>
        </p>
      </div>

      {/* 24px hit area around the 18px circle. rose-400 instead of the design's lighter rose-300:
          a control's outline needs 3:1 contrast against white (WCAG 1.4.11), rose-300 gives ~2:1. */}
      <button
        type="button"
        aria-label={`Remove ${product().name} from cart`}
        onClick={() => props.onRemove(props.line.id)}
        class="group grid size-6 shrink-0 place-items-center rounded-full"
      >
        <span class="grid size-[1.125rem] place-items-center rounded-full border border-rose-400 text-rose-400 transition-colors group-hover:border-rose-900 group-hover:text-rose-900 motion-reduce:transition-none">
          <IconRemove />
        </span>
      </button>
    </li>
  )
}
