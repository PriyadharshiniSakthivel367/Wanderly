import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright'

const base = process.env.WANDERLY_URL || 'http://127.0.0.1:5173'
const out = path.resolve('verification/shots')
await mkdir(out, { recursive: true })

const viewports = [
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '390x844', width: 390, height: 844 },
]

const executablePath = process.env.PLAYWRIGHT_CHROME
const browser = await chromium.launch({
  headless: true,
  ...(executablePath ? { executablePath } : {}),
})
const report = { console: [], frames: null, shots: [] }

for (const viewport of viewports) {
  const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await page.goto(base, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true', null, { timeout: 15000 })
  await page.waitForTimeout(1200)
  const chapters = await page.evaluate(() =>
    window.__ScrollTrigger.getAll()
      .filter((st) => st.vars?.id && st.vars.id !== 'progress')
      .map((st) => ({ id: st.vars.id, start: st.start, end: st.end })),
  )
  for (const chapter of chapters) {
    for (const progress of [0, 0.5, 1]) {
      const y = chapter.start + (chapter.end - chapter.start) * progress
      await page.evaluate((target) => {
        const lenis = window.__lenis
        if (lenis) lenis.scrollTo(target, { immediate: true, force: true })
        else window.scrollTo(0, target)
        window.__ScrollTrigger.update()
      }, y)
      await page.waitForTimeout(180)
      const file = path.join(out, `${viewport.name}-${chapter.id}-${progress * 100}.jpg`)
      await page.screenshot({ path: file, type: 'jpeg', quality: 62 })
      report.shots.push(path.basename(file))
    }
  }
  if (viewport.name === '1440x900') {
    report.frames = await page.evaluate(async () => {
      const samples = []
      const longtasks = []
      let observer
      try {
        observer = new PerformanceObserver((list) => {
          list.getEntries().forEach((entry) => longtasks.push(entry.duration))
        })
        observer.observe({ entryTypes: ['longtask'] })
      } catch {
        /* longtask may be unavailable */
      }
      const lenis = window.__lenis
      const distance = document.documentElement.scrollHeight * 0.45
      const start = performance.now()
      let last = start
      if (lenis) lenis.scrollTo(window.scrollY + distance, { duration: 2.4, force: true })
      await new Promise((resolve) => {
        const step = (now) => {
          samples.push(now - last)
          last = now
          if (now - start < 2600) requestAnimationFrame(step)
          else resolve()
        }
        requestAnimationFrame(step)
      })
      observer?.disconnect()
      samples.sort((a, b) => a - b)
      const p95 = samples[Math.floor(samples.length * 0.95)] || 0
      return {
        frames: samples.length,
        p95: Math.round(p95 * 10) / 10,
        max: Math.round((samples[samples.length - 1] || 0) * 10) / 10,
        longtasks: longtasks.filter((duration) => duration > 50),
      }
    })
  }
  report.console.push({ viewport: viewport.name, errors: [...new Set(errors)] })
  await page.close()
}

await browser.close()
const { writeFile } = await import('node:fs/promises')
await writeFile(path.resolve('verification/report.json'), JSON.stringify(report, null, 2))
console.log(JSON.stringify({ frames: report.frames, console: report.console, shots: report.shots.length }, null, 2))
