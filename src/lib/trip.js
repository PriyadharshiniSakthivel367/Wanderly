import { destinations } from '../data/destinations.js'
import { packages, CURRENCY, FEE_RATE, TAX_RATE, DEPOSIT_RATE, PROMOS } from '../data/packages.js'

export function formatMoney(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: CURRENCY,
    maximumFractionDigits: 0,
  }).format(value || 0)
}

export function addDays(iso, n) {
  const d = new Date(`${iso}T00:00:00`)
  d.setDate(d.getDate() + n)
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

export const nightsOf = (pkg) => Number(/(\d+)\s*night/i.exec(pkg?.stay || '')?.[1] || 0)

// One source of truth: used by the panel AND by the server.
export function priceBreakdown(items, guests, promoCode = '') {
  const perPerson = items.reduce((sum, id) => sum + (packages[id]?.price || 0), 0)
  const subtotal = perPerson * guests
  const code = String(promoCode || '').trim().toUpperCase()
  const rate = PROMOS[code] || 0
  const discount = Math.round(subtotal * rate)
  const net = subtotal - discount
  const fees = Math.round(net * FEE_RATE)
  const taxes = Math.round((net + fees) * TAX_RATE)
  const total = net + fees + taxes
  return {
    perPerson,
    subtotal,
    promo: rate ? code : '',
    discount,
    fees,
    taxes,
    total,
    deposit: Math.round(total * DEPOSIT_RATE),
  }
}

export function totalFor(items, guests) {
  const { perPerson, total } = priceBreakdown(items, guests)
  return { perPerson, total }
}

// Chapters keep their story order; days run continuously across places.
export function buildPlan(items, startDate) {
  const ordered = destinations.filter((d) => items.includes(d.id))
  let day = 0
  return ordered.map((dest) => ({
    dest,
    pkg: packages[dest.id],
    stops: dest.stops.map((stop) => {
      day += 1
      return { ...stop, n: day, date: startDate ? addDays(startDate, day - 1) : null }
    }),
  }))
}

export function makeRef() {
  return `WDL-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
}

/* ---------- calendar export (.ics) ---------- */
export function buildIcs(booking) {
  const plan = buildPlan(booking.items, booking.startDate)
  const stamp = `${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`
  const ymd = (iso, n) => {
    const d = new Date(`${iso}T00:00:00`)
    d.setDate(d.getDate() + n)
    return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  }
  const esc = (s) => String(s).replace(/([,;])/g, '\\$1')
  const events = plan.flatMap(({ dest, stops }) =>
    stops.map((stop) =>
      [
        'BEGIN:VEVENT',
        `UID:${booking.ref}-${stop.n}@wanderly`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${ymd(booking.startDate, stop.n - 1)}`,
        `DTEND;VALUE=DATE:${ymd(booking.startDate, stop.n)}`,
        `SUMMARY:${esc(`${dest.name}: ${stop.title}`)}`,
        `DESCRIPTION:${esc(stop.note)}`,
        'END:VEVENT',
      ].join('\r\n'),
    ),
  )
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wanderly//Trip//EN', ...events, 'END:VCALENDAR'].join('\r\n')
}

export function downloadFile(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}