import express from 'express'
import { existsSync, promises as fs } from 'node:fs'
import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { packages, FREE_CANCEL_DAYS } from '../src/data/packages.js'
import { priceBreakdown } from '../src/lib/trip.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const DATA = process.env.DATA_FILE || path.join(here, 'bookings.json')
const USERS = process.env.USERS_FILE || path.join(here, 'users.json')
const DIST = path.join(here, '..', 'dist')
const PORT = process.env.PORT || 3001
const PROD = process.env.NODE_ENV === 'production'
const SECRET = process.env.SESSION_SECRET || 'dev-only-secret-change-me'

if (PROD && !process.env.SESSION_SECRET) {
  console.error('SESSION_SECRET must be set in production.')
  process.exit(1)
}

const app = express()
app.disable('x-powered-by')
app.set('trust proxy', 1)
app.use(express.json({ limit: '20kb' }))
app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})

/* ---- tiny JSON "database" (swap for Postgres/Supabase before real customers) ---- */
const queues = new Map()
async function readFile(file) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'))
  } catch {
    return []
  }
}
function withDb(file, fn) {
  const prev = queues.get(file) || Promise.resolve()
  const run = prev.then(async () => {
    const all = await readFile(file)
    const out = await fn(all)
    await fs.writeFile(file, JSON.stringify(all, null, 2))
    return out
  })
  queues.set(file, run.catch(() => {}))
  return run
}

const wrap = (fn) => (req, res) =>
  fn(req, res).catch((err) => {
    console.error(err)
    res.status(500).json({ error: 'Something went wrong. Please try again.' })
  })

const clean = (value, max) => String(value ?? '').trim().slice(0, max)
const emailOk = (email) => /^\S+@\S+\.\S+$/.test(email || '')
const today = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}
const findBooking = (all, ref, email) =>
  all.find(
    (b) =>
      b.ref === clean(ref, 20).toUpperCase() &&
      b.traveler.email.toLowerCase() === clean(email, 120).toLowerCase(),
  )

/* ---- auth helpers ---- */
const scrypt = promisify(scryptCb)
async function hashPassword(password) {
  const salt = randomBytes(16)
  const key = await scrypt(password, salt, 64)
  return `${salt.toString('hex')}:${key.toString('hex')}`
}
async function checkPassword(password, stored) {
  const [salt, hash] = String(stored || '').split(':')
  if (!salt || !hash) return false
  const key = await scrypt(password, Buffer.from(salt, 'hex'), 64)
  const known = Buffer.from(hash, 'hex')
  return key.length === known.length && timingSafeEqual(key, known)
}
const DUMMY_HASH = await hashPassword('not-a-real-password') // keeps login timing similar for unknown emails

const COOKIE = 'wanderly_session'
const MAX_AGE_MS = 30 * 24 * 3600 * 1000

const sign = (payload) => {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const sig = createHmac('sha256', SECRET).update(body).digest('base64url')
  return `${body}.${sig}`
}
const verify = (token) => {
  const [body, sig] = String(token || '').split('.')
  if (!body || !sig) return null
  const expected = createHmac('sha256', SECRET).update(body).digest('base64url')
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString())
    return payload.exp > Date.now() ? payload : null
  } catch {
    return null
  }
}
const readCookies = (req) =>
  Object.fromEntries(
    (req.headers.cookie || '')
      .split(';')
      .map((part) => part.trim().split(/=(.*)/s))
      .filter((pair) => pair[0])
      .map(([key, value]) => [key, decodeURIComponent(value || '')]),
  )
const startSession = (req, res, user) =>
  res.cookie(COOKIE, sign({ uid: user.id, exp: Date.now() + MAX_AGE_MS }), {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.secure,
    maxAge: MAX_AGE_MS,
    path: '/',
  })
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email })

async function currentUser(req) {
  const payload = verify(readCookies(req)[COOKIE])
  if (!payload) return null
  const all = await readFile(USERS)
  return all.find((u) => u.id === payload.uid) || null
}
const needUser = async (req, res, next) => {
  try {
    const user = await currentUser(req)
    if (!user) return res.status(401).json({ error: 'Please sign in to continue.' })
    req.user = user
    return next()
  } catch (err) {
    return next(err)
  }
}

// simple brute-force guard: 8 failed logins per IP+email per 15 minutes
const fails = new Map()
const failKey = (req, email) => `${req.ip}|${email}`
const isLimited = (key) => {
  const now = Date.now()
  const recent = (fails.get(key) || []).filter((t) => now - t < 15 * 60 * 1000)
  fails.set(key, recent)
  return recent.length >= 8
}
const noteFail = (key) => fails.set(key, [...(fails.get(key) || []), Date.now()])

