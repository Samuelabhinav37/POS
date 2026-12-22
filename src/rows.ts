import { MOST_ROWS, MOST_TEXT, TABLES, type Got, type Sent } from '../shared/rows'
import { apply, mend, type Mark } from '../shared/ticket'
import { db, type Base, type CardMove, type GiftCard, type Item, type Move, type Order, type Synced, type Ticket } from './db'
import { idsOf, kinOf, RECENT, tellKitchen } from './kitchen'
import { dayOf, moveStock, sumOf, takeToken } from './orders'
import { quiet, tick, type Out } from './outbox'
import { beyond, REOPENED, settle } from './settle'
import { here, mine as thisTill, tillOf } from './till'

const shared = () => db.tables.filter((t) => TABLES.includes(t.name))
const all = () => [...shared(), db.kv, db.outbox, db.link, db.bases, db.synced, db.charges]
const BASE = 'base' // the settings as the online copy has them
const OWN: string[] = ['printer', 'paper'] // settings of this device alone
const SUMS: Record<string, string> = { items: 'stock', cards: 'balance' } // sent as counted or not; every till adds up the history itself
// An order travels with the versions that are in it, so a till knows its own again when an answer got lost. A deleted one too.
type Sending = Order & { past?: string[]; gone?: true }
const readOrder = (body: string): { order?: Order; past?: string[] } => { if (!body) return {}; const { past, gone, ...order } = JSON.parse(body) as Sending; return { past, order: gone ? undefined : order as Order } }
type Loose = Record<string, unknown>
const read = async (key: string) => ((await db.kv.get(key))?.value ?? {}) as Loose
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

// The next bit to send, oldest change first
export type Batch = { outs: Out[]; rows: Sent[]; sale: number }
export const nextBatch = (): Promise<Batch | undefined> => db.transaction('rw', all(), async () => {
  const outs: Out[] = [], rows: Sent[] = []
  let size = 0, sale = 0
  for (const o of await db.outbox.orderBy('n').limit(MOST_ROWS / 2).toArray()) { // half, as one change of the settings can be many rows
    if (size > MOST_TEXT) break
    outs.push(o)
    const add = (key: unknown, value: unknown, was?: number) => { const body = value === undefined ? '' : JSON.stringify(value); size += body.length; rows.push([o.t, JSON.stringify(key), body, Math.floor(o.n / 1000), ...(was === undefined ? [] : [was]) as [number?]]) }
    if (o.t === 'shop') {
      const [now, base] = await Promise.all([read('shop'), read(BASE)])
      for (const f of new Set([...Object.keys(now), ...Object.keys(base)])) if (!OWN.includes(f) && !same(now[f], base[f])) add(f, now[f])
    } else {
      const row = await db.table(o.t).get(o.k)
      if (o.t !== 'orders') { add(o.k, row && o.t in SUMS ? { ...row, [SUMS[o.t]]: o.t === 'items' && row.stock !== undefined ? 0 : undefined } : row); continue }
      const order = row as Order | undefined, id = o.k as string, v = `${tillOf({ till: thisTill() })}${o.n}`
      let base = await db.bases.get(id)
      if (!base && (!order || order.status === 'open')) base = { id, seq: 0 }
      const past = [...base?.past ?? [], v].slice(-30)
      if (base && !base.tries?.some((x) => x.v === v)) await db.bases.put({ ...base, tries: [...base.tries ?? [], { v, body: order }].slice(-10) })
      add(id, order ? { ...order, past } : { id, gone: true, past }, base?.seq)
      if (order?.paidAt) sale = Math.max(sale, order.paidAt)
    }
  }
  return outs.length ? { outs, rows, sale } : undefined
})

