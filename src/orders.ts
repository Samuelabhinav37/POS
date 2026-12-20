import { db, type Item, type Order, type OrderLine, type OrderType, type Payment, type Shop } from './db'
import { IN, priceCart } from '../shared/money/price'

export type Draft = { id?: string; lines: OrderLine[]; type: OrderType; table?: string }
export const emptyDraft = (): Draft => ({ lines: [], type: 'counter' })

const pad = (n: number) => String(n).padStart(2, '0')
// shortcut: shop day = calendar day; cafes open past midnight need a day-start hour setting
export const dayOf = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
// Indian financial year April to March, e.g. "2627" for Apr 2026 to Mar 2027
export const fyOf = (d = new Date()) => {
  const y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1
  return `${y % 100}${(y + 1) % 100}`.padStart(4, '0')
}

export function addLine(lines: OrderLine[], item: Item, picks: string[] = [], qty = 1): OrderLine[] {
  const key = [item.id, ...[...picks].sort()].join('|')
  const extra = (item.options ?? []).flatMap((o) => o.choices).filter((c) => picks.includes(c.name)).reduce((s, c) => s + c.price, 0)
  const i = lines.findIndex((l) => l.key === key)
  if (i >= 0) return lines.map((l, j) => (j === i ? { ...l, qty: l.qty + qty } : l))
  return [...lines, { key, itemId: item.id, name: item.name, price: item.price + extra, qty, rate: item.rate, picks }]
}

export const setQty = (lines: OrderLine[], key: string, qty: number) =>
  qty <= 0 ? lines.filter((l) => l.key !== key) : lines.map((l) => (l.key === key ? { ...l, qty } : l))

export const countOf = (lines: OrderLine[]) => lines.reduce((s, l) => s + l.qty, 0)

export const priceLines = (lines: OrderLine[], shop: Pick<Shop, 'gst'>) =>
  priceCart({ policy: IN, taxOff: !shop.gst, lines: lines.map((l) => ({ price: l.price, qty: l.qty * 1000, rate: l.rate })) })

// Lines the kitchen has not seen yet (new items, or more of an item already sent)
export const kitchenDelta = (o: Pick<Order, 'lines' | 'sent'>) =>
  o.lines.map((l) => ({ ...l, qty: l.qty - (o.sent[l.key] ?? 0) })).filter((l) => l.qty > 0)

const sentAll = (lines: OrderLine[]) => Object.fromEntries(lines.map((l) => [l.key, l.qty]))

async function upsertOpen(d: Draft, now: Date): Promise<Order> {
  if (!d.lines.length) throw new Error('empty order')
  if (d.id) {
    const o = await db.orders.get(d.id)
    if (!o || o.status !== 'open') throw new Error('order is not open')
    const next = { ...o, lines: d.lines, type: d.type, table: d.table }
    await db.orders.put(next)
    return next
  }
  const day = dayOf(now)
  const tokens = (await db.orders.where('day').equals(day).toArray()).map((x) => x.token)
  const o: Order = { id: crypto.randomUUID(), day, token: Math.max(0, ...tokens) + 1, type: d.type, table: d.table, lines: d.lines, sent: {}, status: 'open', createdAt: now.getTime() }
  await db.orders.add(o)
  return o
}

// Save as an unpaid order and return what the kitchen ticket should show
export const sendToKitchen = (d: Draft, now = new Date()) =>
  db.transaction('rw', db.orders, async () => {
    const o = await upsertOpen(d, now)
    const delta = kitchenDelta(o)
    await db.orders.update(o.id, { sent: sentAll(o.lines) })
    return { order: { ...o, sent: sentAll(o.lines) }, delta }
  })

// Take payment: number the bill and freeze it. Returns the paid order and any kitchen lines not yet sent.
export const payOrder = (d: Draft, payment: Payment, shop: Pick<Shop, 'gst'>, now = new Date()) =>
  db.transaction('rw', db.orders, db.kv, async () => {
    const o = await upsertOpen(d, now)
    const bill = priceLines(o.lines, shop)
    if (payment.amount !== bill.total) throw new Error('payment does not match the bill')
    if (payment.method === 'cash' && (payment.given ?? 0) < bill.total) throw new Error('not enough cash')
    const fy = fyOf(now)
    const seq = (((await db.kv.get(`bill:${fy}`))?.value as number) ?? 0) + 1
    await db.kv.put({ key: `bill:${fy}`, value: seq })
    const delta = kitchenDelta(o)
    const paid: Order = { ...o, status: 'paid', paidAt: now.getTime(), billNo: `${fy}/${seq}`, payments: [payment], bill, sent: sentAll(o.lines) }
    await db.orders.put(paid)
    return { order: paid, delta }
  })

export const deleteOpen = (id: string) =>
  db.transaction('rw', db.orders, async () => {
    const o = await db.orders.get(id)
    if (o?.status === 'open') await db.orders.delete(id)
  })

export const draftOf = (o: Order): Draft => ({ id: o.id, lines: o.lines, type: o.type, table: o.table })
