import { useEffect } from 'react'

export function useAmbient(enabled) {
  useEffect(() => {
    if (!enabled) return undefined
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return undefined
    const ctx = new AudioCtx()
    const gain = ctx.createGain()
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 420
    gain.gain.value = 0.0001
    const low = ctx.createOscillator()
    const high = ctx.createOscillator()
    low.type = 'sine'
    high.type = 'sine'
    low.frequency.value = 110
    high.frequency.value = 164.8
    high.detune.value = 7
    low.connect(filter)
    high.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    low.start()
    high.start()
    ctx.resume().catch(() => {})
    gain.gain.linearRampToValueAtTime(0.016, ctx.currentTime + 1.1)
    return () => {
      gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.25)
      window.setTimeout(() => ctx.close().catch(() => {}), 320)
    }
  }, [enabled])
}
