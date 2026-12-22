import { liveQuery } from 'dexie'
import { apply, bodyOf, diff, mend, PING, REMOVED, type Body, type Device, type FromRoom, type Row, type ToRoom } from '../shared/ticket'
import { db, type Link, type Synced, type Ticket } from './db'
import { report } from './faults'
import { KEEP, RECENT } from './kitchen'
import { quiet } from './outbox'
import { markOf, nextBatch, took, takeRows, type Batch } from './rows'

export const screensOf = (me?: Pick<Link, 'devices'> | null) => me?.devices.filter((d) => d.role === 'kitchen') ?? []

export { bodyOf }
export const tillsOf = (me?: Pick<Link, 'devices'> | null) => me?.devices.filter((d) => d.role === 'till' && d.name).sort((a, b) => (a.name! < b.name! ? -1 : 1)) ?? []

export const isMany = (me?: Link | null) => !!me?.email && tillsOf(me).length > 1

const theirs = markOf
let n = Date.now() // numbers our marks; only ever goes up

// Compares what is here with what the room has. Nothing to remember when an order changes, so nothing can be forgotten.
// `flying` = sent and not answered yet, by ticket
export const toSend = (flying: Map<string, string>) => db.transaction('rw', db.tickets, db.synced, db.link, async () => {
  const me = await db.link.get('me'), out: ToRoom[] = []
  if (!me || (me.role === 'till' && !screensOf(me).length)) return out
  const own = me.role === 'till' && !me.email // signed in, the tickets are part of the online copy, and the server tells the kitchen
  const rows = await db.tickets.toArray(), known = new Map((await db.synced.toArray()).map((s) => [s.id, s]))
  const fly = (id: string, body: string, m: ToRoom) => { if (flying.get(id) !== body) { flying.set(id, body); out.push(m) } }
  for (const k of rows) {
    const s = known.get(k.id)
    if (own && (s || (!k.doneAt && k.at > Date.now() - RECENT))) {
      const body = bodyOf(k)
      if (s?.body !== body) fly(k.id, body, { t: 'put', id: k.id, body })
    }
    const patch = s && diff(k, theirs(s))
    if (!patch) continue
    s.out.push({ n: ++n, patch }) // kept until answered: an answer lost with the connection must not lose an Undo
    await db.synced.put(s)
    out.push({ t: 'mark', id: k.id, n, patch })
  }
  if (own) for (const s of known.values()) if (!rows.some((k) => k.id === s.id)) fly(s.id, '', { t: 'drop', id: s.id })
  return out
})

export const receive = (r: Row, now = Date.now()) => db.transaction('rw', db.tickets, db.synced, db.link, async () => {
  quiet() // every till hears it from the server itself
  const me = await db.link.get('me'), s = await db.synced.get(r.id), k = await db.tickets.get(r.id)
  if (!me || (me.role === 'till' && !screensOf(me).length)) return
  if (me.role === 'till' && !k && !s && !me.email) return
  const here = k && s && diff(k, theirs(s)) // changed here since, and not sent yet
  const out = s?.out.filter((o) => o.n !== r.n) ?? []
  const next: Synced = { id: r.id, body: r.body, mark: r.mark, b: r.b, got: s?.b === r.b ? s.got : now, out }
  await db.synced.put(next)
  await db.link.update('me', { seq: Math.max(me.seq, r.seq) })
  const mark = here ? mend(theirs(next), here) : theirs(next)
  if (me.role === 'till') { if (k) await db.tickets.put(apply(k, mark)); return }
  const body = JSON.parse(r.body) as Body & Pick<Ticket, 'type'>
  await db.tickets.put(apply<Ticket>({ ...body, id: r.id, orderId: '', items: body.items.map((i) => ({ ...i, key: i.id })) }, mark))
})

const gone = (id: string, seq = 0) => db.transaction('rw', db.tickets, db.synced, db.link, async () => {
  const me = await db.link.get('me')
  await db.synced.delete(id)
  if (me?.role === 'kitchen') await db.tickets.delete(id)
  if (me) await db.link.update('me', { seq: Math.max(me.seq, seq) })
})

const heard = (devices: Device[]) => db.transaction('rw', db.synced, db.link, async () => {
  const me = await db.link.get('me')
  if (!me || JSON.stringify(me.devices) === JSON.stringify(devices)) return
  await db.link.update('me', { devices })
  if (me.role === 'till' && !screensOf({ devices }).length) await db.synced.clear() // the room forgot the tickets too
})

