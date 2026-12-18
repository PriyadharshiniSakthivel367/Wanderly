//useLenis.js
import { useEffect } from 'react'
import Lenis from 'lenis'
import { gsap, ScrollTrigger } from '../motion/register.js'

export function useLenis(enabled) {
  useEffect(() => {
    if (!enabled) {
      window.__lenis = null
      return undefined
    }
    const lenis = new Lenis({
      autoRaf: false,
      smoothWheel: true,
      syncTouch: false,
      lerp: 0.11,
    })
    window.__lenis = lenis
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (time) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    const onRefresh = () => lenis.resize()
    ScrollTrigger.addEventListener('refresh', onRefresh)
    requestAnimationFrame(() => ScrollTrigger.refresh())
    return () => {
      ScrollTrigger.removeEventListener('refresh', onRefresh)
      gsap.ticker.remove(tick)
      lenis.destroy()
      if (window.__lenis === lenis) window.__lenis = null
    }
  }, [enabled])
}
