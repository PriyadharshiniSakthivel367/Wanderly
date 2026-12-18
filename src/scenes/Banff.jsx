//Banff.jsx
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

export const Banff = memo(function Banff() {
  const root = useRef(null)
  const dest = getDestination('banff')

  usePinnedScene(
    root,
    dest.id,
    (tl, { mode, root: scope }) => {
      const depths = [...scope.querySelectorAll('[data-depth]')]
      const shift = scope.querySelector('[data-shift]')
      const mist = scope.querySelector('[data-mist]')
      const photo = scope.querySelector('[data-exit-photo]')
      const revert = revealChars(scope, tl, 'enter', 0.05)
      depths.forEach((layer, index) => {
        const amount = (index - 1) * (mode === 'desktop' ? 7 : 3)
        tl.fromTo(layer, { yPercent: amount * 0.35 }, { yPercent: -amount, ease: 'none', duration: 2 }, 0)
      })
      const ridge = scope.querySelector('[data-ridge]')
      if (ridge && mode === 'desktop') {
        const length = ridge.getTotalLength()
        gsap.set(ridge, { strokeDasharray: length, strokeDashoffset: length })
        tl.to(ridge, { strokeDashoffset: 0, duration: 1, ease: 'power2.inOut' }, 'enter')
      }
      bindStops(tl, scope, shift, 'hold', 0.75)
      tl.fromTo(mist, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35, ease: 'power1.inOut' }, 'exit')
      tl.fromTo(photo, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.55, ease: 'power2.out' }, 'exit+=0.2')
      return revert
    },
    { scrubDesktop: 0.9, scrubMobile: 0.65 },
  )

  return (
    <section ref={root} id="banff" className="scene scene-banff" data-theme="banff" data-chapter="banff" aria-labelledby="banff-title" style={themeStyle(dest)}>
      <p className="sr-only">{dest.summary}</p>
      <div className="world">
        <div className="layer layer-sky" data-depth>
          <FilmImage id={dest.id} alt="" decorative />
        </div>
        <div className="layer" data-depth data-shift>
          <FilmImage id={dest.id} alt={dest.alt} />
        </div>
        <div className="layer layer-fore" data-depth>
          <FilmImage id={dest.id} alt="" decorative />
        </div>
      </div>
      <svg className="ridge" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">
        <path data-ridge d="M0 790 C240 770 380 730 560 748 C820 772 940 700 1160 724 C1300 742 1360 778 1440 760" />
      </svg>
      <Dust color="rgba(255,255,255,0.85)" count={40} />
      <div className="grade" />
      <div className="vignette" />
      <div className="scrim" />
      <div className="grain" />
      <SceneTitle id={dest.id} variant="banff" />
      <ItineraryRail stops={dest.stops} />
      <div className="exit-layer exit-mist" data-exit>
        <div className="mist" data-mist />
        <div data-exit-photo>
          <FilmImage id="machu-picchu" alt="" decorative />
        </div>
      </div>
    </section>
  )
})
