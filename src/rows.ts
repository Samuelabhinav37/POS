import { MOST_ROWS, MOST_TEXT, TABLES, type Got, type Sent } from '../shared/rows'
import { db, type Order } from './db'
import { quiet, tick, type Out } from './outbox'

const shared = () => db.tables.filter((t) => TABLES.includes(t.name))
const all = () => [...shared(), db.kv, db.outbox, db.link]
const BASE = 'base' // the settings as the online copy has them
const OWN: string[] = ['printer', 'paper'] // settings of this device alone
type Loose = Record<string, unknown>
const read = async (key: string) => ((await db.kv.get(key))?.value ?? {}) as Loose
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

// The next bit to send, oldest change first
export type Batch = { outs: Out[]; rows: Sent[]; sale: number }
export const nextBatch = (): Promise<Batch | undefined> => db.transaction('r', all(), async () => {
  const outs: Out[] = [], rows: Sent[] = []
  let size = 0, sale = 0
  for (const o of await db.outbox.orderBy('n').limit(MOST_ROWS / 2).toArray()) { // half, as one change of the settings can be many rows
    if (size > MOST_TEXT) break
    outs.push(o)
    const add = (key: unknown, value: unknown) => { const body = value === undefined ? '' : JSON.stringify(value); size += body.length; rows.push([o.t, JSON.stringify(key), body, Math.floor(o.n / 1000)]) }
    if (o.t === 'shop') {
      const [now, base] = await Promise.all([read('shop'), read(BASE)])
      for (const f of new Set([...Object.keys(now), ...Object.keys(base)])) if (!OWN.includes(f) && !same(now[f], base[f])) add(f, now[f])
    } else {
      const row = await db.table(o.t).get(o.k)
      add(o.k, row)
      if (o.t === 'orders' && (row as Order | undefined)?.paidAt) sale = Math.max(sale, (row as Order).paidAt!)
    }
  }
  return outs.length ? { outs, rows, sale } : undefined
})

// The online copy has this batch, apart from what was changed later on another till
export const took = (b: Batch, not: Got[], seq: number) => db.transaction('rw', all(), async () => {
  quiet()
  const now = await db.outbox.bulkGet(b.outs.map((o) => [o.t, o.k]))
  await db.outbox.bulkDelete(b.outs.filter((o, i) => now[i]?.n === o.n).map((o) => [o.t, o.k])) // changed again meanwhile: it goes once more
  if (b.rows.some(([t]) => t === 'shop')) {
    const base = await read(BASE)
    for (const [t, k, body] of b.rows) if (t === 'shop') base[JSON.parse(k)] = body ? JSON.parse(body) : undefined
    await db.kv.put({ key: BASE, value: base })
  }
  await put(not)
  const me = await db.link.get('me')
  if (me) await db.link.update('me', { data: Math.max(me.data ?? 0, seq), sale: Math.max(me.sale ?? 0, b.sale) || undefined })
})

export const takeRows = (rows: Got[], seq: number, last: boolean) => db.transaction('rw', all(), async () => {
  quiet()
  await put(rows)
  const me = await db.link.get('me')
  if (!me) return
  if (last && me.filling) await db.kv.put({ key: 'bill', value: await lastBill() }) // this till counts on from its last receipt
  await db.link.update('me', { data: Math.max(me.data ?? 0, seq), ...(last && { filling: undefined }) })
})

// Newer than what is here, unless it changed here since: then ours is on its way and the server decides
async function put(rows: Got[]) {
  const by = new Map<string, [string | number, string][]>()
  for (const [t, k, body] of rows) if (TABLES.includes(t)) by.set(t, [...(by.get(t) ?? []), [JSON.parse(k), body]])
  for (const [t, list] of by) {
    if (t === 'shop') { await putShop(list as [string, string][]); continue }
    const mine = await db.outbox.bulkGet(list.map(([k]) => [t, k])), take = list.filter((_, i) => !mine[i])
    await db.table(t).bulkDelete(take.filter(([, body]) => !body).map(([k]) => k))
    await db.table(t).bulkPut(take.filter(([, body]) => body).map(([, body]) => JSON.parse(body)))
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
const lastBill = async () => {
  let n = 0
  await db.orders.where('status').equals('paid').each((o) => { if (/^\d+$/.test(o.billNo ?? '')) n = Math.max(n, Number(o.billNo)) })
  return n
}

// ---- the first time

type Got1 = { shop: string; key: string; fresh: boolean; orders: number; email: string }
// Everything here goes up when the online copy is new; everything here makes room when it is another shop's
export const begin = (got: Got1) => db.transaction('rw', [...all(), db.synced], async () => {
  quiet()
  const me = await db.link.get('me'), own = me?.shop === got.shop
  if (got.fresh || !own) await db.kv.delete(BASE)
  if (got.fresh) await db.outbox.bulkPut((await Promise.all(shared().map(async (t) => (await t.toCollection().primaryKeys()).map((k) => ({ t: t.name, k }))))).flat().concat({ t: 'shop', k: 'shop' }).map((x) => ({ ...x, n: tick() }) as Out))
  if (!got.fresh && !own) {
    for (const t of [...shared(), db.kv, db.outbox]) await t.clear()
  }
  const { shop, key, email } = got
  if (own) return void await db.link.update('me', { key, email, removed: undefined, data: got.fresh ? 0 : me!.data ?? 0, sale: undefined })
  await db.synced.clear()
  await db.link.put({ id: 'me', role: 'till', shop, key, email, seq: 0, devices: [], on: false, offAt: Date.now(), data: 0, ...(!got.fresh && { filling: got.orders + 1 }) })
})
