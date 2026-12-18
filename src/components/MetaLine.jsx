import { useEffect, useState } from 'react'
import { getDestination } from '../data/destinations.js'
import { loadCountry, loadSeason, loadWeather } from '../lib/facts.js'

export function MetaLine({ id }) {
  const dest = getDestination(id)
  const [weather, setWeather] = useState(dest.weatherFallback)
  const [season, setSeason] = useState(dest.bestSeason)
  const [meta, setMeta] = useState(dest.metaFallback)

  useEffect(() => {
    let cancel = false
    Promise.all([loadWeather(dest), loadSeason(dest), loadCountry(dest)])
      .then(([nextWeather, nextSeason, nextMeta]) => {
        if (cancel) return
        setWeather(nextWeather)
        setSeason(nextSeason)
        setMeta(nextMeta)
      })
      .catch(() => {})
    return () => {
      cancel = true
    }
  }, [dest])

  return (
    <p className="facts">
      <span className="facts-slot weather">{weather}</span>
      <span className="dot" aria-hidden="true">·</span>
      <span className="facts-slot season">Best {season}</span>
      <span className="dot" aria-hidden="true">·</span>
      <span className="facts-slot meta">{meta}</span>
    </p>
  )
}
