import Tracker from './components/Tracker'

// Page layout only. Tracker renders the overlay (search form + info card) and the map.
export default function App() {
  return (
    <div className="relative flex min-h-dvh flex-col">
      <header className="header-bg h-[300px] pt-[26px] text-center md:h-[280px] lg:pt-[33px]">
        <h1 className="text-[1.625rem] leading-[1.2] font-medium text-white lg:text-[2rem]">
          IP Address Tracker
        </h1>
      </header>
      <main className="flex flex-1 flex-col">
        <Tracker />
      </main>
      <footer className="bg-white px-4 py-3 text-center text-xs text-gray-500">
        Challenge by{' '}
        <a href="https://www.frontendmentor.io?ref=challenge" target="_blank" rel="noopener noreferrer" className="font-medium text-gray-950 underline">
          Frontend Mentor
        </a>
        . Coded by{' '}
        <a href="https://joseriosdev.github.io/" target="_blank" rel="noopener noreferrer" className="font-medium text-gray-950 underline">
          joseriosdev
        </a>{' '}
        |{' '}
        <a
          href="https://www.biblegateway.com/passage/?search=John%203%3A36&version=ESV"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-gray-950 underline verse"
        >
          John 3:36
          <span className="verse-tip">“Whoever believes in the Son has eternal life; whoever does not obey the Son shall not see life, but the wrath of God remains on him.”</span>
        </a>
      </footer>
    </div>
  )
}
