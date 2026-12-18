import { useEffect, useRef, useState } from 'react'
import { gsap } from '../motion/register.js'
import { chapters } from '../data/destinations.js'
import { sourcesFor } from '../lib/images.js'
import { scrollToChapter } from '../lib/scroll.js'
import { setMenu, useMenu } from '../state/ui.js'

export function MenuOverlay() {
  const open = useMenu()
  const ref = useRef(null)
  const [preview, setPreview] = useState(chapters[0].image)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const panel = ref.current
    if (!panel) return undefined
    if (open) {
      setVisible(true)
      document.documentElement.classList.add('menu-open')
      window.__lenis?.stop()
      gsap.fromTo(panel, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.7, ease: 'cinema' })
      gsap.fromTo(
        panel.querySelectorAll('[data-link]'),
        { yPercent: 30, autoAlpha: 0 },
        { yPercent: 0, autoAlpha: 1, stagger: 0.05, duration: 0.55, ease: 'power4.out', delay: 0.12 },
      )
      const first = panel.querySelector('button')
      window.setTimeout(() => first?.focus(), 80)
      return undefined
    }
    if (!visible) return undefined
    gsap.to(panel, {
      clipPath: 'inset(0 0 100% 0)',
      duration: 0.45,
      ease: 'cinema',
      onComplete: () => {
        setVisible(false)
        document.documentElement.classList.remove('menu-open')
        window.__lenis?.start()
      },
    })
    return undefined
  }, [open, visible])

  useEffect(() => {
    if (!open) return undefined
    const panel = ref.current
    const nodes = [...panel.querySelectorAll('button')]
    const first = nodes[0]
    const last = nodes[nodes.length - 1]
    const onKey = (event) => {
      if (event.key !== 'Tab') return
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    panel.addEventListener('keydown', onKey)
    return () => panel.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div
      ref={ref}
      id="chapter-menu"
      className="menu"
      role="dialog"
      aria-modal="true"
      aria-label="Chapters"
      aria-hidden={open ? 'false' : 'true'}
      data-open={open ? 'true' : 'false'}
      hidden={!visible && !open}
    >
      <ol className="menu-list" data-lenis-prevent>
        {chapters.map((chapter) => (
          <li key={chapter.id}>
            <button
              type="button"
              data-link
              onMouseEnter={() => setPreview(chapter.image)}
              onFocus={() => setPreview(chapter.image)}
              onClick={() => scrollToChapter(chapter.id)}
            >
              <span>{chapter.index}</span>
              <strong>{chapter.name}</strong>
            </button>
          </li>
        ))}
      </ol>
      <div className="menu-preview">
        <img src={sourcesFor(preview).preview} alt="" />
      </div>
    </div>
  )
}
