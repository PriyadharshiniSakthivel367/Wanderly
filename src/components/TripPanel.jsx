import { useEffect, useMemo, useRef, useState } from 'react'
import { FREE_CANCEL_DAYS, PROMOS } from '../data/packages.js'
import { addDays, buildIcs, buildPlan, downloadFile, formatMoney, priceBreakdown } from '../lib/trip.js'
import {
  cancelBooking,
  closeTrip,
  confirmBooking,
  lookupBooking,
  openTrip,
  removeFromTrip,
  resetTrip,
  setGuests,
  setPayOption,
  setPromo,
  setRequests,
  setStartDate,
  setStep,
  setTraveler,
  showToast,
  useTrip,
  useTripUi,
} from '../state/trip.js'

const STEPS = [
  ['package', 'Package'],
  ['details', 'Details'],
  ['review', 'Review'],
]

export function TripPanel() {
  const trip = useTrip()
  const { open, step, prefill } = useTripUi()
  const ref = useRef(null)
  const lastFocus = useRef(null)

  const done = step === 'done' && trip.booking ? trip.booking : null
  const view = done ? 'done' : step === 'done' ? 'package' : step
  const source = done || trip
  const plan = useMemo(() => buildPlan(source.items, source.startDate), [source.items, source.startDate])
  // Older saved bookings may lack the new price fields, so recompute those.
  const pricing =
    done && done.fees != null ? done : priceBreakdown(source.items, source.guests, source.promo)
  const cancelled = done?.status === 'cancelled'

  // Deep link: /?booking=WDL-XXXXXX opens the "find booking" step
  useEffect(() => {
    const url = new URL(window.location.href)
    const code = url.searchParams.get('booking')
    if (!code) return
    openTrip('find', code.toUpperCase())
    url.searchParams.delete('booking')
    window.history.replaceState(null, '', url.pathname + url.search + url.hash)
  }, [])

  useEffect(() => {
    if (!open) return undefined
    const panel = ref.current
    const root = document.documentElement
    lastFocus.current = document.activeElement
    root.classList.add('trip-open')
    window.__lenis?.stop()
    const focusTimer = window.setTimeout(() => panel.querySelector('[data-autofocus]')?.focus(), 80)

    const onKey = (event) => {
      event.stopPropagation() // keep typing away from KeyboardNav's chapter keys
      if (event.key === 'Escape') return closeTrip()
      if (event.key !== 'Tab') return undefined
      const nodes = [...panel.querySelectorAll('button:not([disabled]), input, textarea, a[href]')]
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
    panel.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(focusTimer)
      panel.removeEventListener('keydown', onKey)
      root.classList.remove('trip-open')
      window.__lenis?.start()
      lastFocus.current?.focus?.()
    }
  }, [open])

  const kicker = done ? (cancelled ? 'Cancelled' : 'Confirmed') : view === 'find' ? 'Manage' : 'Your trip'
  const title = done ? (cancelled ? 'Until next time.' : 'Pack light.') : view === 'find' ? 'Find booking' : 'Trip package'

  return (
    <>
      <div className="trip-scrim" data-open={open} onClick={closeTrip} aria-hidden="true" />
      <aside
        ref={ref}
        id="trip-panel"
        className="trip-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Your trip"
        aria-hidden={!open}
        data-open={open}
      >
        <header className="trip-head">
          <div>
            <p className="trip-kicker">{kicker}</p>
            <h2>{title}</h2>
          </div>
          <button type="button" className="trip-close" aria-label="Close trip" onClick={closeTrip} data-autofocus>
            ×
          </button>
        </header>

        {(view === 'package' || view === 'details' || view === 'review') && (
          <ol className="trip-steps" aria-label="Progress">
            {STEPS.map(([id, label], i) => (
              <li key={id} className={view === id ? 'is-current' : undefined}>
                <span>{String(i + 1).padStart(2, '0')}</span> {label}
              </li>
            ))}
          </ol>
        )}

        <div className="trip-body" data-lenis-prevent>
          <div className="trip-step" key={view}>
            {view === 'package' && <PackageStep trip={trip} plan={plan} />}
            {view === 'details' && <DetailsStep trip={trip} />}
            {view === 'review' && <ReviewStep trip={trip} plan={plan} pricing={pricing} />}
            {view === 'find' && <FindStep prefill={prefill} />}
            {view === 'done' && <DoneStep booking={done} plan={plan} pricing={pricing} />}
          </div>
        </div>

        <TripFooter view={view} trip={trip} pricing={pricing} />
      </aside>
    </>
  )
}

