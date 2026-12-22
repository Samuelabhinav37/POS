import { db, type Item, type Order, type OrderLine, type OrderType, type Payment, type Shop } from './db'
import { US, priceCart } from '../shared/money/price'

export type Draft = { id?: string; lines: OrderLine[]; type: OrderType; table?: string }
// Cafes and restaurants ask Here, To go or Table; shops and salons do not
export const servesFood = (shop: Pick<Shop, 'kind'>) => shop.kind !== 'shop' && shop.kind !== 'salon'
export const emptyDraft = (): Draft => ({ lines: [], type: 'here' })

const pad = (n: number) => String(n).padStart(2, '0')
// shortcut: shop day = calendar day; cafes open past midnight need a day-start hour setting
export const dayOf = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export function addLine(lines: OrderLine[], item: Item, picks: string[] = [], qty = 1): OrderLine[] {
  const chosen = (item.options ?? []).flatMap((o) => o.choices).filter((c) => picks.includes(c.name)) // in the order the item is made
  const names = chosen.map((c) => c.name)
  const key = [item.id, ...names].join('|')
  const extra = chosen.reduce((s, c) => s + c.price, 0)
  const i = lines.findIndex((l) => l.key === key)
  if (i >= 0) return lines.map((l, j) => (j === i ? { ...l, qty: l.qty + qty } : l))
  return [...lines, { key, itemId: item.id, name: item.name, price: item.price + extra, qty, taxFree: item.taxFree, picks: names }]
}

export const setQty = (lines: OrderLine[], key: string, qty: number) =>
  qty <= 0 ? lines.filter((l) => l.key !== key) : lines.map((l) => (l.key === key ? { ...l, qty } : l))

// Marked sold out, or counted and none left once `taken` more are on the order
export const isOut = (i: Item, taken = 0) => !!i.soldOut || (i.stock !== undefined && i.stock - taken <= 0)

export const countOf = (lines: OrderLine[]) => lines.reduce((s, l) => s + l.qty, 0)

export const priceLines = (lines: OrderLine[], shop: Pick<Shop, 'taxRate'>) =>
  priceCart({ policy: US, lines: lines.map((l) => ({ price: l.price, qty: l.qty * 1000, rate: l.taxFree ? 0 : shop.taxRate })) })

// Lines the kitchen has not seen yet (new items, or more of an item already sent)
export const kitchenDelta = (o: Pick<Order, 'lines' | 'sent'>) =>
  o.lines.map((l) => ({ ...l, qty: l.qty - (o.sent[l.key] ?? 0) })).filter((l) => l.qty > 0)

const sentAll = (lines: OrderLine[]) => Object.fromEntries(lines.map((l) => [l.key, l.qty]))

// Stock leaves when an order is saved, comes back when it is changed or deleted, and may go below zero:
// a miscounted shelf must never stop a sale. Runs inside the caller's transaction.
async function moveStock(before: OrderLine[], after: OrderLine[]) {
  const sold = new Map<string, number>()
  for (const l of after) sold.set(l.itemId, (sold.get(l.itemId) ?? 0) + l.qty)
  for (const l of before) sold.set(l.itemId, (sold.get(l.itemId) ?? 0) - l.qty)
  for (const [id, n] of sold) if (n) await db.items.where('id').equals(id).modify((i) => { if (i.stock !== undefined) i.stock -= n })
}

async function upsertOpen(d: Draft, now: Date): Promise<Order> {
  if (!d.lines.length) throw new Error('empty order')
  if (d.id) {
    const o = await db.orders.get(d.id)
    if (!o || o.status !== 'open') throw new Error('order is not open')
    const next = { ...o, lines: d.lines, type: d.type, table: d.table }
    await db.orders.put(next)
    await moveStock(o.lines, d.lines)
    return next
  }
  const day = dayOf(now)
  const tokens = (await db.orders.where('day').equals(day).toArray()).map((x) => x.token)
  const o: Order = { id: crypto.randomUUID(), day, token: Math.max(0, ...tokens) + 1, type: d.type, table: d.table, lines: d.lines, sent: {}, status: 'open', createdAt: now.getTime() }
  await db.orders.add(o)
  await moveStock([], d.lines)
  return o
}

// Save as an unpaid order and return what the kitchen ticket should show
export const sendToKitchen = (d: Draft, now = new Date()) =>
  db.transaction('rw', db.orders, db.items, async () => {
    const o = await upsertOpen(d, now)
    const delta = kitchenDelta(o)
    await db.orders.update(o.id, { sent: sentAll(o.lines) })
    return { order: { ...o, sent: sentAll(o.lines) }, delta }
  })

// Take payment: number the bill and freeze it. Returns the paid order and any kitchen lines not yet sent.
export const payOrder = (d: Draft, payment: Payment, shop: Pick<Shop, 'taxRate'>, now = new Date()) =>
  db.transaction('rw', db.orders, db.items, db.kv, async () => {
    const o = await upsertOpen(d, now)
    const bill = priceLines(o.lines, shop)
    if (payment.amount !== bill.total) throw new Error('payment does not match the bill')
    if (payment.method === 'cash' && (payment.given ?? 0) < bill.total) throw new Error('not enough cash')
    const seq = (((await db.kv.get('bill'))?.value as number) ?? 0) + 1
    await db.kv.put({ key: 'bill', value: seq })
    const delta = kitchenDelta(o)
    const paid: Order = { ...o, status: 'paid', paidAt: now.getTime(), billNo: String(seq), payments: [payment], bill, sent: sentAll(o.lines) }
    await db.orders.put(paid)
    return { order: paid, delta }
  })

// Keep an order for later without printing. Same rules as the kitchen: it shows under Not paid.
export const holdOrder = (d: Draft, now = new Date()) => db.transaction('rw', db.orders, db.items, () => upsertOpen(d, now))

export const deleteOpen = (id: string) =>
  db.transaction('rw', db.orders, db.items, async () => {
    const o = await db.orders.get(id)
    if (o?.status !== 'open') return
    await db.orders.delete(id)
    await moveStock(o.lines, [])
  })

export const draftOf = (o: Order): Draft => ({ id: o.id, lines: o.lines, type: o.type, table: o.table })
