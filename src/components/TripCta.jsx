//TripCta.jsx
import { openTrip, useTrip } from '../state/trip.js'

export function TripCta() {
  const { items, booking } = useTrip()
  return (
    <button type="button" className="magnetic trip-cta" onClick={() => openTrip(booking ? 'done' : 'package')}>
      {booking ? 'View booking' : items.length ? `Review trip (${items.length})` : 'Plan your trip'}
    </button>
  )
}
export function TripMark({ id }) {
  const { items } = useTrip()
  return items.includes(id) ? <small className="route-mark">✓ In your trip</small> : null
}