// The online copy has this batch, apart from what was changed later on another till
export const took = (b: Batch, not: Got[], seq: number, ok: [string, number][] = []) => db.transaction('rw', all(), async () => {
  quiet()
  const now = await db.outbox.bulkGet(b.outs.map((o) => [o.t, o.k]))
  await db.outbox.bulkDelete(b.outs.filter((o, i) => now[i]?.n === o.n).map((o) => [o.t, o.k])) // changed again meanwhile: it goes once more
  if (b.rows.some(([t]) => t === 'shop')) {
    const base = await read(BASE)
    for (const [t, k, body] of b.rows) if (t === 'shop') base[JSON.parse(k)] = body ? JSON.parse(body) : undefined
    await db.kv.put({ key: BASE, value: base })
  }
  const went = new Map(ok)
  for (const [t, k, body] of b.rows) if (t === 'orders' && went.has(k)) await setBase(JSON.parse(k), went.get(k)!, body)
  const clash: Got[] = [], was = await tied(not)
  for (const g of not) if (g[0] === 'orders' && await db.bases.get(JSON.parse(g[1]))) clash.push(g)
  await put(not.filter((g) => !clash.includes(g)))
  for (const g of clash) await settleOrder(g)
  await cardsOnce([...not, ...b.rows.filter(([t]) => t === 'orders') as unknown as Got[]])
  await mendTickets([...not, ...b.rows.filter(([t]) => t === 'orders' || t === 'tickets') as unknown as Got[]], was)
  const me = await db.link.get('me')
  if (me) await db.link.update('me', { data: Math.max(me.data ?? 0, seq), sale: Math.max(me.sale ?? 0, b.sale) || undefined })
})

export const takeRows = (rows: Got[], seq: number, last: boolean) => db.transaction('rw', all(), async () => {
  quiet()
  const was = await tied(rows)
  await put(rows)
  await cardsOnce(rows)
  await mendTickets(rows, was)
  const me = await db.link.get('me')
  if (!me) return
  await db.link.update('me', { data: Math.max(me.data ?? 0, seq), ...(last && { filling: undefined }) })
})

// Newer than what is here, unless it changed here since: then ours is on its way and the server decides
async function put(rows: Got[]) {
  const by = new Map<string, [string | number, string][]>()
  const seqs = new Map<unknown, number>()
  for (const [t, k, body, seq] of rows) if (TABLES.includes(t)) { by.set(t, [...(by.get(t) ?? []), [JSON.parse(k), body]]); if (t === 'orders') seqs.set(JSON.parse(k), seq ?? 0) }
  for (const [t, list] of by) {
    if (t === 'shop') { await putShop(list as [string, string][]); continue }
    const mine = await db.outbox.bulkGet(list.map(([k]) => [t, k])), take = list.filter((_, i) => !mine[i])
    const was = await db.table(t).bulkGet(take.map(([k]) => k))
    const now = take.map(([, body]) => (t === 'orders' ? readOrder(body).order : body ? JSON.parse(body) : undefined))
    await db.table(t).bulkDelete(take.filter((_, j) => !now[j]).map(([k]) => k))
    if (t === 'items') for (const [j, i] of (now as (Item | undefined)[]).entries()) if (i?.stock !== undefined) i.stock = was[j]?.stock ?? await sumOf(i.id)
    if (t === 'cards') for (const [j, c] of (now as (GiftCard | undefined)[]).entries()) if (c) c.balance = was[j]?.balance ?? (await db.cardMoves.where('card').equals(c.id).toArray()).reduce((s, m) => s + m.n, 0)
    if (t === 'tickets') await marked(now)
    if (t === 'orders') {
      for (const [k, body] of take) await setBase(k as string, seqs.get(k)!, body)
      for (const o of now as (Order | undefined)[]) if (o?.customer && o.paidAt) { const c = await db.customers.get(o.customer); if (c && (c.seen ?? 0) < o.paidAt) await db.customers.update(c.id, { seen: o.paidAt }) }
    }
    if (t === 'customers') for (const [j, c] of now.entries()) if (c && was[j]?.seen > (c.seen ?? 0)) c.seen = was[j].seen
    await db.table(t).bulkPut(now.filter(Boolean))
    if (t === 'moves') await addUp(was as Move[], now, (m) => m.itemId, async (id, n) => { const i = await db.items.get(id); if (i?.stock !== undefined) await db.items.update(id, { stock: i.stock + n }) })
    if (t === 'cardMoves') await addUp(was as CardMove[], now, (m) => m.card, async (id, n) => { const c = await db.cards.get(id); if (c) await db.cards.update(id, { balance: c.balance + n }) })
  }
}
// Only what is new counts, however often the same row comes in
async function addUp<M extends { n: number }>(was: (M | undefined)[], now: (M | undefined)[], of: (m: M) => string, add: (id: string, n: number) => Promise<unknown>) {
  const sums = new Map<string, number>()
  for (const [list, sign] of [[was, -1], [now, 1]] as const) for (const m of list) if (m) sums.set(of(m), (sums.get(of(m)) ?? 0) + sign * m.n)
  for (const [id, n] of sums) if (n) await add(id, n)
}
// What the kitchen screens ticked off is theirs to say, not that of the till that sent the ticket
async function marked(list: (Ticket | undefined)[]) {
  const known = await db.synced.bulkGet(list.map((k) => k?.id ?? ''))
  for (const [i, s] of known.entries()) if (s && list[i]) list[i] = apply(list[i], markOf(s))
}
export const markOf = (s: Synced): Mark => s.out.reduce((m, o) => mend(m, o.patch), s.mark) // once the server has heard everything we told it

