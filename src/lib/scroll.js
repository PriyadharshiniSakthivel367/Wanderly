
//scroll.js
import { chapters } from '../data/destinations.js'
import { chapterStore, menuStore, motionStore, setMenu } from '../state/ui.js'

export function scrollToChapter(id) {
  const el = document.getElementById(id)
  if (!el) return
  setMenu(false)
  const reduced = motionStore.get()
  const lenis = window.__lenis
  if (lenis && !reduced) {
    lenis.scrollTo(el, {
      offset: 0,
      duration: 1.35,
      force: true,
      lock: true,
      easing: (t) => 1 - (1 - t) ** 4,
    })
  } else {
    el.scrollIntoView({ behavior: 'auto', block: 'start' })
  }
  history.replaceState(null, '', `#${id}`)
}

export function bindChapterKeys() {
  const onKey = (event) => {
    const tag = document.activeElement?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA') return
    if (document.documentElement.classList.contains('trip-open')) return
    if (event.key === 'Escape') {
      if (menuStore.get()) setMenu(false)
      return
    }
    if (menuStore.get()) return
    const nextKey = event.key === 'ArrowDown' || event.key === 'PageDown'
    const prevKey = event.key === 'ArrowUp' || event.key === 'PageUp'
    if (!nextKey && !prevKey) return
    event.preventDefault()
    const ids = chapters.map((chapter) => chapter.id)
    const current = chapterStore.get() || ids[0]
    let index = ids.indexOf(current)
    if (index < 0) index = 0
    const dir = nextKey ? 1 : -1
    scrollToChapter(ids[Math.max(0, Math.min(ids.length - 1, index + dir))])
  }
  window.addEventListener('keydown', onKey)
  return () => window.removeEventListener('keydown', onKey)
}
