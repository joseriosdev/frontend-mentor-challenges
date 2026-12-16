import Cart from './components/Cart.tsx'
import OrderConfirmedDialog from './components/OrderConfirmedDialog.tsx'
import ProductList from './components/ProductList.tsx'
import CartAnnouncer from './components/CartAnnouncer.tsx'
import { CartProvider } from './context/CartContext.tsx'

function App() {
  return (
    // Everything that reads the cart sits under the provider.
    <CartProvider>
      <main class="px-6 py-6 md:px-10 md:py-10 lg:py-22">
        {/* Mobile: one column (products, then cart). lg: the cart becomes a fixed-width side column,
            18rem at 1024px so three product columns still fit, 24rem from xl as in the 1440 design. */}
        <div class="mx-auto grid max-w-[76rem] gap-8 lg:grid-cols-[1fr_18rem] lg:items-start xl:grid-cols-[1fr_24rem]">
          <ProductList />
          {/* Sticky on desktop so the total stays in view while scrolling the grid */}
          <div class="lg:sticky lg:top-8">
            <Cart />
          </div>
        </div>
      </main>

      <OrderConfirmedDialog />
      <CartAnnouncer />

      <footer class="px-6 pb-6 text-center text-xs text-rose-500">
        Challenge by{' '}
        <a
          href="https://www.frontendmentor.io?ref=challenge"
          target="_blank"
          rel="noreferrer"
          class="underline hover:text-red"
        >
          Frontend Mentor
        </a>
        . Coded by{' '}
        <a
          href="https://joseriosdev.github.io/"
          target="_blank"
          rel="noreferrer"
          class="underline hover:text-red"
        >
          joseriosdev
        </a>{' '}
        |{' '}
        <a
          href="https://www.biblegateway.com/passage/?search=Romans%208%3A1&version=ESV"
          target="_blank"
          rel="noreferrer"
          class="underline hover:text-red verse"
        >
          Romans 8:1
          <span class="verse-tip">“There is therefore now no condemnation for those who are in Christ Jesus.”</span>
        </a>
      </footer>
    </CartProvider>
  )
}

export default App