// ---- open orders

// An order that may still change or go: an open one, or a second one for a card payment, see cardsOnce
const loose = (o?: Order) => o?.status === 'open' || (!!o?.twice && !!o.payments?.some((p) => p.charge))
async function setBase(id: string, seq: number, body: string) {
  const { order, past } = readOrder(body)
  if (loose(order)) await db.bases.put({ id, seq, past, body: order } satisfies Base); else await db.bases.delete(id)
}
// Changed here and on another till: see settle.ts for who gets what
async function settleOrder([, k, body, seq]: Got) {
  const id = JSON.parse(k) as string
  if (await db.outbox.get(['orders', id])) return // changed again meanwhile; it comes back here with that
  const base = (await db.bases.get(id))!, mine = await db.orders.get(id), { order: theirs, past } = readOrder(body)
  const known = base.tries?.findLast((x) => past?.includes(x.v)), from = known ? known.body : base.body
  await db.bases.put({ id, seq: seq ?? 0, past, body: theirs })
  const { keep, extra, twice } = settle(from, mine, theirs, crypto.randomUUID())
  if (theirs) await db.orders.put(theirs); else await db.orders.delete(id)
  quiet(false) // from here on it is a change like any other
  const now = new Date()
  if (!keep && theirs) await db.orders.delete(id)
  if (keep && JSON.stringify(keep) !== JSON.stringify(theirs)) await db.orders.put(keep)
  else if (!loose(theirs)) await db.bases.delete(id)
  if (extra) {
    if (extra.status === 'open') Object.assign(extra, { day: dayOf(now), token: await takeToken(dayOf(now)), till: thisTill() })
    if (extra.status === 'open' && extra.clash) extra.added = { till: past?.at(-1)?.[0] ?? 'A', lines: beyond(theirs?.lines, from?.lines) } // a version starts with the letter of its till
    await db.orders.add(extra)
  }
  // Both tills had already taken from stock what was on their version
  if (!twice) await moveStock([...mine?.lines ?? [], ...theirs?.lines ?? []], [...from?.lines ?? [], ...keep?.lines ?? [], ...extra?.lines ?? []], now)
  const told = keep ?? theirs ?? mine
  if (told) await tellKitchen(keep ?? { ...told, lines: [] }, now)
  quiet()
}
// One card payment, written down by two tills on two orders because they could not see each other. Every till keeps the same one.
async function cardsOnce(rows: Got[]) {
  if (!here.many || (await db.link.get('me'))?.filling) return
  const keys = rows.flatMap(([t, k]) => (t === 'orders' ? [JSON.parse(k) as string] : []))
  for (const o of await db.orders.bulkGet(keys)) for (const { charge } of o?.payments ?? []) {
    if (!charge) continue
    const near = [...await db.orders.bulkGet([o!.clash ?? '', o!.id]), ...await db.orders.where('day').aboveOrEqual(dayOf(new Date(o!.createdAt - 864e5))).toArray()]
    const all = [...new Map(near.flatMap((x) => (x?.payments?.some((p) => p.charge === charge) ? [[x.id, x] as const] : []))).values()]
    const [first, ...more] = all.sort((a, b) => +!!a.twice - +!!b.twice || (a.id < b.id ? -1 : 1))
    if (await db.outbox.get(['orders', first.id])) continue // the server may still refuse this one; took comes back here. Or two tills each drop the one the other keeps.
    quiet(false)
    for (const x of more) {
      const payments = x.payments!.filter((p) => p.charge !== charge)
      if (!loose(x) || await db.refunds.where('orderId').equals(x.id).count()) continue
      if (x.status === 'open' || payments.length) await db.orders.put({ ...x, ...REOPENED, payments: payments.length ? payments : undefined })
      else await db.orders.delete(x.id)
    }
    quiet()
  }
}
// The orders that share tickets through these, before they change: afterwards they may be on their own
const tied = async (rows: Got[]) => (await db.orders.bulkGet(rows.flatMap(([t, k]) => (t === 'orders' ? [JSON.parse(k) as string] : [])))).flatMap((o) => (o?.roots ? idsOf(o) : []))
// Changed by somebody else: does the kitchen still have what was sent? One till looks after it, the one where the oldest of these orders began.
async function mendTickets(rows: Got[], was: string[]) {
  if (!here.many || (await db.link.get('me'))?.filling) return
  const ids = new Set([...was, ...rows.flatMap(([t, k, body]) => (t === 'orders' ? [JSON.parse(k) as string] : t === 'tickets' && body ? [(JSON.parse(body) as Ticket).orderId] : []))])
  // An order that is gone may have been all that tied others together: what they lack was on its ticket
  if (rows.some(([t, , body]) => t === 'orders' && !readOrder(body).order)) for (const id of [...await db.orders.where('status').equals('open').primaryKeys(), ...(await db.tickets.filter((k) => !k.doneAt).toArray()).map((k) => k.orderId)]) ids.add(id)
  for (const id of ids) {
    const o = await db.orders.get(id) ?? await db.orders.where('roots').equals(id).first()
    if (!o || o.twice || (o.paidAt && o.paidAt < Date.now() - RECENT)) continue
    const { kin, ids: at } = await kinOf(o)
    if (!await db.tickets.where('orderId').anyOf(at).count() || tillOf(kin.reduce((a, b) => (b.createdAt < a.createdAt || (b.createdAt === a.createdAt && b.id < a.id) ? b : a))) !== here.till) continue
    quiet(false)
    for (const x of kin) await tellKitchen(x, new Date(), { newNote: false, mend: true })
    quiet()
  }
}

