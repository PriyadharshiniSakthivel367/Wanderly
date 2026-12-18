import { FREE_CANCEL_DAYS, packages } from '../data/packages.js'
import { formatMoney, nightsOf } from '../lib/trip.js'
import { toggleTrip, useTrip } from '../state/trip.js'

export function AddToTripButton({ id }) {
  const { items } = useTrip()
  const pkg = packages[id]
  if (!pkg) return null
  const added = items.includes(id)
  return (
    <div className="trip-offer">
      <p className="trip-from">
        From <strong>{formatMoney(pkg.price)}</strong> per person · {nightsOf(pkg)} nights
      </p>
      <button
        type="button"
        className={added ? 'trip-add is-added' : 'trip-add'}
        aria-pressed={added}
        onClick={() => toggleTrip(id)}
      >
        <span aria-hidden="true">{added ? '✓' : '+'}</span>
        {added ? 'In your trip' : 'Add to trip'}
      </button>
      <p className="trip-assure">Free cancellation up to {FREE_CANCEL_DAYS} days before</p>
    </div>
  )
}