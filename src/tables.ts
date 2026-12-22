import { idsOf, tellKitchen } from './kitchen'
import { BUSY, LOCKED, moveStock } from './orders'
import { beyond, plus } from './settle'
import { db, type Floor, type Order, type OrderLine, type Shop, type Table } from './db'

export const FLOOR = { w: 14, h: 10 }
const start: [number, number, number, number, boolean?][] = [
  [0, 0, 2, 2, true], [3, 0, 2, 2, true], [6, 0, 2, 2, true], [9, 0, 3, 2], [0, 3, 3, 2], [4, 3, 3, 2], [8, 3, 4, 2], [0, 6, 2, 2, true], [3, 6, 2, 2, true], [6, 6, 2, 2, true], [9, 6, 3, 2],
]
export const startTables: Table[] = start.map(([x, y, w, h, round], i) => ({ name: String(i + 1), x, y, w, h, round }))

// Inside the room and on top of no other table
export const fits = (t: Table, others: Table[]) =>
  t.x >= 0 && t.y >= 0 && t.x + t.w <= FLOOR.w && t.y + t.h <= FLOOR.h &&
  !others.some((o) => t.x < o.x + o.w && o.x < t.x + t.w && t.y < o.y + o.h && o.y < t.y + t.h)

export const floorsOf = (shop: Pick<Shop, 'floors' | 'tables'>): Floor[] => shop.floors ?? [{ name: 'Main', tables: shop.tables ?? startTables }]
export const seats = (floors: Floor[]) => floors.flatMap((f) => f.tables).filter((x) => !x.kind)

export const SHAPES: { name: string; w: number; h: number; round?: boolean; kind?: Table['kind'] }[] = [
  { name: 'Round', w: 2, h: 2, round: true }, { name: 'Square', w: 2, h: 2 }, { name: 'Long', w: 3, h: 2 }, { name: 'Large', w: 4, h: 2 },
  { name: 'Bar', w: 5, h: 1, kind: 'bar' }, { name: 'Wall', w: 4, h: 0.25, kind: 'wall' },
]
type Shape = Pick<Table, 'w' | 'h' | 'round' | 'kind'>

// The next free number, or "Bar 2", in the first spot with room to walk around it, else any spot
export function newTable(floors: Floor[], at: number, { w, h, round, kind }: Shape): Table | undefined {
  const all = floors.flatMap((f) => f.tables), names = new Set(all.map((x) => x.name))
  let name = String(Math.max(0, ...all.filter((x) => !x.kind).map((x) => parseInt(x.name) || 0)) + 1)
  if (kind) { let n = 1; do name = `${kind === 'bar' ? 'Bar' : 'Wall'}${n > 1 ? ` ${n}` : ''}`; while (names.has(name) && ++n) }
  for (const gap of [1, 0]) {
    const near = floors[at].tables.map((o) => ({ ...o, x: o.x - gap, y: o.y - gap, w: o.w + 2 * gap, h: o.h + 2 * gap }))
    for (let y = 0; y <= FLOOR.h - h; y += 0.5) for (let x = 0; x <= FLOOR.w - w; x += 0.5) {
      const t: Table = { name, x, y, w, h, round, kind }
      if (fits(t, near)) return t
    }
  }
}

// Another shape on the same spot, pushed back inside the room; undefined when a neighbour is in the way
export function reshape(t: Table, to: Pick<Table, 'w' | 'h' | 'round'>, others: Table[]): Table | undefined {
  const next = { ...t, ...to, x: Math.min(t.x, FLOOR.w - to.w), y: Math.min(t.y, FLOOR.h - to.h) }
  return fits(next, others) ? next : undefined
}

export const moveOrder = async (id: string, table: string) => {
  const seat = (to: Pick<Order, 'type' | 'table'>) => db.transaction('rw', db.orders, db.tickets, async () => {
    const o = await db.orders.get(id)
    if (o?.status !== 'open') return
    const next = { ...o, type: to.type, table: to.table }
    await db.orders.put(next)
    await tellKitchen(next, new Date())
    return o
  })
  const o = await seat({ type: 'table', table })
  if (!o) throw new Error('order is not open')
  return () => seat(o)
}

