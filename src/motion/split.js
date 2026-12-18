//split.js
import { gsap } from './register.js'

export function splitChars(el) {
  const original = el.textContent ?? ''
  const chars = []
  el.setAttribute('aria-label', original.trim())
  el.textContent = ''
  for (const ch of original) {
    const mask = document.createElement('span')
    mask.className = 'char-mask'
    const inner = document.createElement('span')
    inner.className = 'char'
    inner.textContent = ch === ' ' ? '\u00A0' : ch
    mask.appendChild(inner)
    el.appendChild(mask)
    chars.push(inner)
  }
  return {
    chars,
    revert() {
      el.textContent = original
      el.removeAttribute('aria-label')
    },
  }
}

export function collectSplits(root, selector = '[data-split]') {
  return [...root.querySelectorAll(selector)].map((node) => splitChars(node))
}

export function revealChars(root, tl, position, stagger = 0.06) {
  const parts = collectSplits(root)
  const chars = parts.flatMap((part) => part.chars)
  if (chars.length) {
    tl.fromTo(
      chars,
      { yPercent: 110 },
      { yPercent: 0, duration: 0.5, stagger, ease: 'power4.out' },
      position,
    )
  }
  return () => parts.forEach((part) => part.revert())
}

export function revealLines(root, tl, position) {
  const lines = [...root.querySelectorAll('[data-line]')]
  if (lines.length) {
    tl.fromTo(
      lines,
      { yPercent: 110 },
      { yPercent: 0, duration: 0.7, stagger: 0.1, ease: 'power4.out' },
      position,
    )
  }
}

export function bindStops(tl, root, shiftEl, position = 'hold', duration = 0.8) {
  const stops = [...root.querySelectorAll('[data-stop]')]
  if (!stops.length) return
  const shifts = [
    { x: 0, y: 0 },
    { x: -1.8, y: -1.1 },
    { x: 1.5, y: -0.4 },
    { x: -0.6, y: 1.2 },
    { x: 1.2, y: 0.5 },
  ]
  const step = duration / stops.length
  if (shiftEl) {
    stops.forEach((_, index) => {
      const shift = shifts[index % shifts.length]
      tl.to(
        shiftEl,
        { xPercent: shift.x, yPercent: shift.y, duration: step, ease: 'power1.inOut' },
        `${position}+=${step * index}`,
      )
    })
  }
  const probe = { i: 0 }
  let current = -1
  tl.to(
    probe,
    {
      i: stops.length - 1,
      duration,
      ease: 'none',
      onUpdate() {
        const index = Math.max(0, Math.min(stops.length - 1, Math.round(probe.i)))
        if (index === current) return
        current = index
        stops.forEach((el, idx) => {
          el.classList.toggle('is-active', idx === index)
          if (idx === index) el.setAttribute('aria-current', 'step')
          else el.removeAttribute('aria-current')
        })
      },
    },
    position,
  )
}

export function prepareOpeningTitle(root) {
  const parts = collectSplits(root)
  const chars = parts.flatMap((part) => part.chars)
  const subtitle = root.querySelector('[data-subtitle]')
  if (chars.length) gsap.set(chars, { yPercent: 110 })
  if (subtitle) gsap.set(subtitle, { autoAlpha: 0 })
  const play = () => {
    if (chars.length) {
      gsap.to(chars, { yPercent: 0, duration: 0.9, stagger: 0.06, ease: 'power4.out' })
    }
    if (subtitle) {
      gsap.to(subtitle, { autoAlpha: 1, duration: 0.4, delay: 0.45, ease: 'power2.out' })
    }
  }
  return {
    play,
    revert() {
      parts.forEach((part) => part.revert())
      if (subtitle) gsap.set(subtitle, { clearProps: 'opacity,visibility' })
    },
  }
}