// Half a shop while it is still being fetched: getShop fills in what is missing, so it waits until the end
async function putShop(list: [string, string][]) {
  const now = await read('shop'), base = await read(BASE)
  for (const [f, body] of list) {
    const value = body ? JSON.parse(body) : undefined
    if (!OWN.includes(f) && same(now[f], base[f])) now[f] = value
    base[f] = value
  }
  await db.kv.bulkPut([{ key: 'shop', value: now }, { key: BASE, value: base }])
}

// ---- the first time

type Got1 = { shop: string; key: string; fresh: boolean; orders: number; email: string; name: string; bill: number } // name = the letter of this till; bill = the last receipt with that letter
// Everything here goes up when the online copy is new; everything here makes room when it is another shop's
export const begin = (got: Got1) => db.transaction('rw', all(), async () => {
  quiet()
  const me = await db.link.get('me'), own = me?.shop === got.shop
  if (got.fresh || !own) { await db.kv.delete(BASE); await db.bases.clear() }
  if (got.fresh) await db.outbox.bulkPut((await Promise.all(shared().map(async (t) => (await t.toCollection().primaryKeys()).map((k) => ({ t: t.name, k }))))).flat().concat({ t: 'shop', k: 'shop' }).map((x) => ({ ...x, n: tick() }) as Out))
  if (!got.fresh && !own) {
    for (const t of [...shared(), db.kv, db.outbox, db.charges]) await t.clear()
  }
  const { shop, key, email, name: till } = got
  const last = (await db.kv.get('bill'))?.value as number | undefined
  await db.kv.put({ key: 'bill', value: got.fresh || (own && (me!.till ?? 'A') === till) ? Math.max(last ?? 0, got.bill) : got.bill })
  if (own) return void await db.link.update('me', { key, email, till, removed: undefined, data: got.fresh ? 0 : me!.data ?? 0, sale: undefined })
  await db.synced.clear()
  await db.link.put({ id: 'me', role: 'till', shop, key, email, till, seq: 0, devices: [], on: false, offAt: Date.now(), data: 0, ...(!got.fresh && { filling: got.orders + 1 }) })
})
