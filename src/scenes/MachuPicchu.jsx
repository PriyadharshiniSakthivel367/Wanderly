//MachuPicchu.jsx
import { memo, useRef } from 'react'
import { getDestination } from '../data/destinations.js'
import { Dust } from '../components/Dust.jsx'
import { FilmImage } from '../components/FilmImage.jsx'
import { ItineraryRail } from '../components/ItineraryRail.jsx'
import { SceneTitle } from '../components/SceneTitle.jsx'
import { themeStyle } from '../components/theme.js'
import { gsap } from '../motion/register.js'
import { bindStops, revealChars } from '../motion/split.js'
import { usePinnedScene } from '../motion/usePinnedScene.js'

export const MachuPicchu = memo(function MachuPicchu() {
  const root = useRef(null)
  const dest = getDestination('machu-picchu')

  usePinnedScene(
    root,
    dest.id,
    (tl, { root: scope }) => {
      const terraces = [...scope.querySelectorAll('[data-terrace]')]
      const exit = scope.querySelector('[data-exit]')
      const elev = scope.querySelector('[data-elev]')
      const revert = revealChars(scope, tl, 'enter', 0.04)
      gsap.set(terraces, { yPercent: (index) => (index - 1.5) * 10 })
      tl.to(terraces, { yPercent: 0, duration: 0.9, stagger: 0.06, ease: 'power3.out' }, 'enter')
      const count = { n: 1860 }
      tl.to(
        count,
        {
          n: 2430,
          duration: 0.55,
          ease: 'power1.out',
          onUpdate: () => {
            if (elev) elev.textContent = Math.round(count.n).toLocaleString('en-US')
          },
        },
        'hold',
      )
      bindStops(tl, scope, terraces[1], 'hold', 0.7)
      tl.fromTo(
        exit,
        { autoAlpha: 0, scale: 1.08 },
        { autoAlpha: 1, scale: 1, duration: 0.75, ease: 'power2.inOut' },
        'exit',
      )
      return revert
    },
    { scrubDesktop: 1, scrubMobile: 0.7 },
  )

  return (
    <section ref={root} id="machu-picchu" className="scene scene-machu" data-theme="machu" data-chapter="machu-picchu" aria-labelledby="machu-picchu-title" style={themeStyle(dest)}>
      <p className="sr-only">{dest.summary}</p>
      <div className="terraces">
        {[0, 1, 2, 3].map((index) => (
          <div className="terrace" data-terrace key={index} style={{ '--i': index }}>
            <FilmImage id={dest.id} alt={index === 0 ? dest.alt : ''} decorative={index !== 0} />
          </div>
        ))}
      </div>
      <Dust color="rgba(230, 220, 190, 0.45)" count={28} />
      <div className="grade" />
      <div className="vignette" />
      <div className="scrim" />
      <div className="grain" />
      <SceneTitle id={dest.id} variant="machu" />
      <p className="elevation">
        <span data-elev>1,860</span> m
      </p>
      <ItineraryRail stops={dest.stops} />
      <div className="exit-layer exit-horizon" data-exit>
        <FilmImage id="maldives" alt="" decorative />
      </div>
    </section>
  )
})
