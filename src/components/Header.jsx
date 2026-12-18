import { chapters } from '../data/destinations.js'
import { useAmbient } from '../hooks/useAmbient.js'
import { scrollToChapter } from '../lib/scroll.js'
import { openTrip, useTrip } from '../state/trip.js'
import { setMenu, toggleMotion, toggleSound, useChapter, useMenu, useReduced, useSound } from '../state/ui.js'
import { AccountButton } from './AccountButton.jsx'

export function Header() {
  const active = useChapter()
  const open = useMenu()
  const reduced = useReduced()
  const sound = useSound()
  const { items, booking } = useTrip()
  const chapter = chapters.find((item) => item.id === active) || chapters[0]
  useAmbient(sound)

  return (
    <header className="site-header">
      <a
        className="logo"
        href="#taj-mahal"
        onClick={(event) => {
          event.preventDefault()
          scrollToChapter('taj-mahal')
        }}
      >
        Wanderly
      </a>
      <p className="chapter-index">
        <span>{chapter.index}</span>
        <span className="chapter-index-rule" />
        <span className="chapter-index-name">{chapter.name}</span>
      </p>
      <div className="header-actions">
        <AccountButton />
        <button
          type="button"
          className="icon-btn trip-btn-header"
          aria-label={`Open trip, ${items.length} ${items.length === 1 ? 'place' : 'places'}`}
          aria-controls="trip-panel"
          onClick={() => openTrip(booking ? 'done' : 'package')}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 8h12l-1 11H7z M9 8V6a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.4" />
          </svg>
          {items.length > 0 && <span className="trip-badge">{items.length}</span>}
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-pressed={sound}
          aria-label={sound ? 'Mute ambient sound' : 'Play ambient sound'}
          onClick={toggleSound}
        >
          <SoundIcon on={sound} />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-pressed={reduced}
          aria-label={reduced ? 'Enable motion' : 'Reduce motion'}
          onClick={toggleMotion}
        >
          <MotionIcon reduced={reduced} />
        </button>
        <button
          type="button"
          className="icon-btn menu-btn"
          aria-expanded={open}
          aria-controls="chapter-menu"
          aria-label={open ? 'Close chapters' : 'Open chapters'}
          onClick={() => setMenu(!open)}
        >
          <span />
          <span />
        </button>
      </div>
    </header>
  )
}

function SoundIcon({ on }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 10h3l5-4v12l-5-4H4z" fill="none" stroke="currentColor" strokeWidth="1.4" />
      {on ? <path d="M16 9c1.2 1 1.2 5 0 6M18.5 7c2 1.8 2 8.2 0 10" fill="none" stroke="currentColor" strokeWidth="1.4" /> : <path d="M16 10l5 5M21 10l-5 5" fill="none" stroke="currentColor" strokeWidth="1.4" />}
    </svg>
  )
}

function MotionIcon({ reduced }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" strokeWidth="1.4" />
      {reduced ? <path d="M8 12h8" stroke="currentColor" strokeWidth="1.4" /> : <path d="M12 8v8M8 12h8" stroke="currentColor" strokeWidth="1.4" />}
    </svg>
  )
}