// Two orders become one bill. Stock does not move: both had already taken theirs.
export const joinOrders = (fromId: string, intoId: string) => db.transaction('rw', db.orders, db.tickets, async () => {
  const [from, into] = await db.orders.bulkGet([fromId, intoId])
  if (fromId === intoId || from?.status !== 'open' || into?.status !== 'open') throw new Error('order is not open')
  if (from.charge || into.charge) throw new Error(BUSY)
  if (from.payments?.length || into.payments?.length) throw new Error(LOCKED)
  if (from.discount || into.discount) throw new Error('Take the discount off first') // it was meant for one of the two
  const renamed = new Map<string, string>()
  const lines: OrderLine[] = into.lines.map((l) => ({ ...l })), sent = { ...into.sent }
  for (const l of from.lines) {
    const same = lines.find((x) => x.key === l.key)
    const key = !same || same.price === l.price ? l.key : `${l.key}#${from.id}` // the price changed between the two
    if (key !== l.key) renamed.set(l.key, key)
    if (same && key === l.key) same.qty += l.qty; else lines.push({ ...l, key })
    if (from.sent[l.key]) sent[key] = (sent[key] ?? 0) + from.sent[l.key]
  }
  const note = [into.note, from.note].filter(Boolean).join(', ') || undefined
  const told = (o: Order) => (o.note ?? '') === (o.sentNote ?? '')
  const next: Order = { ...into, lines, sent, note, who: into.who ?? from.who, customer: into.customer ?? (into.who ? undefined : from.customer), sentNote: told(from) && told(into) ? note : into.sentNote, roots: [...new Set([...into.roots ?? [], ...idsOf(from)])], createdAt: Math.min(from.createdAt, into.createdAt), billAt: undefined }
  await db.orders.put(next)
  await db.orders.delete(from.id)
  const taken = await db.tickets.where('orderId').equals(from.id).primaryKeys()
  const rename = (names: Map<string, string>) => db.tickets.where('id').anyOf(taken).modify((k) => k.items.forEach((i) => { i.key = names.get(i.key) ?? i.key }))
  if (renamed.size) await rename(renamed)
  await tellKitchen(next, new Date())
  // The way back, unless the joined order was changed or paid since
  return () => db.transaction('rw', db.orders, db.tickets, async () => {
    if (JSON.stringify(await db.orders.get(into.id)) !== JSON.stringify(next)) return
    await db.orders.bulkPut([from, into])
    if (renamed.size) await rename(new Map([...renamed].map(([a, b]) => [b, a])))
    for (const o of [from, into]) await tellKitchen(o, new Date())
  })
})

// ---- an order that was changed on two tills

// What the other till added goes on the one bill, and what it took off comes off
export const putTogether = (id: string, now = new Date()) => db.transaction('rw', db.orders, db.items, db.moves, db.tickets, async () => {
  const extra = await db.orders.get(id), o = extra?.clash ? await db.orders.get(extra.clash) : undefined
  if (extra?.status !== 'open' || o?.status !== 'open') throw new Error('order is not open')
  if (o.charge || extra.charge) throw new Error(BUSY)
  if (o.payments?.length || extra.payments?.length) throw new Error(LOCKED)
  const all = plus(o.lines, extra.lines), lines = beyond(all, extra.less), sent = { ...o.sent }
  for (const [k, n] of Object.entries(extra.sent)) sent[k] = (sent[k] ?? 0) + n
  for (const k of Object.keys(sent)) sent[k] = Math.min(sent[k], lines.find((l) => l.key === k)?.qty ?? 0)
  const next: Order = { ...o, lines, sent, billAt: undefined, roots: [...new Set([...o.roots ?? [], ...idsOf(extra)])] }
  await db.orders.delete(id)
  await db.orders.put(next)
  await moveStock(all, lines, now)
  await tellKitchen(next, now)
  return next
})
export const keepBoth = (id: string) => db.orders.update(id, { clash: undefined, less: undefined, added: undefined })
