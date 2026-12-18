import { access, mkdir } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const photos = [
  {
    id: 'taj-mahal',
    urls: [
      'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=2800&q=82',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Taj_Mahal_%28Edited%29.jpeg/2560px-Taj_Mahal_%28Edited%29.jpeg',
    ],
  },
  {
    id: 'santorini',
    urls: [
      'https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?auto=format&fit=crop&w=2800&q=82',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/68/Santorini_from_space.jpg/1280px-Santorini_from_space.jpg',
      'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=2800&q=82',
    ],
  },
  {
    id: 'kyoto',
    urls: [
      'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=2800&q=82',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/5/57/Fushimi_Inari_Taisha_Shrine.jpg/2560px-Fushimi_Inari_Taisha_Shrine.jpg',
    ],
  },
  {
    id: 'banff',
    urls: [
      'https://images.unsplash.com/photo-1503614472-8c93d56e92ce?auto=format&fit=crop&w=2800&q=82',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/Moraine_Lake_17092005.jpg/2560px-Moraine_Lake_17092005.jpg',
    ],
  },
  {
    id: 'machu-picchu',
    urls: [
      'https://images.unsplash.com/photo-1526392060635-9d6019884377?auto=format&fit=crop&w=2800&q=82',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/eb/Machu_Picchu%2C_Peru.jpg/2560px-Machu_Picchu%2C_Peru.jpg',
    ],
  },
  {
    id: 'maldives',
    urls: [
      'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=2800&q=82',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/Maldives_islands.jpg/2560px-Maldives_islands.jpg',
    ],
  },
]

const colors = {
  'taj-mahal': '#8a6232',
  santorini: '#1d4e89',
  kyoto: '#6d3b28',
  banff: '#1c4a52',
  'machu-picchu': '#3d5340',
  maldives: '#0b6e78',
}

const outDir = path.resolve('public/fallback')
await mkdir(outDir, { recursive: true })

async function download(urls) {
  let last = 'none'
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'WanderlyImageFetch/1.0', Accept: 'image/*' },
        redirect: 'follow',
      })
      if (!res.ok) {
        last = `${res.status} ${url}`
        continue
      }
      const type = res.headers.get('content-type') || ''
      if (!type.includes('image') && !url.match(/\.(jpe?g|png|webp|avif)/i)) {
        last = `not-image ${type}`
        continue
      }
      return Buffer.from(await res.arrayBuffer())
    } catch (error) {
      last = error.message
    }
  }
  throw new Error(last)
}

async function gradientBuffer(color) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="1600">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${color}"/>
        <stop offset="0.55" stop-color="#1a1612"/>
        <stop offset="1" stop-color="#0c0b09"/>
      </linearGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
  </svg>`
  return sharp(Buffer.from(svg)).png().toBuffer()
}

async function emit(id, input) {
  const base = sharp(input, { failOn: 'none' }).rotate()
  const landscape = (width, height) =>
    base.clone().resize(width, height, { fit: 'cover', position: 'centre' })
  const portrait = () =>
    base.clone().resize(900, 1600, {
      fit: 'cover',
      position: id === 'taj-mahal' ? 'centre' : 'attention',
    })

  await landscape(2400, 1500).webp({ quality: 76 }).toFile(path.join(outDir, `${id}-2400.webp`))
  await landscape(2400, 1500).avif({ quality: 46 }).toFile(path.join(outDir, `${id}-2400.avif`))
  await landscape(1600, 1000).webp({ quality: 74 }).toFile(path.join(outDir, `${id}-1600.webp`))
  await landscape(1600, 1000).avif({ quality: 45 }).toFile(path.join(outDir, `${id}-1600.avif`))
  await landscape(960, 600).webp({ quality: 70 }).toFile(path.join(outDir, `${id}-960.webp`))
  await portrait().webp({ quality: 70 }).toFile(path.join(outDir, `${id}-mobile.webp`))
  await portrait().avif({ quality: 42 }).toFile(path.join(outDir, `${id}-mobile.avif`))
  await landscape(48, 30).blur(1.2).webp({ quality: 45 }).toFile(path.join(outDir, `${id}-thumb.webp`))
}

for (const photo of photos) {
  try {
    await access(path.join(outDir, `${photo.id}-2400.webp`))
    console.log(`skip ${photo.id}`)
    continue
  } catch {
    /* download */
  }
  try {
    const buf = await download(photo.urls)
    await emit(photo.id, buf)
    console.log(`ok ${photo.id}`)
  } catch (error) {
    console.warn(`fallback gradient ${photo.id}: ${error.message}`)
    await emit(photo.id, await gradientBuffer(colors[photo.id]))
  }
}
