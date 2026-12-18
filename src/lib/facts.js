import { cached } from './cache.js'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function weatherLabel(code) {
  if (code === 0) return 'Clear'
  if (code <= 3) return 'Fair'
  if (code <= 48) return 'Fog'
  if (code <= 57) return 'Drizzle'
  if (code <= 67) return 'Rain'
  if (code <= 77) return 'Snow'
  if (code <= 82) return 'Showers'
  return 'Storm'
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((resolve) => {
      setTimeout(() => resolve(null), ms)
    }),
  ])
}

export function loadWeather(dest) {
  return cached(`wanderly-weather-${dest.id}`, async () => {
    try {
      const result = await withTimeout(fetchWeather(dest), 2500)
      return result || dest.weatherFallback
    } catch {
      return dest.weatherFallback
    }
  })
}

async function fetchWeather(dest) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${dest.lat}&longitude=${dest.lon}&current=temperature_2m,weather_code&timezone=auto`
  const res = await fetch(url)
  if (!res.ok) return null
  const data = await res.json()
  if (typeof data.current?.temperature_2m !== 'number') return null
  return `${Math.round(data.current.temperature_2m)}° ${weatherLabel(data.current.weather_code)}`
}

export function loadSeason(dest) {
  return cached(`wanderly-season-${dest.id}`, async () => {
    try {
      const result = await withTimeout(fetchSeason(dest), 2800)
      return result || dest.bestSeason
    } catch {
      return dest.bestSeason
    }
  })
}

async function fetchSeason(dest) {
  const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${dest.lat}&longitude=${dest.lon}&start_date=2023-01-01&end_date=2023-12-31&daily=temperature_2m_mean,precipitation_sum&timezone=auto`
  const res = await fetch(url)
  if (!res.ok) return null
  const data = await res.json()
  const temps = data.daily?.temperature_2m_mean
  const rain = data.daily?.precipitation_sum
  const dates = data.daily?.time
  if (!temps || !rain || !dates) return null
  const months = Array.from({ length: 12 }, () => ({ temp: 0, rain: 0, n: 0 }))
  dates.forEach((date, index) => {
    const month = Number(date.slice(5, 7)) - 1
    if (temps[index] == null) return
    months[month].temp += temps[index]
    months[month].rain += rain[index] || 0
    months[month].n += 1
  })
  months.forEach((month) => {
    if (!month.n) return
    month.temp /= month.n
  })
  let best = { index: 0, score: -Infinity }
  for (let index = 0; index < 12; index += 1) {
    let score = 0
    for (let step = 0; step < 3; step += 1) {
      const month = months[(index + step) % 12]
      if (!month.n) continue
      const comfort = 1 - Math.min(1, Math.abs(month.temp - 22) / 18)
      const dry = 1 - Math.min(1, month.rain / 160)
      score += comfort * 0.62 + dry * 0.38
    }
    if (score > best.score) best = { index, score }
  }
  const end = (best.index + 2) % 12
  return `${MONTHS[best.index]} – ${MONTHS[end]}`
}

export function loadCountry(dest) {
  return cached(`wanderly-country-${dest.id}`, async () => {
    try {
      const result = await withTimeout(fetchCountry(dest), 2500)
      return result || dest.metaFallback
    } catch {
      return dest.metaFallback
    }
  })
}

async function fetchCountry(dest) {
  const res = await fetch(`https://restcountries.com/v3.1/alpha/${dest.countryCode}`)
  if (!res.ok) return null
  const data = await res.json()
  const currency = data.currencies ? Object.keys(data.currencies)[0] : ''
  const language = data.languages ? Object.values(data.languages)[0] : ''
  const zone = data.timezones?.[0] || ''
  const line = [currency, language, zone].filter(Boolean).join(' · ')
  return line || null
}
