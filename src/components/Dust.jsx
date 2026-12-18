//Dust.jsx

import { useEffect, useRef } from 'react'
import { gsap, ScrollTrigger } from '../motion/register.js'
import { useReduced } from '../state/ui.js'

export function Dust({ color = 'rgba(255, 220, 170, 0.8)', count = 48 }) {
  const ref = useRef(null)
  const reduced = useReduced()

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || reduced) return undefined
    if (window.matchMedia('(max-width: 1023px)').matches) return undefined
    if ((navigator.hardwareConcurrency || 8) <= 4) return undefined

    const parent = canvas.parentElement
    const ctx = canvas.getContext('2d')
    const total = Math.min(60, count)
    const particles = Array.from({ length: total }, () => makeParticle(Math.random()))
    let live = false
    let width = 1
    let height = 1

    function makeParticle(y) {
      return {
        x: Math.random(),
        y,
        r: Math.random() * 1.5 + 0.3,
        s: Math.random() * 0.00032 + 0.00008,
        drift: (Math.random() - 0.5) * 0.00018,
        a: Math.random() * 0.35 + 0.12,
      }
    }

    function resize() {
      const rect = parent.getBoundingClientRect()
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    const trigger = ScrollTrigger.create({
      trigger: parent.closest('.scene') || parent,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => {
        live = self.isActive
      },
    })

    const draw = () => {
      if (!live || document.hidden || document.documentElement.classList.contains('is-loading')) return
      ctx.clearRect(0, 0, width, height)
      ctx.fillStyle = color
      for (let i = 0; i < total; i += 1) {
        const particle = particles[i]
        particle.y -= particle.s
        particle.x += particle.drift
        if (particle.y < -0.02) Object.assign(particle, makeParticle(1.02))
        ctx.globalAlpha = particle.a
        ctx.fillRect(particle.x * width, particle.y * height, particle.r, particle.r)
      }
      ctx.globalAlpha = 1
    }

    gsap.ticker.add(draw)
    window.addEventListener('resize', resize)
    return () => {
      gsap.ticker.remove(draw)
      trigger.kill()
      window.removeEventListener('resize', resize)
    }
  }, [reduced, color, count])

  return <canvas ref={ref} className="dust" aria-hidden="true" />
}
