//TajMahal.jsx

import { memo, useRef } from 'react'
import { getDestination } from '../data/destinations.js'
import { Dust } from '../components/Dust.jsx'
import { FilmImage } from '../components/FilmImage.jsx'
import { ItineraryRail } from '../components/ItineraryRail.jsx'
import { SceneTitle } from '../components/SceneTitle.jsx'
import { themeStyle } from '../components/theme.js'
//import { gsap } from '../motion/register.js'
import { bindStops, prepareOpeningTitle } from '../motion/split.js'
import { usePinnedScene } from '../motion/usePinnedScene.js'

export const TajMahal = memo(function TajMahal() {
  const root = useRef(null)
  const dest = getDestination('taj-mahal')

  usePinnedScene(
    root,
    dest.id,
    (tl, { mode, root: scope }) => {
      const camera = scope.querySelector('[data-camera]')
      const sky = scope.querySelector('[data-sky]')
      const fore = scope.querySelector('[data-fore]')
      const shift = scope.querySelector('[data-shift]')
      const sweep = scope.querySelector('[data-sweep]')
      const iris = scope.querySelector('[data-exit]')
      const opening = prepareOpeningTitle(scope)
      const onReady = () => opening.play()
      if (document.documentElement.dataset.ready === 'true') onReady()
      else window.addEventListener('wanderly:ready', onReady, { once: true })

      tl.fromTo(
        camera,
        { scale: 1, yPercent: 0 },
        {
          scale: mode === 'desktop' ? 1.18 : 1.1,
          yPercent: mode === 'desktop' ? -3.5 : -2,
          ease: 'expo.out',
          duration: 1.45,
        },
        'enter',
      )
      if (mode === 'desktop') {
        tl.fromTo(sky, { yPercent: -2, scale: 1.05 }, { yPercent: 3, scale: 1.08, ease: 'none', duration: 2.3 }, 0)
        tl.fromTo(fore, { yPercent: 4 }, { yPercent: -8, ease: 'none', duration: 2.2 }, 0)
      }
      tl.fromTo(sweep, { xPercent: -65 }, { xPercent: 65, ease: 'sine.inOut', duration: 1.5 }, 'enter')
      bindStops(tl, scope, shift, 'hold', 0.8)
      tl.fromTo(
        iris,
        { opacity: 0, scale: 1.06 },
        { opacity: 1, scale: 1, ease: 'power2.inOut', duration: 0.75 },
        'exit',
      )
      tl.to(camera, { scale: mode === 'desktop' ? 1.42 : 1.22, yPercent: -6, ease: 'dolly', duration: 0.75 }, 'exit')


      return () => {
        window.removeEventListener('wanderly:ready', onReady)
        opening.revert()
        //ripple?.scrollTrigger?.kill()
        //ripple?.kill()
      }
    },
    { scrubDesktop: 1, scrubMobile: 0.7 },
  )

  return (
    <section
      ref={root}
      id="taj-mahal"
      className="scene scene-taj"
      data-theme="taj"
      data-chapter="taj-mahal"
      aria-labelledby="taj-mahal-title"
      style={themeStyle(dest)}
    >
      <p className="sr-only">{dest.summary}</p>
      <div className="world" data-camera>
        <div className="layer layer-sky" data-sky>
          <FilmImage id={dest.id} alt="" decorative />
        </div>
        <div className="layer" data-shift>
          <FilmImage id={dest.id} alt={dest.alt} priority />
        </div>
        <div className="layer layer-fore" data-fore>
          <FilmImage id={dest.id} alt="" decorative />
        </div>
        <div className="reflection">
          <FilmImage id={dest.id} alt="" decorative />
        </div>
      </div>
      
      <div className="sweep" data-sweep />
      <Dust />
      <div className="grade" />
      <div className="vignette" />
      <div className="scrim" />
      <div className="grain" />
      <SceneTitle id={dest.id} as="h1" variant="taj" />
      <ItineraryRail stops={dest.stops} />
      <div className="exit-layer exit-iris" data-exit>
        <FilmImage id="santorini" alt="" decorative />
      </div>
    </section>
  )
})
