import { Show, flush, useContext, type ParentProps } from 'solid-js'
import cartIcon from '../assets/icons/icon-add-to-cart.svg'
import { CartContext } from '../context/CartContext.tsx'
import type { Product } from '../types.ts'
import { IconDecrement, IconIncrement } from './icons.tsx'

type Props = { product: Product }

/** The pill under each photo: "Add to Cart" while the product is not in the cart, the − n + stepper once it is. */
export default function CartControl(props: Props) {
  const cart = useContext(CartContext)
  // A function, not a value: read where it is used (JSX), so it re-runs when the cart changes.
  const quantity = () => cart.quantityOf(props.product.id)

  // Set by the ref callbacks each time <Show> creates the element.
  let addButton: HTMLButtonElement | undefined
  let increaseButton: HTMLButtonElement | undefined

  // Each swap removes the focused button, which would drop keyboard focus onto <body>.
  // flush() applies the batched write now, so the new button exists before we focus it.
  const add = () => {
    cart.add(props.product.id)
    flush()
    increaseButton?.focus()
  }

  const decrease = () => {
    const wasLast = quantity() === 1
    cart.decrement(props.product.id)
    if (wasLast) {
      flush()
      addButton?.focus()
    }
  }

  return (
    <Show
      when={quantity() > 0}
      fallback={
        <button
          ref={(el) => (addButton = el)}
          type="button"
          // Accessible name "Add to Cart: Waffle with Berries": it starts with the visible label
          // (WCAG 2.5.3 Label in Name, for voice control) and still says which product.
          // aria-label, not a visually hidden span: Chrome joins an absolutely positioned
          // sr-only span with a space ("Add to Cart : Waffle…").
          aria-label={`Add to Cart: ${props.product.name}`}
          onClick={add}
          class="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-rose-400 bg-white text-sm font-semibold text-rose-900 transition-colors hover:border-red hover:text-red motion-reduce:transition-none"
        >
          <img src={cartIcon} alt="" width="20" height="20" />
          Add to Cart
        </button>
      }
    >
      <div
        role="group"
        aria-label={`Quantity of ${props.product.name}`}
        class="flex h-11 w-full items-center justify-between rounded-full bg-red px-3 text-sm font-semibold text-white"
      >
        <StepButton label="Decrease quantity" onClick={decrease}>
          <IconDecrement />
        </StepButton>
        <span class="tabular-nums">{quantity()}</span>
        <StepButton
          label="Increase quantity"
          ref={(el) => (increaseButton = el)}
          onClick={() => cart.increment(props.product.id)}
        >
          <IconIncrement />
        </StepButton>
      </div>
    </Show>
  )
}

type StepButtonProps = ParentProps<{
  label: string
  onClick: () => void
  ref?: (el: HTMLButtonElement) => void
}>

/** 24px hit area (WCAG 2.2 target size) around the 20px circle the design shows. */
function StepButton(props: StepButtonProps) {
  return (
    <button
      ref={props.ref}
      type="button"
      aria-label={props.label}
      onClick={() => props.onClick()}
      // On the red pill the default dark two-tone ring is hard to see: a plain white outline instead.
      class="group grid size-6 place-items-center rounded-full focus-visible:shadow-none focus-visible:outline-white"
    >
      {/* The circle is its own element so hover can fill it white and turn the icon red */}
      <span class="grid size-5 place-items-center rounded-full border border-white transition-colors group-hover:bg-white group-hover:text-red motion-reduce:transition-none">
        {props.children}
      </span>
    </button>
  )
}
