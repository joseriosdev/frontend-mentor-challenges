import ProductList from './components/ProductList.tsx'

function App() {
  return (
    <>
      <main class="px-6 py-6 md:px-10 md:py-10 lg:py-22">
        {/* Mobile: one column (products, then cart). lg: the cart becomes a fixed-width side column,
            18rem at 1024px so three product columns still fit, 24rem from xl as in the 1440 design. */}
        <div class="mx-auto grid max-w-[76rem] gap-8 lg:grid-cols-[1fr_18rem] lg:items-start xl:grid-cols-[1fr_24rem]">
          <ProductList />
        </div>
      </main>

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
          href="https://github.com/joseriosdev"
          target="_blank"
          rel="noreferrer"
          class="underline hover:text-red"
        >
          Jose Rios
        </a>
        .
      </footer>
    </>
  )
}

export default App