/* ---- auth routes ---- */
app.post(
  '/api/auth/signup',
  wrap(async (req, res) => {
    const name = clean(req.body?.name, 80)
    const email = clean(req.body?.email, 120).toLowerCase()
    const password = String(req.body?.password ?? '')
    if (name.length < 2) return res.status(400).json({ error: 'Please enter your name.' })
    if (!emailOk(email)) return res.status(400).json({ error: 'Please enter a valid email.' })
    if (password.length < 8 || password.length > 100)
      return res.status(400).json({ error: 'Password must be 8 to 100 characters.' })

    const passwordHash = await hashPassword(password)
    const user = await withDb(USERS, (all) => {
      if (all.some((u) => u.email === email)) return null
      const u = { id: randomBytes(8).toString('hex'), name, email, passwordHash, createdAt: new Date().toISOString() }
      all.push(u)
      return u
    })
    if (!user) return res.status(409).json({ error: 'An account with this email already exists. Try signing in.' })
    startSession(req, res, user)
    res.status(201).json({ user: publicUser(user) })
  }),
)

app.post(
  '/api/auth/login',
  wrap(async (req, res) => {
    const email = clean(req.body?.email, 120).toLowerCase()
    const password = String(req.body?.password ?? '')
    const key = failKey(req, email)
    if (isLimited(key)) return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes and try again.' })

    const all = await readFile(USERS)
    const user = all.find((u) => u.email === email)
    const ok = await checkPassword(password, user ? user.passwordHash : DUMMY_HASH)
    if (!user || !ok) {
      noteFail(key)
      return res.status(401).json({ error: 'Incorrect email or password.' })
    }
    fails.delete(key)
    startSession(req, res, user)
    res.json({ user: publicUser(user) })
  }),
)

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie(COOKIE, { path: '/' })
  res.json({ ok: true })
})

app.get(
  '/api/auth/me',
  wrap(async (req, res) => {
    const user = await currentUser(req)
    res.json({ user: user ? publicUser(user) : null })
  }),
)

/* ---- bookings: create (sign-in required) ---- */
app.post(
  '/api/bookings',
  needUser,
  wrap(async (req, res) => {
    const { items, guests, startDate, traveler = {}, promo = '', requests = '', payOption = 'full' } = req.body || {}
    const ids = Array.isArray(items) ? [...new Set(items)] : []

    if (!ids.length || !ids.every((id) => packages[id])) return res.status(400).json({ error: 'Invalid destinations.' })
    if (!Number.isInteger(guests) || guests < 1 || guests > 12) return res.status(400).json({ error: 'Invalid traveler count.' })
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate || '') || Number.isNaN(Date.parse(startDate)))
      return res.status(400).json({ error: 'Invalid start date.' })
    if (new Date(`${startDate}T00:00:00`) < today()) return res.status(400).json({ error: 'Start date is in the past.' })
    if (clean(traveler.name, 80).length < 2 || !emailOk(traveler.email))
      return res.status(400).json({ error: 'Invalid traveler details.' })
    if (!['full', 'deposit'].includes(payOption)) return res.status(400).json({ error: 'Invalid payment option.' })

    const pricing = priceBreakdown(ids, guests, promo) // never trust client totals
    const booking = await withDb(DATA, (all) => {
      let ref
      do {
        ref = `WDL-${randomBytes(3).toString('hex').toUpperCase()}`
      } while (all.some((b) => b.ref === ref))
      const b = {
        ref,
        userId: req.user.id,
        status: 'confirmed',
        createdAt: new Date().toISOString(),
        items: ids,
        guests,
        startDate,
        traveler: {
          name: clean(traveler.name, 80),
          email: clean(traveler.email, 120),
          phone: clean(traveler.phone, 30),
        },
        requests: clean(requests, 500),
        payOption,
        paymentStatus: 'pending', // becomes 'paid' once Stripe is wired
        ...pricing,
      }
      all.push(b)
      return b
    })
    res.status(201).json(booking)
  }),
)

/* ---- the signed-in user's own bookings (used by a "My bookings" list later) ---- */
app.get(
  '/api/bookings/mine',
  needUser,
  wrap(async (req, res) => {
    const all = await readFile(DATA)
    res.json(all.filter((b) => b.userId === req.user.id).reverse())
  }),
)

/* ---- find (ref + email, in the body so it stays out of URLs and logs) ---- */
app.post(
  '/api/bookings/lookup',
  wrap(async (req, res) => {
    const { ref, email } = req.body || {}
    const found = findBooking(await readFile(DATA), ref, email)
    if (!found) return res.status(404).json({ error: 'We couldn’t find a booking with that reference and email.' })
    res.json(found)
  }),
)

/* ---- cancel ---- */
app.post(
  '/api/bookings/:ref/cancel',
  wrap(async (req, res) => {
    const result = await withDb(DATA, (all) => {
      const b = findBooking(all, req.params.ref, req.body?.email)
      if (!b) return null
      if (b.status !== 'cancelled') {
        const days = Math.floor((new Date(`${b.startDate}T00:00:00`) - today()) / 86400000)
        b.status = 'cancelled'
        b.cancelledAt = new Date().toISOString()
        b.refund = days >= FREE_CANCEL_DAYS ? 'full' : 'none'
      }
      return b
    })
    if (!result) return res.status(404).json({ error: 'Booking not found.' })
    res.json(result)
  }),
)

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }))

/* ---- production: serve the built site from the same server ---- */
if (existsSync(DIST)) {
  app.use(express.static(DIST))
  app.use((_req, res) => res.sendFile(path.join(DIST, 'index.html')))
}

app.listen(PORT, () => console.log(`API on :${PORT}`))