/* ---------- steps ---------- */

function PackageStep({ trip, plan }) {
  if (!plan.length) {
    return (
      <div className="trip-empty">
        <p>Nothing here yet.</p>
        <span>Scroll to a destination and press “Add to trip”.</span>
        <button type="button" className="trip-link" onClick={() => setStep('find')}>
          Already booked? Find your booking
        </button>
      </div>
    )
  }
  return (
    <ul className="trip-list">
      {plan.map(({ dest, pkg }, index) => (
        <li key={dest.id} className="trip-card" style={{ '--scene-accent': dest.accent, '--i': index }}>
          <div className="trip-card-top">
            <span className="trip-idx">{dest.index}</span>
            <div>
              <strong>{dest.name}</strong>
              <small>{dest.place.split('·')[0].trim()}</small>
            </div>
            <button type="button" className="trip-link" onClick={() => removeFromTrip(dest.id)}>
              Remove
            </button>
          </div>
          <p className="trip-sum">{dest.summary}</p>
          <p className="trip-meta">
            {dest.stops.length} days · {pkg.stay}
          </p>
          <ul className="trip-incl">
            {pkg.includes.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <p className="trip-price">
            {formatMoney(pkg.price)} <small>per person</small>
          </p>
        </li>
      ))}
      <li className="trip-guests">
        <span>Travelers</span>
        <div>
          <button type="button" aria-label="Fewer travelers" onClick={() => setGuests(trip.guests - 1)}>−</button>
          <output aria-live="polite">{trip.guests}</output>
          <button type="button" aria-label="More travelers" onClick={() => setGuests(trip.guests + 1)}>+</button>
        </div>
      </li>
    </ul>
  )
}

function DetailsStep({ trip }) {
  const { traveler } = trip
  const today = new Date().toISOString().slice(0, 10)
  return (
    <form className="trip-form" id="trip-details" noValidate onSubmit={(e) => e.preventDefault()}>
      <Field label="Full name">
        <input type="text" autoComplete="name" value={traveler.name} onChange={(e) => setTraveler({ name: e.target.value })} />
      </Field>
      <Field label="Email">
        <input type="email" autoComplete="email" value={traveler.email} onChange={(e) => setTraveler({ email: e.target.value })} />
      </Field>
      <Field label="Phone">
        <input type="tel" autoComplete="tel" value={traveler.phone} onChange={(e) => setTraveler({ phone: e.target.value })} />
      </Field>
      <Field label="Start date">
        <input type="date" min={today} value={trip.startDate} onChange={(e) => setStartDate(e.target.value)} />
      </Field>
      <Field label="Special requests (optional)">
        <textarea rows={3} maxLength={500} value={trip.requests} onChange={(e) => setRequests(e.target.value)} />
      </Field>
    </form>
  )
}

function Field({ label, children }) {
  return (
    <label className="trip-field">
      <span>{label}</span>
      {children}
    </label>
  )
}

function ReviewStep({ trip, plan, pricing }) {
  const { traveler } = trip
  return (
    <>
      <dl className="trip-facts">
        <div><dt>Traveler</dt><dd>{traveler.name}</dd></div>
        <div><dt>Contact</dt><dd>{traveler.email} · {traveler.phone}</dd></div>
        <div><dt>Start</dt><dd>{trip.startDate}</dd></div>
        <div><dt>Guests</dt><dd>{trip.guests}</dd></div>
      </dl>
      <Itinerary plan={plan} />
      <PromoBox promo={trip.promo} />
      <PriceSummary p={pricing} guests={trip.guests} />
      <fieldset className="trip-pay">
        <legend className="sr-only">Payment option</legend>
        <label>
          <input type="radio" name="pay" checked={trip.payOption === 'full'} onChange={() => setPayOption('full')} />
          <span>Pay in full<br /><small>{formatMoney(pricing.total)}</small></span>
        </label>
        <label>
          <input type="radio" name="pay" checked={trip.payOption === 'deposit'} onChange={() => setPayOption('deposit')} />
          <span>Pay a deposit<br /><small>{formatMoney(pricing.deposit)} now, balance 30 days before departure</small></span>
        </label>
      </fieldset>
      <p className="trip-note">
        Free cancellation until {trip.startDate ? addDays(trip.startDate, -FREE_CANCEL_DAYS) : `${FREE_CANCEL_DAYS} days before`}.
        Online payment isn’t switched on yet: your booking is reserved now and payment is requested separately.
      </p>
    </>
  )
}

function PromoBox({ promo }) {
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')
  if (promo) {
    return (
      <p className="trip-note">
        Promo <b>{promo}</b> applied.{' '}
        <button type="button" className="trip-link" onClick={() => setPromo('')}>Remove</button>
      </p>
    )
  }
  const apply = () => {
    const c = code.trim().toUpperCase()
    if (PROMOS[c]) {
      setPromo(c)
      setMsg('')
    } else setMsg('That code isn’t valid.')
  }
  return (
    <div className="trip-promo-wrap">
      <div className="trip-promo">
        <input
          className="trip-input"
          type="text"
          placeholder="Promo code"
          aria-label="Promo code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && apply()}
        />
        <button type="button" className="trip-btn ghost" onClick={apply}>Apply</button>
      </div>
      {msg && <p className="trip-error" role="alert">{msg}</p>}
    </div>
  )
}

function PriceSummary({ p, guests }) {
  return (
    <dl className="trip-price-sum">
      <div><dt>{guests} × {formatMoney(p.perPerson)}</dt><dd>{formatMoney(p.subtotal)}</dd></div>
      {p.discount > 0 && <div className="is-save"><dt>Promo {p.promo}</dt><dd>−{formatMoney(p.discount)}</dd></div>}
      <div><dt>Service fee</dt><dd>{formatMoney(p.fees)}</dd></div>
      <div><dt>Taxes</dt><dd>{formatMoney(p.taxes)}</dd></div>
      <div className="is-total"><dt>Total</dt><dd>{formatMoney(p.total)}</dd></div>
    </dl>
  )
}

function FindStep({ prefill }) {
  const { busy, error } = useTripUi()
  const [code, setCode] = useState(prefill || '')
  const [email, setEmail] = useState('')
  return (
    <form
      className="trip-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        lookupBooking(code, email)
      }}
    >
      <p className="trip-note">Enter the reference from your confirmation and the email you booked with.</p>
      <Field label="Booking reference">
        <input type="text" placeholder="WDL-XXXXXX" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
      </Field>
      <Field label="Email">
        <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      {error && <p className="trip-error" role="alert">{error}</p>}
      <button type="submit" className="trip-btn" disabled={busy || !code || !email}>
        {busy ? 'Searching…' : 'Find booking'}
      </button>
    </form>
  )
}

