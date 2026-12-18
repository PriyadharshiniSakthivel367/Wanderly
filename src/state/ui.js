//ui.js
import { useSyncExternalStore } from 'react'

function createStore(initial) {
  let value = initial
  const listeners = new Set()
  return {
    get: () => value,
    set(next) {
      const resolved = typeof next === 'function' ? next(value) : next
      if (Object.is(resolved, value)) return
      value = resolved
      listeners.forEach((listener) => listener())
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

function useStore(store) {
  return useSyncExternalStore(store.subscribe, store.get, store.get)
}

export const chapterStore = createStore('taj-mahal')
export const menuStore = createStore(false)
export const soundStore = createStore(false)
export const motionStore = createStore(
  typeof document !== 'undefined' && document.documentElement.dataset.motion === 'reduce',
)

export const useChapter = () => useStore(chapterStore)
export const useMenu = () => useStore(menuStore)
export const useSound = () => useStore(soundStore)
export const useReduced = () => useStore(motionStore)

export function toggleMotion() {
  motionStore.set((value) => {
    const next = !value
    document.documentElement.dataset.motion = next ? 'reduce' : 'full'
    try {
      localStorage.setItem('wanderly-motion', next ? 'reduce' : 'full')
    } catch {
      /* ignore */
    }
    return next
  })
}

export function toggleSound() {
  soundStore.set((value) => !value)
}

export function setMenu(open) {
  menuStore.set(open)
}
