//images.js

export function sourcesFor(id) {
  return {
    avif: `/fallback/${id}-1600.avif 1600w, /fallback/${id}-2400.avif 2400w`,
    webp: `/fallback/${id}-960.webp 960w, /fallback/${id}-1600.webp 1600w, /fallback/${id}-2400.webp 2400w`,
    mobileAvif: `/fallback/${id}-mobile.avif`,
    mobileWebp: `/fallback/${id}-mobile.webp`,
    fallback: `/fallback/${id}-1600.webp`,
    thumb: `/fallback/${id}-thumb.webp`,
    preview: `/fallback/${id}-960.webp`,
  }
}

export async function searchRemoteImage(query) {
  const unsplash = import.meta.env.VITE_UNSPLASH_ACCESS_KEY
  const pexels = import.meta.env.VITE_PEXELS_API_KEY
  if (!unsplash && !pexels) return null
  try {
    if (unsplash) {
      const res = await fetch(
        `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&orientation=landscape&per_page=1&content_filter=high`,
        { headers: { Authorization: `Client-ID ${unsplash}` } },
      )
      if (res.ok) {
        const json = await res.json()
        const raw = json.results?.[0]?.urls?.raw
        if (raw) return `${raw}&auto=format&fit=crop&w=2000&q=75`
      }
    }
    if (pexels) {
      const res = await fetch(
        `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&orientation=landscape&per_page=1`,
        { headers: { Authorization: pexels } },
      )
      if (res.ok) {
        const json = await res.json()
        return json.photos?.[0]?.src?.large2x || null
      }
    }
  } catch {
    return null
  }
  return null
}
