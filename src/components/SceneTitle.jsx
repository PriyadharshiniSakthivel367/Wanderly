import { getDestination } from '../data/destinations.js'
import { MetaLine } from './MetaLine.jsx'
import { AddToTripButton } from './AddToTripButton.jsx'

export function SceneTitle({ id, as = 'h2', variant }) {
  const dest = getDestination(id)
  const Title = as
  return (
    <div className={`title-block title-${variant}`}>
      <p className="eyebrow">
        <span>{dest.index}</span>
        <i />
        <span>{dest.kicker}</span>
      </p>
      <Title id={`${id}-title`} className={`display display-${variant}`}>
        {dest.lines.map((line) => (
          <span className="line" key={line}>
            <span
              className="line-inner"
              data-split={variant === 'kyoto' ? undefined : 'true'}
              data-line={variant === 'kyoto' ? 'true' : undefined}
            >
              {line}
            </span>
          </span>
        ))}
      </Title>
      <p className="subtitle" data-subtitle>
        {dest.place}
      </p>
      <MetaLine id={id} />
      <AddToTripButton id={id} />
    </div>
  )
}