// on = this device reaches the room; offAt = since when the other side cannot be reached, one way or another
const note = (on: boolean) => db.link.where('id').equals('me').modify((me) => {
  me.on = on
  if (on) delete me.lostAt; else me.lostAt ??= Date.now()
  const far = me.role === 'till' ? screensOf(me) : me.devices.filter((d) => d.role === 'till')
  if (on && far.some((d) => d.on)) delete me.offAt
  else me.offAt ??= Date.now()
})

const GRACE = 4000, SLOW = 8000 // a reload or a blink of the Wi-Fi is not worth a warning
export const isLost = (me: Link | undefined | null, now: number) => !!me?.lostAt && now - me.lostAt > GRACE // the server, and so the other tills
export const isOff = (me: Link | undefined | null, now: number) => !!me?.offAt && now - me.offAt > GRACE

// Orders the kitchen screen does not have yet, once that has gone on for too long
export function waiting(me: Link | undefined, tickets: Ticket[], synced: Synced[], now: number): { off: boolean; orders: Set<string> } {
  const screens = screensOf(me), have = Math.max(0, ...screens.map((d) => d.have)), known = new Map(synced.map((s) => [s.id, s]))
  if (!screens.length) return { off: false, orders: new Set() }
  const late = tickets.filter((k) => { const s = known.get(k.id); return k.at > now - RECENT && !k.doneAt && (!s || s.body !== bodyOf(k) || s.b > have) })
  const off = isOff(me, now) || late.some((k) => { const s = known.get(k.id); return !!s && s.body === bodyOf(k) && now - s.got > SLOW })
  return { off, orders: new Set(off ? late.map((k) => k.orderId) : []) }
}

// ---- asking the server

export class Refused extends Error { constructor(public status: number, public amount?: number) { super(`refused ${status}`) } }
export async function ask<T>(path: string, key?: string, body?: object, ms = 10_000): Promise<T> {
  const r = await fetch(`/api/${path}`, { method: 'POST', headers: key ? { authorization: `Bearer ${key}` } : {}, body: body && JSON.stringify(body), signal: AbortSignal.timeout(ms) })
  if (!r.ok) throw new Refused(r.status, ((await r.json().catch(() => ({}))) as { amount?: number }).amount)
  return r.json()
}
// Money on a gift card can be spent once, whichever till asks first. Alone, a till knows by itself.
export async function holdCard(card: string, n: number) {
  const me = await db.link.get('me')
  if (isMany(me)) try { await ask(`shop/${me!.shop}/hold`, me!.key, { card, n }) } catch (e) { throw new Error(e instanceof Refused && e.status === 409 ? 'Not enough on the gift card' : 'Gift cards need internet') }
}
const start = (role: Link['role'], got: { shop: string; key: string }) => db.transaction('rw', db.link, db.synced, async () => {
  await db.synced.clear()
  await db.link.put({ id: 'me', role, ...got, seq: 0, devices: [], on: false, offAt: Date.now() })
})
export const forget = () => db.transaction('rw', db.link, db.synced, async () => { await db.link.clear(); await db.synced.clear() })

// `till` = for another till, which gets the whole shop; else for a kitchen screen
export async function newCode(till = false): Promise<{ code: string; ms: number }> {
  if (!await db.link.get('me')) await start('till', await ask('shop'))
  const me = (await db.link.get('me'))!
  try {
    const r = await ask<{ code: string; ms: number }>(`shop/${me.shop}/code`, me.key, till ? { till: me.email } : undefined)
    await db.link.update('me', { until: Date.now() + r.ms })
    return r
  } catch (e) {
    if (!(e instanceof Refused) || e.status !== 401) throw e
    if (me.email) { await db.link.update('me', { removed: true, key: '' }); throw e }
    await forget() // the server does not know this shop any more: begin again
    return newCode(till)
  }
}
export async function removeDevice(id: string) {
  const me = (await db.link.get('me'))!
  await heard((await ask<{ list: Device[] }>(`shop/${me.shop}/remove?device=${id}`, me.key)).list)
}
export async function join(code: string) {
  const got = await ask<{ shop: string; key?: string }>(`join?code=${code}`)
  if (!got.key) throw new Refused(404) // a code for a till
  await db.tickets.clear()
  await start('kitchen', { shop: got.shop, key: got.key })
}

// ---- staying connected

const wanted = (me?: Link) => !!me && !me.removed && (me.role === 'kitchen' || !!me.email || screensOf(me).length > 0 || (me.until ?? 0) > Date.now())

