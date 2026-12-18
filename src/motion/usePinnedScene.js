//usePinnedScene.js

import { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import { gsap } from './register.js'
import { chapterStore, useReduced } from '../state/ui.js'

const smooth = (v) => Math.max(0.2, v * 0.5)

export function usePinnedScene(scope, id, build, options = {}) {
  const reduced = useReduced()
  const optionsRef = useRef(options)
  optionsRef.current = options

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return undefined

      if (reduced) {
        root.classList.add('is-reduced')
        const observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) chapterStore.set(id)
            })
          },
          { threshold: 0.55 },
        )
        observer.observe(root)
        return () => {
          observer.disconnect()
          root.classList.remove('is-reduced')
        }
      }

      root.classList.remove('is-reduced')
      const mm = gsap.matchMedia()

      const run = (mode) => {
        const opts = optionsRef.current
        const tl = gsap.timeline({
          scrollTrigger: {
            id,
            trigger: root,
            start: 'top top',
            end: () => {
              if (opts.getEnd) return opts.getEnd(mode, root)
              return mode === 'desktop' ? opts.endDesktop || '+=300%' : opts.endMobile || '+=150%'
            },
            pin: true,
            scrub: mode === 'desktop' ? smooth(opts.scrubDesktop ?? 0.95) : smooth(opts.scrubMobile ?? 0.65),
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onToggle: (self) => {
              root.classList.toggle('is-active', self.isActive)
              if (self.isActive) chapterStore.set(id)
            },
          },
        })
        tl.addLabel('enter', 0)
        tl.addLabel('hold', 0.85)
        tl.addLabel('exit', 1.7)
        return build(tl, { mode, root })
      }

      mm.add('(min-width: 1024px)', () => run('desktop'))
      mm.add('(max-width: 1023px)', () => run('mobile'))

      return () => mm.revert()
    },
    { scope, dependencies: [reduced], revertOnUpdate: true },
  )
}
