//FilmImage.jsx
import { useEffect, useRef, useState } from 'react'
import { sourcesFor } from '../lib/images.js'

export function FilmImage({
  id,
  alt,
  priority = false,
  decorative = false,
  className = '',
}) {
  const frameRef = useRef(null)
  const [active, setActive] = useState(priority)
  const sources = sourcesFor(id)

  useEffect(() => {
    if (priority) return undefined
    const node = frameRef.current
    if (!node) return undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setActive(true)
        observer.disconnect()
      },
      { rootMargin: '400% 0px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [priority])

  return (
    <div
      ref={frameRef}
      className={`media-frame ${className}`}
      aria-hidden={decorative ? 'true' : undefined}
    >
      <div className="blur-up" style={{ backgroundImage: `url(${sources.thumb})` }} />
      {active ? (
        <picture>
          <source media="(max-width: 1023px)" srcSet={sources.mobileAvif} type="image/avif" />
          <source media="(max-width: 1023px)" srcSet={sources.mobileWebp} type="image/webp" />
          <source media="(min-width: 1024px)" srcSet={sources.avif} sizes="100vw" type="image/avif" />
          <source media="(min-width: 1024px)" srcSet={sources.webp} sizes="100vw" type="image/webp" />
          <img
            className={`fill-media ${priority ? 'hero-img' : ''}`}
            src={sources.fallback}
            alt={decorative ? '' : alt}
            draggable="false"
            decoding="async"
            fetchpriority={priority ? 'high' : 'auto'}
            loading={priority ? 'eager' : 'lazy'}
            onError={(event) => {
              event.currentTarget.style.opacity = '0'
            }}
          />
        </picture>
      ) : null}
    </div>
  )
}
