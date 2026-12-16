import * as L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, type RefObject } from 'react'
import pinUrl from '../assets/icon-location.svg?url'

type Props = {
  lat: number
  lng: number
  /** Alt text of the pin. */
  label: string
  /** The element floating over the top of the map (form + card): the pin is centred below it. */
  coverRef: RefObject<HTMLElement | null>
}

const ZOOM = 13
const PIN_HEIGHT = 56
// Leaflet's default marker PNGs break under bundlers; only this custom icon is used.
const pinIcon = L.icon({ iconUrl: pinUrl, iconSize: [46, PIN_HEIGHT], iconAnchor: [23, PIN_HEIGHT] })

/** Map centre that puts `point` in the middle of the part of the map the overlay doesn't cover. */
function centreBelowCover(map: L.Map, point: L.LatLng, covered: number): L.LatLng {
  const pixel = map.project(point, ZOOM).subtract([0, covered / 2])
  return map.unproject(pixel, ZOOM)
}

// React renders only the empty <div>; Leaflet owns everything inside it.
export default function LocationMap({ lat, lng, label, coverRef }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)

  // 1. Create the map once. StrictMode runs effect → cleanup → effect in dev:
  //    without map.remove() the second run throws "Map container is already initialized".
  useEffect(() => {
    const map = L.map(containerRef.current!, { zoomControl: false })
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map)
    L.control.zoom({ position: 'bottomright' }).addTo(map) // not under the card
    markerRef.current = L.marker([0, 0], { icon: pinIcon, keyboard: false }).addTo(map)
    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
  }, [])

  // 2. Follow the props. Effects run in order, so on mount the map from effect 1 already exists.
  useEffect(() => {
    const map = mapRef.current
    const marker = markerRef.current
    const container = containerRef.current
    if (!map || !marker || !container) return

    const point = L.latLng(lat, lng)
    marker.setLatLng(point)
    // Alt text: Leaflet creates the <img> only once the map has a view (the first setView below),
    // and reads options.alt then; later updates change the existing <img> (there is no setAlt()).
    marker.options.alt = label
    marker.getElement()?.setAttribute('alt', label)

    const mapBox = container.getBoundingClientRect()
    const coverBottom = coverRef.current?.getBoundingClientRect().bottom ?? 0
    // On a short screen a tall card can cover most of the map: keep at least room for the pin.
    const covered = Math.min(Math.max(0, coverBottom - mapBox.top), mapBox.height - 2 * PIN_HEIGHT)
    const animate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    map.setView(centreBelowCover(map, point, covered), ZOOM, { animate })
  }, [lat, lng, label, coverRef])

  return (
    <div ref={containerRef} role="region" aria-label="Map of the location" className="min-h-[300px] w-full flex-1" />
  )
}
