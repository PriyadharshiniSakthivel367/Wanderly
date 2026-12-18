import { memo, useEffect, useRef } from 'react'
import { FilmImage } from '../components/FilmImage.jsx'
import { TripCta } from '../components/TripCta.jsx'
import { scrollToChapter } from '../lib/scroll.js'
import { gsap } from '../motion/register.js'
import { revealChars } from '../motion/split.js'
import { usePinnedScene } from '../motion/usePinnedScene.js'
import { useReduced } from '../state/ui.js'

export const Closing = memo(function Closing() {
  const root = useRef(null)
  const wrapRef = useRef(null)
  const btnRef = useRef(null)
  const reduced = useReduced()

  usePinnedScene(
    root,
    'where-next',
    (tl, { root: scope }) => {
      const zoom = scope.querySelector('[data-zoom]')
      const revert = revealChars(scope, tl, 'enter', 0.045)
      tl.fromTo(zoom, { scale: 1.22 }, { scale: 1, ease: 'dolly', duration: 1.6 }, 0)
      return revert
    },
    { scrubDesktop: 1.15, scrubMobile: 0.7, endDesktop: '+=200%', endMobile: '+=120%' },
  )

  useEffect(() => {
    if (reduced) return undefined
    if (!window.matchMedia('(min-width: 1024px)').matches) return undefined
    const wrap = wrapRef.current
    const button = btnRef.current
    if (!wrap || !button) return undefined
    const xTo = gsap.quickTo(button, 'x', { duration: 0.45, ease: 'cinema' })
    const yTo = gsap.quickTo(button, 'y', { duration: 0.45, ease: 'cinema' })
    const onMove = (event) => {
      const rect = wrap.getBoundingClientRect()
      const dx = event.clientX - (rect.left + rect.width / 2)
      const dy = event.clientY - (rect.top + rect.height / 2)
      if (Math.hypot(dx, dy) < 180) {
        xTo(dx * 0.35)
        yTo(dy * 0.35)
      } else {
        xTo(0)
        yTo(0)
      }
    }
    const reset = () => {
      xTo(0)
      yTo(0)
    }
    wrap.addEventListener('mousemove', onMove)
    wrap.addEventListener('mouseleave', reset)
    return () => {
      wrap.removeEventListener('mousemove', onMove)
      wrap.removeEventListener('mouseleave', reset)
    }
  }, [reduced])

  return (
    <section ref={root} id="where-next" className="scene scene-close" data-theme="close" data-chapter="where-next" aria-labelledby="where-next-title">
      <div className="close-zoom" data-zoom>
        <FilmImage id="maldives" alt="" decorative />
      </div>
      <div className="vignette" />
      <div className="scrim" />
      <div className="grain" />
      <div className="close-copy">
        <p className="eyebrow"><span>08</span><i /><span>The last frame</span></p>
        <h2 id="where-next-title" className="display display-close">
          <span className="line"><span className="line-inner" data-split>Where</span></span>
          <span className="line"><span className="line-inner" data-split>next?</span></span>
        </h2>
        <p className="close-note">Six places. One continuous take. Arrows move between chapters.</p>
        <div className="magnetic-wrap" ref={wrapRef}>
          <button ref={btnRef} type="button" className="magnetic" onClick={() => scrollToChapter('taj-mahal')}>
            Begin again
          </button>
        </div>
        <TripCta />
      </div>
    </section>
  )
})