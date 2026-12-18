//Santorini.jsx
import { memo, useRef } from 'react'
import { getDestination } from '../data/destinations.js'
import { Dust } from '../components/Dust.jsx'
import { FilmImage } from '../components/FilmImage.jsx'
import { ItineraryRail } from '../components/ItineraryRail.jsx'
import { SceneTitle } from '../components/SceneTitle.jsx'
import { themeStyle } from '../components/theme.js'
import { bindStops, revealChars } from '../motion/split.js'
import { usePinnedScene } from '../motion/usePinnedScene.js'

export const Santorini = memo(function Santorini() {
  const root = useRef(null)
  const dest = getDestination('santorini')

  usePinnedScene(
    root,
    dest.id,
    (tl, { mode, root: scope }) => {
      const camera = scope.querySelector('[data-camera]')
      const drift = scope.querySelector('[data-drift]')
      const shift = scope.querySelector('[data-shift]')
      const exit = scope.querySelector('[data-exit]')
      const revert = revealChars(scope, tl, 'enter', 0.045)
      tl.fromTo(
        camera,
        { xPercent: 5, scale: 1.12 },
        { xPercent: -6, scale: 1.18, ease: 'dolly', duration: 2 },
        0,
      )
      if (mode === 'desktop') {
        tl.fromTo(drift, { xPercent: -10 }, { xPercent: 12, ease: 'none', duration: 2 }, 0)
      }
      bindStops(tl, scope, shift, 'hold', 0.75)
      tl.fromTo(
        exit,
        { xPercent: 100 },
        { xPercent: 0, duration: 0.7, ease: 'power3.inOut' },
        'exit',
      )
      return revert
    },
    { scrubDesktop: 0.8, scrubMobile: 0.6 },
  )

  return (
    <section ref={root} id="santorini" className="scene scene-santorini" data-theme="santorini" data-chapter="santorini" aria-labelledby="santorini-title" style={themeStyle(dest)}>
      <p className="sr-only">{dest.summary}</p>
      <div className="world" data-camera>
        <div className="layer" data-shift>
          <FilmImage id={dest.id} alt={dest.alt} />
        </div>
        <div className="layer drift-layer" data-drift>
          <FilmImage id={dest.id} alt="" decorative />
        </div>
      </div>
      <Dust color="rgba(255,255,255,0.7)" count={36} />
      <div className="grade" />
      <div className="vignette" />
      <div className="scrim" />
      <div className="grain" />
      <SceneTitle id={dest.id} variant="santorini" />
      <ItineraryRail stops={dest.stops} />
      <div className="exit-layer exit-wipe" data-exit>
        <FilmImage id="kyoto" alt="" decorative />
      </div>
    </section>
  )
})