function DoneStep({ booking, plan, pricing }) {
  const status = booking.status || 'confirmed'
  const link = `${window.location.origin}/?booking=${booking.ref}`
  const copy = () =>
    (navigator.clipboard?.writeText(link) ?? Promise.reject()).then(
      () => showToast('Booking link copied'),
      () => showToast('Couldn’t copy the link'),
    )
  const pay = booking.payOption === 'deposit' ? `Deposit ${formatMoney(pricing.deposit)}` : `Full ${formatMoney(pricing.total)}`
  return (
    <>
      <div className="trip-ref">
        <span className={`trip-chip is-${status}`}>{status}</span>
        <small>Booking reference</small>
        <strong>{booking.ref}</strong>
        <span>Keep this reference. You’ll need it with your email to find or manage this booking.</span>
        <button type="button" className="trip-link" onClick={copy}>Copy booking link</button>
      </div>
      <dl className="trip-facts">
        <div><dt>Traveler</dt><dd>{booking.traveler.name}</dd></div>
        <div><dt>Guests</dt><dd>{booking.guests}</dd></div>
        <div><dt>Start</dt><dd>{booking.startDate}</dd></div>
        <div><dt>Payment</dt><dd>{pay} · {booking.paymentStatus || 'pending'}</dd></div>
        {booking.requests && <div><dt>Requests</dt><dd>{booking.requests}</dd></div>}
      </dl>
      <PriceSummary p={pricing} guests={booking.guests} />
      <Itinerary plan={plan} />
      <ManageBooking booking={booking} />
    </>
  )
}

