//Kyoto.jsx
import { memo, useRef } from 'react'
import { getDestination } from '../data/destinations.js'
import { Dust } from '../components/Dust.jsx'
import { FilmImage } from '../components/FilmImage.jsx'
import { ItineraryRail } from '../components/ItineraryRail.jsx'
import { SceneTitle } from '../components/SceneTitle.jsx'
import { themeStyle } from '../components/theme.js'
import { bindStops, revealLines } from '../motion/split.js'
import { usePinnedScene } from '../motion/usePinnedScene.js'

export const Kyoto = memo(function Kyoto() {
  const root = useRef(null)
  const dest = getDestination('kyoto')

  usePinnedScene(
    root,
    dest.id,
    (tl, { mode, root: scope }) => {
      const panels = scope.querySelectorAll('[data-panel]')
      const stack = scope.querySelector('[data-panels]')
      const shift = scope.querySelector('[data-shift]')
      const exit = scope.querySelector('[data-exit]')
      revealLines(scope, tl, 'enter')
      tl.from(
        panels,
        { yPercent: (index) => (index % 2 ? 18 : -18), duration: 0.9, stagger: 0.08, ease: 'cinema' },
        'enter',
      )
      tl.fromTo(stack, { opacity: 0.35 }, { opacity: 1, duration: 0.75, ease: 'power2.out' }, 'enter')
      bindStops(tl, scope, shift, 'hold', 0.8)
      tl.fromTo(exit, { autoAlpha: 0, scale: 1.32 }, { autoAlpha: 1, scale: 1, duration: 0.8, ease: 'dolly' }, 'exit')
    },
    { scrubDesktop: 1.1, scrubMobile: 0.7 },
  )

  return (
    <section ref={root} id="kyoto" className="scene scene-kyoto" data-theme="kyoto" data-chapter="kyoto" aria-labelledby="kyoto-title" style={themeStyle(dest)}>
      <p className="sr-only">{dest.summary}</p>
      <div className="panels" data-panels data-shift>
        {[0, 1, 2].map((panel) => (
          <div className="panel" data-panel key={panel}>
            <FilmImage id={dest.id} alt={panel === 1 ? dest.alt : ''} decorative={panel !== 1} />
          </div>
        ))}
      </div>
      <Dust color="rgba(255, 196, 150, 0.55)" count={32} />
      <div className="grade" />
      <div className="vignette" />
      <div className="scrim scrim-side" />
      <div className="grain" />
      <SceneTitle id={dest.id} variant="kyoto" />
      <ItineraryRail stops={dest.stops} />
      <div className="exit-layer exit-scale" data-exit>
        <FilmImage id="banff" alt="" decorative />
      </div>
    </section>
  )
})
