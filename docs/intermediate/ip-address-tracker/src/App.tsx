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
    </div>
  )
}
