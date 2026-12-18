import { useEffect, useRef, useState } from 'react'
import { closeAuth, setAuthMode, submitAuth, useAuth } from '../state/auth.js'

export function AuthModal() {
  const { open, mode, reason, busy, error } = useAuth()
  const ref = useRef(null)
  const lastFocus = useRef(null)
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [localError, setLocalError] = useState('')
  const signup = mode === 'signup'

  useEffect(() => {
    setLocalError('')
  }, [mode, open])

  useEffect(() => {
    if (!open) return undefined
    const root = document.documentElement
    const addedClass = !root.classList.contains('trip-open')
    const lenis = window.__lenis
    const wasStopped = Boolean(lenis?.isStopped)
    lastFocus.current = document.activeElement
    if (addedClass) root.classList.add('trip-open') // pauses chapter arrow keys
    if (!wasStopped) lenis?.stop()
    const timer = window.setTimeout(() => ref.current?.querySelector('input')?.focus(), 80)
    return () => {
      window.clearTimeout(timer)
      if (addedClass) root.classList.remove('trip-open')
      if (!wasStopped) lenis?.start()
      lastFocus.current?.focus?.()
      setForm((f) => ({ ...f, password: '' }))
    }
  }, [open])

  const onKeyDown = (event) => {
    event.stopPropagation() // keep keys away from the chapter navigation
    if (event.key === 'Escape') return closeAuth()
    if (event.key !== 'Tab') return undefined
    const nodes = [...ref.current.querySelectorAll('button:not([disabled]), input')]
    const first = nodes[0]
    const last = nodes[nodes.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
    return undefined
  }

  const submit = (event) => {
    event.preventDefault()
    if (signup && form.name.trim().length < 2) return setLocalError('Please enter your name.')
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setLocalError('Please enter a valid email.')
    if (form.password.length < 8) return setLocalError('Password must be at least 8 characters.')
    setLocalError('')
    return submitAuth(mode, form)
  }

  const set = (key) => (event) => setForm((f) => ({ ...f, [key]: event.target.value }))
  const message = localError || error

  return (
    <>
      <div className="auth-scrim" data-open={open} onClick={closeAuth} aria-hidden="true" />
      <div
        ref={ref}
        className="auth-modal"
        role="dialog"
        aria-modal="true"
        aria-label={signup ? 'Create account' : 'Sign in'}
        aria-hidden={!open}
        data-open={open}
        onKeyDown={onKeyDown}
      >
        <button type="button" className="trip-close auth-close" aria-label="Close" onClick={closeAuth}>
          ×
        </button>
        <p className="trip-kicker">{reason || 'Welcome'}</p>
        <h2>{signup ? 'Create account' : 'Sign in'}</h2>
        <p className="auth-sub">
          {signup ? 'One account to plan, book and manage your trips.' : 'Welcome back. Pick up where you left off.'}
        </p>

        <form className="trip-form" noValidate onSubmit={submit}>
          {signup && (
            <label className="trip-field">
              <span>Full name</span>
              <input type="text" autoComplete="name" value={form.name} onChange={set('name')} />
            </label>
          )}
          <label className="trip-field">
            <span>Email</span>
            <input type="email" autoComplete="email" value={form.email} onChange={set('email')} />
          </label>
          <label className="trip-field">
            <span>Password{signup ? ' (8+ characters)' : ''}</span>
            <input
              type="password"
              autoComplete={signup ? 'new-password' : 'current-password'}
              value={form.password}
              onChange={set('password')}
            />
          </label>
          {message && <p className="trip-error" role="alert">{message}</p>}
          <button type="submit" className="trip-btn" disabled={busy}>
            {busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="auth-switch">
          {signup ? 'Already have an account?' : 'New to Wanderly?'}{' '}
          <button type="button" className="trip-link" onClick={() => setAuthMode(signup ? 'login' : 'signup')}>
            {signup ? 'Sign in' : 'Create an account'}
          </button>
        </p>
      </div>
    </>
  )
}