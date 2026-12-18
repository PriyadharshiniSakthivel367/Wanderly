import { useSyncExternalStore } from 'react'
import { destinations } from '../data/destinations.js'
import { authStore, expireSession, requireAuth } from './auth.js'

const KEY = 'wanderly.trip.v1'
const empty = {
  items: [],
  guests: 2,
  startDate: '',
  promo: '',
  requests: '',
  payOption: 'full',
  traveler: { name: '', email: '', phone: '' },
  booking: null,
}

function createStore(initial, persistKey) {
  let state = initial
  const listeners = new Set()
  return {
    get: () => state,
    set(next) {
      state = typeof next === 'function' ? next(state) : next
      if (persistKey) {
        try {
          localStorage.setItem(persistKey, JSON.stringify(state))
        } catch {
          /* storage unavailable */
        }
      }
      listeners.forEach((fn) => fn())
    },
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
  }
}

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return empty
    const saved = JSON.parse(raw)
    return {
      ...empty,
      ...saved,
      items: Array.isArray(saved.items) ? saved.items : [],
      traveler: { ...empty.traveler, ...saved.traveler },
    }
  } catch {
    return empty
  }
}

const trip = createStore(load(), KEY)
const ui = createStore({ open: false, step: 'package', prefill: '', busy: false, error: '', toast: null })

export const useTrip = () => useSyncExternalStore(trip.subscribe, trip.get, trip.get)
export const useTripUi = () => useSyncExternalStore(ui.subscribe, ui.get, ui.get)

/* Pre-fill traveler name/email from the signed-in account (only empty fields) */
authStore.subscribe(() => {
  const user = authStore.get().user
  if (!user) return
  const t = trip.get().traveler
  if (t.name && t.email) return
  trip.set((s) => ({
    ...s,
    traveler: { ...s.traveler, name: s.traveler.name || user.name, email: s.traveler.email || user.email },
  }))
})

/* ---------- toasts ---------- */
let toastTimer
let toastId = 0
export function showToast(message, action = null) {
  window.clearTimeout(toastTimer)
  toastId += 1
  ui.set((u) => ({ ...u, toast: { id: toastId, message, action } }))
  toastTimer = window.setTimeout(closeToast, action ? 5000 : 3000)
}
export const closeToast = () => ui.set((u) => (u.toast ? { ...u, toast: null } : u))

/* ---------- trip editing ---------- */
export function toggleTrip(id) {
  const had = trip.get().items.includes(id)
  if (!had && !authStore.get().user) {
    requireAuth(() => toggleTrip(id), 'Sign in to add places to your trip')
    return
  }
  trip.set((s) => ({
    ...s,
    items: had ? s.items.filter((x) => x !== id) : [...s.items, id],
  }))
  const name = destinations.find((d) => d.id === id)?.name || 'Place'
  if (had) showToast(`${name} removed`, { label: 'Undo', run: () => toggleTrip(id) })
  else showToast(`${name} added to your trip`, { label: 'View', run: () => openTrip('package') })
}
export function removeFromTrip(id) {
  if (trip.get().items.includes(id)) toggleTrip(id)
}
export const setGuests = (n) => trip.set((s) => ({ ...s, guests: Math.max(1, Math.min(12, n)) }))
export const setStartDate = (startDate) => trip.set((s) => ({ ...s, startDate }))
export const setPromo = (promo) => trip.set((s) => ({ ...s, promo }))
export const setRequests = (requests) => trip.set((s) => ({ ...s, requests }))
export const setPayOption = (payOption) => trip.set((s) => ({ ...s, payOption }))
export const setTraveler = (patch) =>
  trip.set((s) => ({ ...s, traveler: { ...s.traveler, ...patch } }))

// Called on sign-out so personal details don't stay on a shared computer.
export function clearTrip() {
  trip.set({ ...empty })
  ui.set((u) => ({ ...u, open: false, step: 'package', prefill: '', busy: false, error: '' }))
}

/* ---------- API ---------- */
async function readJson(res) {
  try {
    return await res.json()
  } catch {
    return null
  }
}
const errorText = (e) =>
  e instanceof TypeError ? 'Network problem. Check your connection and try again.' : e.message

async function post(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await readJson(res)
  if (!res.ok || !data?.ref) {
    const err = new Error(data?.error || `Server problem (HTTP ${res.status}). Is the API running on port 3001?`)
    err.status = res.status
    throw err
  }
  return data
}

export async function confirmBooking() {
  if (ui.get().busy) return
  if (!authStore.get().user) {
    requireAuth(confirmBooking, 'Sign in to confirm your booking')
    return
  }
  const s = trip.get()
  ui.set((u) => ({ ...u, busy: true, error: '' }))
  try {
    const data = await post('/api/bookings', {
      items: s.items,
      guests: s.guests,
      startDate: s.startDate,
      traveler: s.traveler,
      promo: s.promo,
      requests: s.requests,
      payOption: s.payOption,
    })
    trip.set((x) => ({ ...x, booking: data }))
    ui.set((u) => ({ ...u, step: 'done', busy: false, error: '' }))
  } catch (e) {
    ui.set((u) => ({ ...u, busy: false, error: e.status === 401 ? '' : errorText(e) }))
    if (e.status === 401) expireSession(confirmBooking)
  }
}

export async function lookupBooking(ref, email) {
  if (ui.get().busy) return
  ui.set((u) => ({ ...u, busy: true, error: '' }))
  try {
    const data = await post('/api/bookings/lookup', { ref, email })
    trip.set((x) => ({ ...x, booking: data }))
    ui.set((u) => ({ ...u, step: 'done', busy: false, error: '' }))
  } catch (e) {
    ui.set((u) => ({ ...u, busy: false, error: errorText(e) }))
  }
}

export async function cancelBooking() {
  const b = trip.get().booking
  if (!b || ui.get().busy) return
  ui.set((u) => ({ ...u, busy: true, error: '' }))
  try {
    const data = await post(`/api/bookings/${encodeURIComponent(b.ref)}/cancel`, { email: b.traveler.email })
    trip.set((x) => ({ ...x, booking: data }))
    ui.set((u) => ({ ...u, busy: false }))
    showToast('Booking cancelled')
  } catch (e) {
    ui.set((u) => ({ ...u, busy: false, error: errorText(e) }))
  }
}

/* ---------- drawer ---------- */
export function resetTrip() {
  trip.set({ ...empty, traveler: trip.get().traveler })
  ui.set((u) => ({ ...u, open: true, step: 'package', prefill: '', error: '' }))
}
export const openTrip = (step = 'package', prefill = '') =>
  ui.set((u) => ({ ...u, open: true, step, prefill, error: '' }))
export const closeTrip = () => ui.set((u) => ({ ...u, open: false }))
export const setStep = (step) => ui.set((u) => ({ ...u, step, error: '' }))