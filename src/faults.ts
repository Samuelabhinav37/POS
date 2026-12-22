import { faultOf, type Fault } from '../shared/fault'
import { db } from './db'

const KEY = 'faults', MOST = 10, AGAIN = 10 * 60_000 // the same one is not told more often than this
const read = (): Fault[] => { try { const x = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(x) ? x : [] } catch { return [] } }
const write = (list: Fault[]) => { try { localStorage.setItem(KEY, JSON.stringify(list)) } catch { /* no room: then it is not told */ } }

// No internet, a camera that is not allowed, or a no from the server: nothing is broken
export function isOrdinary(e: unknown): boolean {
  const { name = '', message = '', stack = '' } = (e ?? {}) as Partial<Error>
  return (e instanceof DOMException && ['AbortError', 'TimeoutError', 'NotAllowedError', 'NetworkError'].includes(name))
    || /^refused \d|^No connection$|ResizeObserver loop/.test(message)
    || (name === 'TypeError' && /fetch|load failed|networkerror|network connection/i.test(message))
    || stack.includes('-extension://')
}

// The shop's number at the server, or one of this device's own; the server scrambles it
async function shopId() {
  try { const me = await db.link.get('me'); if (me) return me.shop } catch { /* the database may be what broke */ }
  let id = localStorage.getItem('device')
  if (!id) localStorage.setItem('device', id = crypto.randomUUID())
  return id
}

const told = new Map<string, number>()
export function report(e: unknown) {
  console.error(e)
  if (isOrdinary(e)) return
  const f = faultOf(e), key = f.text + f.at[0], now = Date.now()
  if (now - (told.get(key) ?? -Infinity) < AGAIN) return
  told.set(key, now)
  const list = read()
  if (list.length < MOST) write([...list, { ...f, version: __VERSION__, device: navigator.userAgent.slice(0, 200) }])
  tell()
}

// One after the other, and off the list once the server has answered. Without internet they wait here.
let busy = false
async function tell() {
  if (busy || !navigator.onLine) return
  busy = true
  try {
    for (let f; (f = read()[0]);) {
      const r = await fetch('/api/fault', { method: 'POST', body: JSON.stringify({ ...f, shop: await shopId() }), signal: AbortSignal.timeout(10_000) })
      if (r.status === 429 || r.status >= 500) break
      write(read().slice(1))
    }
  } catch { /* next time */ } finally { busy = false }
}

export function startFaults() {
  addEventListener('error', (e) => report(e.error ?? e.message))
  addEventListener('unhandledrejection', (e) => report(e.reason))
  addEventListener('online', tell)
  tell()
}
