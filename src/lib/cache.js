const memory = new Map()

export async function cached(key, fetcher) {
  if (memory.has(key)) return memory.get(key)
  try {
    const raw = sessionStorage.getItem(key)
    if (raw) {
      const parsed = JSON.parse(raw)
      memory.set(key, parsed)
      return parsed
    }
  } catch {
    /* ignore */
  }
  const value = await fetcher()
  memory.set(key, value)
  try {
    sessionStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* ignore */
  }
  return value
}
