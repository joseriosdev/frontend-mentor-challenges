import emptyCartIllustration from '../assets/icons/illustration-empty-cart.svg'

export default function EmptyCart() {
  return (
    <div class="flex flex-col items-center gap-4 pt-6 pb-2 text-center">
      <img src={emptyCartIllustration} alt="" width="128" height="128" />
      <p class="text-sm font-semibold text-rose-500">Your added items will appear here</p>
    </div>
  )
}