function ManageBooking({ booking }) {
  const { busy, error } = useTripUi()
  const [confirming, setConfirming] = useState(false)
  if (booking.status === 'cancelled') {
    return (
      <p className="trip-note">
        {booking.refund === 'full'
          ? 'Cancelled within the free-cancellation window: you’re eligible for a full refund.'
          : 'Cancelled outside the free-cancellation window, so no refund applies.'}
      </p>
    )
  }
  const deadline = addDays(booking.startDate, -FREE_CANCEL_DAYS)
  return (
    <div className="trip-manage">
      <p className="trip-note">Free cancellation until {deadline}.</p>
      {error && <p className="trip-error" role="alert">{error}</p>}
      {confirming ? (
        <div className="trip-actions">
          <button type="button" className="trip-btn ghost" disabled={busy} onClick={() => setConfirming(false)}>Keep booking</button>
          <button type="button" className="trip-btn danger" disabled={busy} onClick={cancelBooking}>
            {busy ? 'Cancelling…' : 'Yes, cancel'}
          </button>
        </div>
      ) : (
        <button type="button" className="trip-link" onClick={() => setConfirming(true)}>Cancel booking</button>
      )}
    </div>
  )
}

/* Same day / title / note format as ItineraryRail, grouped per place */
function Itinerary({ plan }) {
  return (
    <div className="trip-itin">
      {plan.map(({ dest, stops }) => (
        <section key={dest.id} style={{ '--scene-accent': dest.accent }}>
          <h3>{dest.index} · {dest.name}</h3>
          <ol>
            {stops.map((stop) => (
              <li key={stop.title}>
                <span className="trip-day">Day {String(stop.n).padStart(2, '0')}</span>
                <span>
                  <b>{stop.title}</b>
                  <em>{stop.note}</em>
                  {stop.date && <small>{stop.date}</small>}
                </span>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}

/* ---------- footer / validation ---------- */

function TripFooter({ view, trip, pricing }) {
  const { busy, error: serverError } = useTripUi()
  const [error, setError] = useState('')

  useEffect(() => {
    setError('')
  }, [view])

  if (view === 'find') {
    return (
      <footer className="trip-foot">
        <div className="trip-actions">
          <button type="button" className="trip-btn ghost" onClick={() => setStep(trip.booking ? 'done' : 'package')}>
            Back
          </button>
        </div>
      </footer>
    )
  }

  if (view === 'done') {
    const booking = trip.booking
    return (
      <footer className="trip-foot">
        <div className="trip-actions wrap">
          {booking.status !== 'cancelled' && (
            <button
              type="button"
              className="trip-btn ghost"
              onClick={() => downloadFile(`wanderly-${booking.ref}.ics`, buildIcs(booking), 'text/calendar')}
            >
              Add to calendar
            </button>
          )}
          <button type="button" className="trip-btn ghost" onClick={() => window.print()}>Print</button>
          <button type="button" className="trip-btn" onClick={() => resetTrip()}>Plan another trip</button>
        </div>
      </footer>
    )
  }

  const validate = () => {
    const { traveler, startDate } = trip
    if (traveler.name.trim().length < 2) return 'Please enter your full name.'
    if (!/^\S+@\S+\.\S+$/.test(traveler.email)) return 'Please enter a valid email.'
    if (traveler.phone.replace(/\D/g, '').length < 8) return 'Please enter a valid phone number.'
    if (!startDate) return 'Please choose a start date.'
    return ''
  }

  const next = () => {
    if (view === 'package') return setStep('details')
    if (view === 'details') {
      const problem = validate()
      setError(problem)
      return problem ? undefined : setStep('review')
    }
    return confirmBooking()
  }

  const message = error || serverError

  return (
    <footer className="trip-foot">
      <div className="trip-total">
        <small>{trip.guests} travelers · incl. fees &amp; taxes</small>
        <strong>{formatMoney(pricing.total)}</strong>
      </div>
      {message && <p className="trip-error" role="alert">{message}</p>}
      <div className="trip-actions">
        {view !== 'package' && (
          <button
            type="button"
            className="trip-btn ghost"
            disabled={busy}
            onClick={() => setStep(view === 'review' ? 'details' : 'package')}
          >
            Back
          </button>
        )}
        <button type="button" className="trip-btn" disabled={!trip.items.length || busy} onClick={next}>
          {busy ? 'Confirming…' : view === 'package' ? 'Continue' : view === 'details' ? 'Review trip' : 'Confirm trip'}
        </button>
      </div>
    </footer>
  )
}