import { useEffect, useRef } from 'react'
import { gsap } from '../motion/register.js'

function wait(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

async function decodeHero() {
  const img = document.querySelector('.hero-img')
  if (!img) return
  if (!img.complete) {
    await new Promise((resolve) => {
      img.addEventListener('load', resolve, { once: true })
      img.addEventListener('error', resolve, { once: true })
    })
  }
  try {
    await img.decode()
  } catch {
    /* the grade still covers the frame */
  }
}

export function Preloader({ onDone }) {
  const root = useRef(null)
  const counter = useRef(null)
  const done = useRef(onDone)
  done.current = onDone

  useEffect(() => {
    const node = root.current
    document.documentElement.classList.add('is-loading')
    let finished = false
    const letters = node.querySelectorAll('.pre-char')
    const rule = node.querySelector('.pre-rule')
    const value = { n: 0 }
    const tl = gsap.timeline()
    tl.to(value, {
      n: 100,
      duration: 1.4,
      ease: 'power2.inOut',
      onUpdate: () => {
        if (counter.current) counter.current.textContent = String(Math.round(value.n)).padStart(3, '0')
      },
    })
    tl.fromTo(letters, { yPercent: 110 }, { yPercent: 0, stagger: 0.05, duration: 0.8, ease: 'cinema' }, 0.15)
    tl.fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: 'cinema' }, 0.55)

    const finish = () => {
      if (finished) return
      finished = true
      document.documentElement.classList.remove('is-loading')
      document.documentElement.dataset.ready = 'true'
      window.dispatchEvent(new Event('wanderly:ready'))
      done.current()
    }

    const gate = Promise.all([
      wait(1400),
      Promise.race([
        Promise.all([document.fonts?.ready ?? Promise.resolve(), decodeHero()]),
        wait(1800),
      ]),
    ])

    gate.then(() => {
      if (!node.isConnected) return
      tl.to(node, {
        clipPath: 'inset(0 0 100% 0)',
        duration: 0.55,
        ease: 'cinema',
        onComplete: finish,
      })
    })

    return () => {
      finished = true
      tl.kill()
    }
  }, [])

  return (
    <div ref={root} className="preloader" role="status" aria-label="Loading Wanderly">
      <p className="pre-logo" aria-hidden="true">
        {'WANDERLY'.split('').map((letter) => (
          <span className="pre-mask" key={letter}>
            <span className="pre-char">{letter}</span>
          </span>
        ))}
      </p>
      <span className="pre-rule" aria-hidden="true" />
      <p className="pre-count" ref={counter} aria-hidden="true">
        000
      </p>
    </div>
  )
}
