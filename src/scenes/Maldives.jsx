//Maldives.jsx
import { memo, useRef } from 'react'
import { getDestination } from '../data/destinations.js'
import { FilmImage } from '../components/FilmImage.jsx'
import { ItineraryRail } from '../components/ItineraryRail.jsx'
import { SceneTitle } from '../components/SceneTitle.jsx'
import { themeStyle } from '../components/theme.js'
import { bindStops, revealChars } from '../motion/split.js'
import { usePinnedScene } from '../motion/usePinnedScene.js'

export const Maldives = memo(function Maldives() {
  const root = useRef(null)
  const dest = getDestination('maldives')

  usePinnedScene(
    root,
    dest.id,
    (tl, { root: scope }) => {
      const camera = scope.querySelector('[data-camera]')
      const shift = scope.querySelector('[data-shift]')
      const exit = scope.querySelector('[data-exit]')
      const revert = revealChars(scope, tl, 'enter', 0.05)
      tl.fromTo(camera, { xPercent: -6, scale: 1.14 }, { xPercent: 6, scale: 1.2, ease: 'dolly', duration: 2 }, 0)
      bindStops(tl, scope, shift, 'hold', 0.75)
      tl.fromTo(
        exit,
        { autoAlpha: 0, scale: 1.06 },
        { autoAlpha: 1, scale: 1, duration: 0.7, ease: 'power2.inOut' },
        'exit',
      )
      return revert
    },
    { scrubDesktop: 0.85, scrubMobile: 0.6 },
  )

  return (
    <section ref={root} id="maldives" className="scene scene-maldives" data-theme="maldives" data-chapter="maldives" aria-labelledby="maldives-title" style={themeStyle(dest)}>
      <p className="sr-only">{dest.summary}</p>
      <div className="world" data-camera>
        <div className="layer" data-shift>
          <FilmImage id={dest.id} alt={dest.alt} />
        </div>
      </div>
      <div className="grade" />
      <div className="vignette" />
      <div className="scrim" />
      <div className="grain" />
      <SceneTitle id={dest.id} variant="maldives" />
      <ItineraryRail stops={dest.stops} />
      <div className="exit-layer exit-iris" data-exit>
        <div className="route-preview">
          <p>The route</p>
        </div>
      </div>
    </section>
  )
})
