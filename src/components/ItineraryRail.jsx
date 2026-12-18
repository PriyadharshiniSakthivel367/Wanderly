export function ItineraryRail({ stops }) {
  return (
    <ol className="itinerary" aria-label="Itinerary">
      {stops.map((stop, index) => (
        <li
          key={stop.title}
          className={index === 0 ? 'rail-item is-active' : 'rail-item'}
          data-stop={index}
          aria-current={index === 0 ? 'step' : undefined}
        >
          <span className="rail-day">{stop.day}</span>
          <span className="rail-copy">
            <span className="rail-name">{stop.title}</span>
            <span className="rail-note">{stop.note}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}
