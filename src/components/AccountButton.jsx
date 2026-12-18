import { useEffect, useRef, useState } from 'react'
import { logout, openAuth, useAuth } from '../state/auth.js'
import { clearTrip, openTrip, showToast, useTrip } from '../state/trip.js'

export function AccountButton() {
  const { user } = useAuth()
  const { booking } = useTrip()
  const [menu, setMenu] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!menu) return undefined
    const onDown = (event) => {
      if (!ref.current?.contains(event.target)) setMenu(false)
    }
    const onKey = (event) => event.key === 'Escape' && setMenu(false)
    document.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [menu])

  if (!user) {
    return (
      <button type="button" className="icon-btn" aria-label="Sign in" onClick={() => openAuth('login')}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="9" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M5 19c1.2-3.4 3.8-5 7-5s5.8 1.6 7 5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      </button>
    )
  }

  const signOut = async () => {
    setMenu(false)
    await logout()
    clearTrip()
    showToast('Signed out')
  }

  return (
    <div className="acct" ref={ref}>
      <button
        type="button"
        className="icon-btn"
        aria-label="Account menu"
        aria-haspopup="menu"
        aria-expanded={menu}
        onClick={() => setMenu((v) => !v)}
      >
        <span className="acct-avatar">{user.name.trim().charAt(0).toUpperCase()}</span>
      </button>
      {menu && (
        <div className="acct-menu" role="menu">
          <p>
            <strong>{user.name}</strong>
            <small>{user.email}</small>
          </p>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenu(false)
              openTrip(booking ? 'done' : 'package')
            }}
          >
            My trip
          </button>
          <button type="button" role="menuitem" onClick={signOut}>Sign out</button>
        </div>
      )}
    </div>
  )
}