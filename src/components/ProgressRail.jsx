import { useEffect } from 'react'
import { chapters } from '../data/destinations.js'
import { scrollToChapter } from '../lib/scroll.js'
import { useChapter } from '../state/ui.js'

export function ProgressRail() {
  const active = useChapter()

  useEffect(() => {
    const chapter = chapters.find((item) => item.id === active)
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta && chapter) meta.setAttribute('content', chapter.ink)
  }, [active])

  return (
    <nav className="progress-rail" aria-label="Chapters">
      <ol>
        {chapters.map((chapter) => {
          const current = active === chapter.id
          return (
            <li key={chapter.id}>
              <button
                type="button"
                aria-current={current ? 'true' : undefined}
                onClick={() => scrollToChapter(chapter.id)}
              >
                <span className="tick-label">{chapter.name}</span>
                <span className="tick-mark" />
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
