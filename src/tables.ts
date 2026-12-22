import { db, type Order, type OrderLine, type Table } from './db'

export const FLOOR = { w: 14, h: 10 }
const start: [number, number, number, number, boolean?][] = [
  [0, 0, 2, 2, true], [3, 0, 2, 2, true], [6, 0, 2, 2, true], [9, 0, 3, 2], [0, 3, 3, 2], [4, 3, 3, 2], [8, 3, 4, 2], [0, 6, 2, 2, true], [3, 6, 2, 2, true], [6, 6, 2, 2, true], [9, 6, 3, 2],
]
export const startTables: Table[] = start.map(([x, y, w, h, round], i) => ({ name: String(i + 1), x, y, w, h, round }))

// Inside the room and on top of no other table
export const fits = (t: Table, others: Table[]) =>
  t.x >= 0 && t.y >= 0 && t.x + t.w <= FLOOR.w && t.y + t.h <= FLOOR.h &&
  !others.some((o) => t.x < o.x + o.w && o.x < t.x + t.w && t.y < o.y + o.h && o.y < t.y + t.h)

export function newTable(tables: Table[]): Table | undefined {
  const name = String(Math.max(0, ...tables.map((t) => parseInt(t.name) || 0)) + 1)
  for (let y = 0; y <= FLOOR.h - 2; y += 0.5) for (let x = 0; x <= FLOOR.w - 2; x += 0.5) {
    const t = { name, x, y, w: 2, h: 2, round: false }
    if (fits(t, tables)) return t
  }
}

export const moveOrder = async (id: string, table: string) => {
  const o = await db.orders.get(id)
  if (o?.status !== 'open') throw new Error('order is not open')
  await db.orders.update(id, { type: 'table', table })
  return () => db.orders.where('id').equals(id).filter((x) => x.status === 'open').modify({ type: o.type, table: o.table })
}

// Two orders become one bill. Stock does not move: both had already taken theirs.
export const joinOrders = (fromId: string, intoId: string) => db.transaction('rw', db.orders, async () => {
  const [from, into] = await db.orders.bulkGet([fromId, intoId])
  if (fromId === intoId || from?.status !== 'open' || into?.status !== 'open') throw new Error('order is not open')
  if (from.discount || into.discount) throw new Error('Take the discount off first') // it was meant for one of the two
  const lines: OrderLine[] = into.lines.map((l) => ({ ...l })), sent = { ...into.sent }
  for (const l of from.lines) {
    const same = lines.find((x) => x.key === l.key)
    const key = !same || same.price === l.price ? l.key : `${l.key}#${from.id}` // the price changed between the two
    if (same && key === l.key) same.qty += l.qty; else lines.push({ ...l, key })
    if (from.sent[l.key]) sent[key] = (sent[key] ?? 0) + from.sent[l.key]
  }
  const note = [into.note, from.note].filter(Boolean).join(', ') || undefined
  const told = (o: Order) => (o.note ?? '') === (o.sentNote ?? '')
  const next: Order = { ...into, lines, sent, note, sentNote: told(from) && told(into) ? note : into.sentNote, createdAt: Math.min(from.createdAt, into.createdAt), billAt: undefined }
  await db.orders.put(next)
  await db.orders.delete(from.id)
  // The way back, unless the joined order was changed or paid since
  return () => db.transaction('rw', db.orders, async () => {
    if (JSON.stringify(await db.orders.get(into.id)) === JSON.stringify(next)) await db.orders.bulkPut([from, into])
  })
})
