import { For } from 'solid-js'
import { products } from '../lib/products.ts'
import ProductCard from './ProductCard.tsx'

export default function ProductList() {
  return (
    <section aria-labelledby="desserts-heading">
      {/* tabindex="-1": not in the Tab order, but focusable from code (after "Start New Order") */}
      <h1
        id="desserts-heading"
        tabindex="-1"
        class="mb-8 text-[2.5rem] leading-[1.2] font-bold text-rose-900"
      >
        Desserts
      </h1>

      {/* role="list": Safari drops list semantics when list-style is none (Tailwind's reset) */}
      <ul role="list" class="grid gap-x-6 gap-y-8 md:grid-cols-3">
        {/* Keyed <For> (default): `product` is the plain value, `index` is an accessor */}
        <For each={products}>
          {(product, index) => (
            <li>
              <ProductCard product={product} eager={index() < 3} />
            </li>
          )}
        </For>
      </ul>
    </section>
  )
}
