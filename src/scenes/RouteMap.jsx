//RouteMap.jsx
import { memo, useRef } from 'react'
import { destinations } from '../data/destinations.js'
import { FilmImage } from '../components/FilmImage.jsx'
import { gsap } from '../motion/register.js'
import { usePinnedScene } from '../motion/usePinnedScene.js'

export const RouteMap = memo(function RouteMap() {
  const root = useRef(null)

  usePinnedScene(
    root,
    'route',
    (tl, { root: scope }) => {
      const track = scope.querySelector('[data-track]')
      const path = scope.querySelector('[data-route]')
      const marker = scope.querySelector('[data-marker]')
      const name = scope.querySelector('[data-route-name]')
      const labels = [...scope.querySelectorAll('[data-route-label]')]
      const photos = [...scope.querySelectorAll('[data-route-photo]')]
      const length = path.getTotalLength()
      gsap.set(path, { strokeDasharray: length, strokeDashoffset: length })
      let current = -1
      tl.to(
        track,
        {
          x: () => -(track.scrollWidth - window.innerWidth),
          ease: 'none',
          duration: 1,
          onUpdate() {
            const progress = this.progress()
            const point = path.getPointAtLength(length * progress)
            marker.setAttribute('cx', point.x)
            marker.setAttribute('cy', point.y)
            path.style.strokeDashoffset = String(length * (1 - progress))
            const index = Math.min(destinations.length - 1, Math.floor(progress * destinations.length))
            if (index === current) return
            current = index
            name.textContent = destinations[index].name
            labels.forEach((label, labelIndex) => label.classList.toggle('is-active', labelIndex === index))
            photos.forEach((photo, photoIndex) => photo.classList.toggle('is-active', photoIndex === index))
          },
        },
        0,
      )
    },
    {
      scrubDesktop: 1,
      scrubMobile: 0.75,
      getEnd: (_mode, scope) => {
        const track = scope.querySelector('[data-track]')
        return `+=${Math.max(window.innerHeight * 1.2, track.scrollWidth - window.innerWidth)}`
      },
    },
  )

  return (
    <section id="route" ref={root} className="scene scene-route" data-theme="route" data-chapter="route" aria-labelledby="route-title">
      <h2 id="route-title" className="sr-only">The route</h2>
      <div className="route-photos" aria-hidden="true">
        {destinations.map((dest, index) => (
          <div key={dest.id} data-route-photo className={index === 0 ? 'is-active' : ''}>
            <FilmImage id={dest.id} alt="" decorative />
          </div>
        ))}
      </div>
      <div className="route-copy">
        <p className="eyebrow"><span>07</span><i /><span>One continuous take</span></p>
        <p className="route-name" data-route-name>Taj Mahal</p>
      </div>
      <div className="route-track" data-track>
        <svg className="route-svg" viewBox="0 0 3200 900" preserveAspectRatio="none" aria-hidden="true">
          <path data-route d="M80 640 C420 640 520 280 980 300 C1460 322 1560 700 2060 540 C2460 420 2680 210 3120 300" />
          <circle data-marker r="9" cx="80" cy="640" />
        </svg>
        <ol className="route-labels">
          {destinations.map((dest, index) => (
            <li key={dest.id} data-route-label className={index === 0 ? 'route-label is-active' : 'route-label'} style={{ left: `${8 + index * 15.2}%` }}>
              <span>{dest.index}</span>
              <strong>{dest.name}</strong>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
})
