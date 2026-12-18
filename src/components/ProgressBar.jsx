import { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import { ScrollTrigger } from '../motion/register.js'

export function ProgressBar() {
  const ref = useRef(null)
  useGSAP(() => {
    const bar = ref.current
    ScrollTrigger.create({
      id: 'progress',
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        bar.style.transform = `scaleX(${self.progress})`
      },
    })
  })
  return (
    <div className="progress-bar" aria-hidden="true">
      <span ref={ref} />
    </div>
  )
}