// One connection, until it breaks. Tells whether it ever worked.
function session(me: Link) {
  return new Promise<boolean>((over) => {
    const ws = new WebSocket(`${location.origin.replace(/^http/, 'ws')}/api/shop/${me.shop}/live?since=${me.seq}`, ['pos', me.key])
    const flying = new Map<string, string>()
    let caught = false, sent: (Batch & { n: number }) | undefined // everything of the online copy is here; a batch on its way there
    let ready = false, last = Date.now(), line = Promise.resolve(), closed = false
    const send = (m: ToRoom) => { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m)) }
    // One thing at a time, in the order it came
    const next = (f: () => Promise<unknown>) => { line = line.then(async () => { if (!closed) await f() }).catch((e) => { report(e); end() }) }
    const push = async () => {
      if (ready) (await toSend(flying)).forEach(send)
      if (!caught || sent) return
      const b = await nextBatch()
      if (b) { sent = { ...b, n: ++n }; send({ t: 'rows', n, rows: b.rows }) }
    }
    const pull = async () => { const now = await db.link.get('me'); if (now?.email) send({ t: 'pull', since: now.data ?? 0 }) }
    const have = async () => { if (me.role === 'kitchen') send({ t: 'have', seq: (await db.link.get('me'))?.seq ?? 0 }) }

    const hear = async (m: FromRoom) => {
      if (m.t === 'row') { await receive(m); if (ready && m.b === m.seq) await have() }
      if (m.t === 'gone') { flying.delete(m.id); await gone(m.id, m.seq) }
      if (m.t === 'devices') { await heard(m.list); await note(true) }
      if (m.t === 'rows' && (m.page || caught)) { // what comes in before that is on a page still to come
        await takeRows(m.rows, m.seq, !!m.page && !m.more)
        if (m.page) { caught = !m.more; if (m.more) await pull() }
      }
      if (m.t === 'took' && m.n === sent?.n) { const b = sent; await took(b, m.not, m.seq, m.ok); sent = undefined }
      if (m.t === 'ready') {
        for (const s of await db.synced.toArray()) for (const o of s.out) send({ t: 'mark', id: s.id, ...o })
        ready = true
        await have()
        await pull()
      }
      await push()
    }
    ws.onmessage = (e) => { last = Date.now(); if (e.data !== 'pong') next(() => hear(JSON.parse(e.data))) }
    const changes = liveQuery(() => Promise.all([db.tickets.toArray(), db.synced.count(), db.link.get('me'), db.outbox.count()])).subscribe({ next: ([, , now]) => (now?.email === me.email ? next(push) : end()), error: report })

    let beats = 0
    const beat = setInterval(async () => {
      if (Date.now() - last > PING * 1.5 || !wanted(await db.link.get('me'))) return end()
      if (ws.readyState !== WebSocket.OPEN) return
      ws.send('ping')
      if (++beats % 3 === 0) send({ t: 'check' }) // has the other side gone quiet?
    }, PING)
    const slow = setTimeout(() => { if (ws.readyState === WebSocket.CONNECTING) end() }, 10_000)
    const end = (code?: number) => {
      if (closed) return
      closed = true
      clearInterval(beat); clearTimeout(slow); changes.unsubscribe(); removeEventListener('offline', lost)
      ws.close()
      line.then(async () => {
        if (code !== REMOVED) await note(false)
        else if (me.role === 'till' && !(await db.link.get('me'))?.email) await forget()
        else if (me.role === 'till') await db.link.update('me', { removed: true, key: '' })
        else await db.transaction('rw', db.tickets, db.synced, db.link, async () => { await db.tickets.clear(); await db.synced.clear(); await db.link.update('me', { removed: true, key: '' }) })
      }).finally(() => over(ready))
    }
    const lost = () => end()
    addEventListener('offline', lost)
    ws.onclose = (e) => end(e.code)
  })
}

// Runs in one window at a time, however many are open; the others see the result through the database
export function startLink() {
  navigator.locks?.request('pos-link', async () => {
    let wake = () => {}, was = '', pause = 0
    addEventListener('online', () => wake())
    liveQuery(() => db.link.get('me')).subscribe((me) => { const is = `${me?.key} ${me?.email} ${me?.role} ${wanted(me)}`; if (is !== was) { was = is; wake() } })
    for (;;) {
      const me = await db.link.get('me')
      if (me && wanted(me)) {
        const old = Date.now() - KEEP
        if (me.role === 'kitchen') await db.tickets.where('at').below(old).delete()
        if (!me.offAt) await note(false)
        pause = await session(me) ? 1000 : Math.min(pause * 2 || 1000, 15_000)
      } else pause = 60_000
      const again = await db.link.get('me')
      if (wanted(again) && (again!.shop !== me?.shop || again!.email !== me?.email)) continue // paired, or signed in or out, while we were not looking
      await new Promise<void>((go) => { wake = go; setTimeout(go, pause + Math.random() * 500) })
    }
  })
}
