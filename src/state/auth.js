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
      listeners.forEach((fn) => fn())
    },
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
  }
}

export const authStore = createStore({
  user: null,
  ready: false,
  open: false,
  mode: 'login', // 'login' | 'signup'
  reason: '',
  busy: false,
  error: '',
})

let pending = null // the action to continue after signing in

export const useAuth = () => useSyncExternalStore(authStore.subscribe, authStore.get, authStore.get)
export const getUser = () => authStore.get().user

async function api(url, body) {
  const res = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  let data = null
  try {
    data = await res.json()
  } catch {
    /* not JSON */
  }
  if (!res.ok) throw new Error(data?.error || `Server problem (HTTP ${res.status}). Is the API running?`)
  return data
}

export async function loadSession() {
  try {
    const data = await api('/api/auth/me')
    authStore.set((s) => ({ ...s, user: data.user, ready: true }))
  } catch {
    authStore.set((s) => ({ ...s, ready: true }))
  }
}

export const openAuth = (mode = 'login', reason = '') =>
  authStore.set((s) => ({ ...s, open: true, mode, reason, error: '' }))

export function closeAuth() {
  pending = null
  authStore.set((s) => ({ ...s, open: false, busy: false, error: '' }))
}

export const setAuthMode = (mode) => authStore.set((s) => ({ ...s, mode, error: '' }))

// Run `action` now if signed in, otherwise ask the visitor to sign in first.
export function requireAuth(action, reason = 'Sign in to continue') {
  if (getUser()) {
    action()
    return true
  }
  pending = action
  openAuth('login', reason)
  return false
}

// Used when the server says the session is gone (401).
export function expireSession(action, reason = 'Your session ended. Please sign in again.') {
  authStore.set((s) => ({ ...s, user: null }))
  pending = action
  openAuth('login', reason)
}

export async function submitAuth(mode, { name, email, password }) {
  if (authStore.get().busy) return
  authStore.set((s) => ({ ...s, busy: true, error: '' }))
  try {
    const data =
      mode === 'signup'
        ? await api('/api/auth/signup', { name, email, password })
        : await api('/api/auth/login', { email, password })
    const run = pending
    pending = null
    authStore.set((s) => ({ ...s, user: data.user, open: false, busy: false, error: '' }))
    if (run) window.setTimeout(run, 150)
  } catch (e) {
    const message = e instanceof TypeError ? 'Network problem. Check your connection and try again.' : e.message
    authStore.set((s) => ({ ...s, busy: false, error: message }))
  }
}

export async function logout() {
  try {
    await api('/api/auth/logout', {})
  } catch {
    /* clear locally anyway */
  }
  pending = null
  authStore.set((s) => ({ ...s, user: null }))
}