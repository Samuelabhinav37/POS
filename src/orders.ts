import { chosenOf } from './choices'
import { couponProblem } from './coupons'
import { db, type CashMove, type Discount, type Item, type Move, type Order, type OrderLine, type OrderType, type Payment, type Refund, type RefundLine, type Shop, type SplitBy } from './db'
import { issueCard, moveCard, newCard } from './gift-cards'
import { tellKitchen } from './kitchen'
import { t } from './i18n'
import { money } from './menu'
import { newId } from './outbox'
import { beyond } from './settle'
import { here, mine, tillOf } from './till'
import { rateOf, type Taxed } from './tax'
import { US, priceCart, shareOut, type Priced } from '../shared/money/price'

export type Draft = { id?: string; lines: OrderLine[]; type: OrderType; table?: string; discount?: Discount; note?: string; tip?: number; who?: string; customer?: string; booking?: string
  payments?: Payment[]; split?: SplitBy
  okOff?: Record<string, string> // the owner who allowed taking something off, by line
  started?: true // the items are open though nothing is on the order yet, where the first screen is the tables or the calendar
}
// These start on a screen of their own: the tables, or the calendar
export const hasHome = (shop: Pick<Shop, 'kind'>) => shop.kind === 'restaurant' || shop.kind === 'salon'
export const atHome = (shop: Pick<Shop, 'kind'>, d: Draft) => hasHome(shop) && !d.started && !d.id && !d.lines.length
// Cafes and restaurants ask Here, To go or Table; shops and salons do not
export const servesFood = (shop: Pick<Shop, 'kind'>) => shop.kind !== 'shop' && shop.kind !== 'salon'
export const emptyDraft = (): Draft => ({ lines: [], type: 'here' })

const pad = (n: number) => String(n).padStart(2, '0')
// shortcut: shop day = calendar day; cafes open past midnight need a day-start hour setting
export const dayOf = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export function addLine(lines: OrderLine[], item: Item, picks: string[] = [], qty = 1): OrderLine[] {
  const chosen = chosenOf(item, picks)
  const names = chosen.map((c) => c.name)
  const key = [item.id, ...names].join('|')
  const extra = chosen.reduce((s, c) => s + c.price, 0)
  const i = lines.findIndex((l) => l.key === key)
  if (i >= 0) return lines.map((l, j) => (j === i ? { ...l, qty: l.qty + qty } : l))
  return [...lines, { key, itemId: item.id, name: item.name, price: item.price + extra, qty, taxFree: item.taxFree, tax: item.tax, picks: names, cost: item.cost }]
}

// Something not on the menu: a name and a price typed at the till
export const customLine = (name: string, price: number): OrderLine => ({ key: `custom:${crypto.randomUUID()}`, itemId: '', name, price, qty: 1, picks: [] })

export const setQty = (lines: OrderLine[], key: string, qty: number) =>
  qty <= 0 ? lines.filter((l) => l.key !== key) : lines.map((l) => (l.key === key ? { ...l, qty } : l))

// Marked sold out, or counted and none left once `taken` more are on the order
export const isOut = (i: Item, taken = 0) => !!i.soldOut || (i.stock !== undefined && i.stock - taken <= 0)

// Running low, for counted items only
export const LOW = 4
export const isLow = (i: Item, taken = 0) => i.stock !== undefined && i.stock - taken <= (i.lowAt ?? LOW)

export const countOf = (lines: OrderLine[]) => lines.reduce((s, l) => s + l.qty, 0)

// Nothing comes off a gift card, and selling one is not a sale yet
const goods = (l: OrderLine) => (l.gift ? 0 : l.price * l.qty)
export const giftOf = (lines: OrderLine[]) => lines.reduce((s, l) => s + (l.gift ? l.price * l.qty : 0), 0)
export const salesOf = (o: Order) => o.bill!.total - giftOf(o.lines)
export const salesBack = (r: Refund) => r.amount - r.tip - r.lines.reduce((s, l) => s + (l.gift ? l.net : 0), 0)
export const discountName = (d?: Discount) => (d?.code ? `${t('Coupon')} ${d.code}` : t('Discount'))
export const discounted = (o: Order) => o.bill!.lines.reduce((s, l) => s + l.gross - l.net, 0)
export function discountOf(lines: OrderLine[], d?: Discount) {
  const sum = lines.reduce((s, l) => s + goods(l), 0)
  return !d ? 0 : Math.min(sum, d.kind === '%' ? Math.round((sum * d.value) / 100) : d.value)
}
export const priceLines = (lines: OrderLine[], shop: Taxed, discount?: Discount, type?: OrderType): Priced => {
  const off = shareOut(discountOf(lines, discount), lines.map(goods))
  const rates = lines.map((l) => rateOf(l, shop, type))
  const bill = priceCart({ policy: US, lines: lines.map((l, i) => ({ price: l.price, qty: l.qty * 1000, rate: rates[i], discount: off[i] })) })
  return { ...bill, lines: bill.lines.map((l, i) => ({ ...l, rate: rates[i] })) }
}

// Paid so far on the bill itself, tips aside
export const paidOf = (o: Pick<Order, 'payments'>) => (o.payments ?? []).reduce((s, p) => s + p.amount - (p.tip ?? 0), 0)
export const leftOf = (o: Pick<Order, 'lines' | 'discount' | 'payments' | 'type'>, shop: Taxed) => priceLines(o.lines, shop, o.discount, o.type).total - paidOf(o)
// After a gift card paid a part: what is left, for one more payment. Undefined when guests are splitting the bill
export const restOf = (d: Pick<Order, 'lines' | 'discount' | 'payments' | 'type'>, shop: Taxed) =>
  d.payments?.length && d.payments.every((p) => p.method === 'gift' && p.guest === undefined) ? { amount: leftOf(d, shop), rest: true as const } : undefined
export const MISMATCH = 'payment does not match the bill'
export const LOCKED = 'Undo the payments first', BUSY = 'The card is not finished yet'

// Lines the kitchen has not seen yet (new items, or more of an item already sent)
export const kitchenDelta = (o: Pick<Order, 'lines' | 'sent'>) =>
  o.lines.map((l) => ({ ...l, qty: l.qty - (o.sent[l.key] ?? 0) })).filter((l) => l.qty > 0 && !l.gift)

// A note written after the first ticket still has to reach the kitchen
const noteIsNew = (o: Order) => !!o.note && o.note !== o.sentNote

const sentAll = (lines: OrderLine[]) => Object.fromEntries(lines.filter((l) => !l.gift).map((l) => [l.key, l.qty]))

// Stock leaves when an order is saved, comes back when it is changed or deleted, and may go below zero:
// a miscounted shelf must never stop a sale. Runs inside the caller's transaction.
export async function moveStock(before: OrderLine[], after: OrderLine[], now: Date) {
  const sold = new Map<string, number>()
  for (const l of after) sold.set(l.itemId, (sold.get(l.itemId) ?? 0) + l.qty)
  for (const l of before) sold.set(l.itemId, (sold.get(l.itemId) ?? 0) - l.qty)
  for (const [id, n] of sold) if (n) await changeStock(id, 'sale', -n, now)
}

// The one place stock changes, so the history always adds up
async function changeStock(id: string, kind: Move['kind'], n: number, now: Date, why?: string) {
  const i = await db.items.get(id)
  if (i?.stock === undefined) return
  const stock = i.stock + n
  await db.items.update(id, { stock })
  return db.moves.add({ id: newId(), itemId: id, name: i.name, day: dayOf(now), at: now.getTime(), kind, n, stock, why, cost: i.cost })
}

export const sumOf = async (id: string) => { let n = 0; await db.moves.where('itemId').equals(id).each((m) => { n += m.n }); return n }
const stockTx = <T,>(run: () => Promise<T>) => db.transaction('rw', db.items, db.moves, run)

// Counting an item sets its stock and starts the count; undefined stops it
export const countStock = (id: string, stock: number | undefined, now = new Date()) => stockTx(async () => {
  const i = await db.items.get(id)
  if (!i || i.stock === stock) return
  if (stock === undefined) return void await db.items.put({ ...i, stock }) // put: starting and stopping is a change of the item, for the other tills too
  const had = i.stock ?? await sumOf(id)
  if (i.stock === undefined) await db.items.put({ ...i, stock: had })
  await changeStock(id, 'count', stock - had, now)
})

export const wasteStock = (id: string, n: number, why: string, now = new Date()) => stockTx(async () => {
  const left = (await db.items.get(id))?.stock ?? 0
  await changeStock(id, 'waste', -Math.min(n, Math.max(0, left)), now, why)
})

// A delivery also remembers how many the shop usually buys. Returns the way back, for a tap by mistake.
export async function receiveStock(list: { id: string; n: number }[], now = new Date()) {
  const moves = await stockTx(async () => {
    const ids: (string | number)[] = []
    for (const { id, n } of list) {
      if (n <= 0) continue
      const i = await db.items.get(id)
      if (i) await db.items.put({ ...i, stock: i.stock ?? await sumOf(id), reorder: n })
      ids.push((await changeStock(id, 'delivery', n, now))!)
    }
    return ids
  })
  return () => stockTx(async () => {
    for (const m of await db.moves.bulkGet(moves)) {
      const stock = m && (await db.items.get(m.itemId))?.stock
      if (stock !== undefined) await db.items.update(m!.itemId, { stock: stock - m!.n })
    }
    await db.moves.bulkDelete(moves)
  })
}

// Goods that leave a saved order unpaid always leave a trace. Runs inside the caller's transaction.
async function noteOff(o: Order, after: OrderLine[], now: Date, okOf: (key: string) => string | undefined, all?: true) {
  const lines = beyond(o.lines, after).map((l) => ({ name: l.name, picks: l.picks, qty: l.qty, price: l.price, ok: okOf(l.key) }))
  if (lines.length) await db.voids.add({ id: newId(), orderId: o.id, token: o.token, till: mine(), day: dayOf(now), at: now.getTime(), lines, all, by: here.by })
}

// `stay` = it is still on the screen after this, so it stays with this till
export async function upsertOpen(d: Draft, now: Date, stay = false): Promise<Order> {
  if (!d.lines.length) throw new Error('empty order')
  if (d.id) {
    const o = await db.orders.get(d.id)
    if (!o || o.status !== 'open') throw new Error('order is not open')
    const next = { ...o, lines: d.lines, type: d.type, table: d.table, discount: d.discount, note: d.note, who: d.who, customer: d.customer, booking: d.booking, split: d.split ?? o.split, ...(!stay && { on: undefined, onBy: undefined }) }
    if (JSON.stringify([o.lines, o.discount, o.type === 'togo']) !== JSON.stringify([d.lines, d.discount, d.type === 'togo'])) {
      if (o.charge) throw new Error(BUSY)
      if (o.payments?.length) throw new Error(LOCKED) // guests have paid for what was on it
      next.billAt = undefined // the bill on the table is out of date
    }
    await db.orders.put(next)
    await noteOff(o, d.lines, now, (key) => d.okOff?.[key])
    await moveStock(o.lines, d.lines, now)
    await tellKitchen(next, now)
    return next
  }
  const day = dayOf(now)
  const o: Order = { id: crypto.randomUUID(), day, token: await takeToken(day), till: mine(), on: stay && here.many ? here.till : undefined, type: d.type, table: d.table, lines: d.lines, discount: d.discount, note: d.note, who: d.who, customer: d.customer, booking: d.booking, split: d.split, sent: {}, status: 'open', createdAt: now.getTime() }
  await db.orders.add(o)
  await moveStock([], d.lines, now)
  return o
}

// The next number of the day on this till. One that was deleted does not give its number back: another till may still have it.
export const nextToken = async (day: string) => Math.max(0, await lastToken(day), ...(await db.orders.where('day').equals(day).toArray()).filter((x) => tillOf(x) === here.till).map((x) => x.token)) + 1

const lastToken = async (day: string) => { const t = (await db.kv.get('token'))?.value as { day: string; n: number } | undefined; return t?.day === day ? t.n : 0 }
export async function takeToken(day: string) {
  const n = await nextToken(day)
  await db.kv.put({ key: 'token', value: { day, n } })
  return n
}

// Save as an unpaid order and return what the kitchen ticket should show
export const sendToKitchen = (d: Draft, now = new Date()) =>
  db.transaction('rw', [db.orders, db.items, db.moves, db.tickets, db.kv, db.voids], async () => {
    const o = await upsertOpen(d, now)
    await tellKitchen(o, now, { newNote: noteIsNew(o) })
    const sent = { sent: sentAll(o.lines), sentNote: o.note }
    await db.orders.update(o.id, sent)
    return { order: { ...o, ...sent }, delta: kitchenDelta(o), newNote: noteIsNew(o) }
  })

// Take payment: number the bill and freeze it. Returns the paid order and any kitchen lines not yet sent.
// `part` = one guest of a split bill: the order stays open until the last cent is in, only then is it numbered and frozen.
export const payTables = () => [db.orders, db.items, db.moves, db.kv, db.bookings, db.tickets, db.customers, db.coupons, db.cards, db.cardMoves, db.voids]
export const payOrder = (d: Draft, payment: Payment, shop: Taxed & Partial<Pick<Shop, 'kitchen'>>, now = new Date(), part?: { guest?: number }, by?: string) =>
  db.transaction('rw', payTables(), async () => {
    const o = await upsertOpen(d, now, true)
    if (o.charge && o.charge.id !== payment.charge) throw new Error(BUSY)
    const bill = priceLines(o.lines, shop, o.discount, o.type)
    const tip = d.tip ?? 0
    if (!Number.isSafeInteger(tip) || tip < 0) throw new Error('bad tip')
    const base = payment.amount - tip, before = paidOf(o)
    const wrong = o.discount?.coupon && !before && !payment.charge && await couponProblem(await db.coupons.get(o.discount.coupon), o, dayOf(now))
    if (wrong) throw new Error(wrong)
    if (part ? !(Number.isSafeInteger(base) && base > 0 && before + base <= bill.total) : before > 0 || base !== bill.total) throw new Error(MISMATCH)
    if (payment.method === 'cash' && (payment.given ?? 0) < payment.amount) throw new Error('not enough cash')
    if (payment.method === 'gift') {
      if (tip || giftOf(o.lines)) throw new Error('A gift card cannot pay for that')
      payment = { ...payment, left: await moveCard(payment.card!, 'used', -base, dayOf(now), now, { orderId: o.id, by }) }
    }
    payment = { ...payment, till: mine() }
    const payments = part ? [...(o.payments ?? []), { ...payment, tip: tip || undefined, guest: part.guest, at: now.getTime() }] : [{ ...payment, ...(payment.charge && tip && { tip }) }]
    if (part && before + base < bill.total) {
      const order: Order = { ...o, payments, charge: undefined }
      await db.orders.put(order)
      return { order, delta: [], newNote: false } // the kitchen gets its ticket with the last payment, like any order paid first
    }
    const seq = (((await db.kv.get('bill'))?.value as number) ?? 0) + 1
    await db.kv.put({ key: 'bill', value: seq })
    const delta = kitchenDelta(o)
    const lines = o.lines.map((l) => (l.gift ? { ...l, card: l.card ?? newCard() } : l))
    for (const l of lines) if (l.gift) await issueCard(l.card!, l.price * l.qty, dayOf(now), now, { orderId: o.id, by })
    const paid: Order = { ...o, lines, day: dayOf(now), status: 'paid', paidAt: now.getTime(), billNo: `${mine() ?? ''}${seq}`, on: undefined, onBy: undefined, clash: undefined, less: undefined, added: undefined, charge: undefined, payments, bill, tip: (part ? payments.reduce((s, p) => s + (p.tip ?? 0), 0) : tip) || undefined, sent: sentAll(o.lines), sentNote: o.note, by }
    await db.orders.put(paid)
    if (shop.kitchen) await tellKitchen(o, now, { newNote: noteIsNew(o) })
    if (o.customer) await db.customers.update(o.customer, { seen: now.getTime() })
    if (o.booking) await db.bookings.update(o.booking, { status: 'paid', orderId: o.id })
    return { order: paid, delta, newNote: noteIsNew(o) }
  })

// A guest who paid by mistake, or changed their mind, before the bill is closed
export async function checkPart(id: string, index: number, now = new Date()) {
  const o = await db.orders.get(id), p = o?.payments?.[index]
  if (o?.status !== 'open' || !p) throw new Error('order is not open')
  if (o.charge) throw new Error(BUSY)
  if (dayOf(new Date(p.at!)) !== dayOf(now) || await db.closes.get(closeId(dayOf(now), tillOf(p)))) throw new Error('That day is closed')
  return p
}
export const undoPart = (id: string, index: number, now = new Date()) =>
  db.transaction('rw', db.orders, db.closes, db.cards, db.cardMoves, async () => {
    const p = await checkPart(id, index, now), o = (await db.orders.get(id))!
    if (p.method === 'gift') await moveCard(p.card!, 'used', p.amount, dayOf(now), now, { orderId: id })
    const order: Order = { ...o, payments: o.payments!.filter((_, i) => i !== index) }
    await db.orders.put(order)
    return order
  })

// Keep an order for later without printing. Same rules as the kitchen: it shows under Not paid.
export const holdOrder = (d: Draft, now = new Date()) => db.transaction('rw', [db.orders, db.items, db.moves, db.tickets, db.kv, db.voids], async () => upsertOpen(d, now))

export const deleteOpen = (id: string, now = new Date(), okOf: (key: string) => string | undefined = () => undefined) =>
  db.transaction('rw', db.orders, db.items, db.moves, db.tickets, db.voids, async () => {
    const o = await db.orders.get(id)
    if (o?.status !== 'open') return
    if (o.charge) throw new Error(BUSY)
    if (o.payments?.length) throw new Error(LOCKED)
    await db.orders.delete(id)
    await noteOff(o, [], now, okOf, true)
    await moveStock(o.lines, [], now)
    await tellKitchen({ ...o, lines: [] }, now)
  })

export const draftOf = (o: Order): Draft => ({ id: o.id, lines: o.lines, type: o.type, table: o.table, discount: o.discount, note: o.note, who: o.who, customer: o.customer, booking: o.booking, payments: o.payments, split: o.split })

// Leaving an order for the tables or the calendar never loses it; one with nothing left on it is gone
export const leaveOrder = async (d: Draft) => { if (d.lines.length) await holdOrder(d); else if (d.id) await deleteOpen(d.id, undefined, (key) => d.okOff?.[key]) }

// How many of each line can still be refunded
export const refundLeft = (o: Order, done: Refund[]) =>
  Object.fromEntries(o.lines.map((l) => [l.key, l.qty - done.flatMap((r) => r.lines).reduce((s, x) => s + (x.key === l.key ? x.qty : 0), 0)]))
export const tipLeft = (o: Order, done: Refund[]) => (o.tip ?? 0) - done.reduce((s, r) => s + r.tip, 0)

// What the customer paid for the picked lines, discount and tax included. Shares are cut from the running total,
// so refunding one by one adds up to exactly what was paid.
export function refundLines(o: Order, done: Refund[], pick: Record<string, number>): RefundLine[] {
  const left = refundLeft(o, done)
  return o.lines.flatMap((l, i) => {
    const n = pick[l.key] ?? 0
    if (!n) return []
    if (!Number.isInteger(n) || n < 0 || n > left[l.key]) throw new Error('more than was sold')
    const was = l.qty - left[l.key], p = o.bill!.lines[i]
    const share = (v: number) => Math.round((v * (was + n)) / l.qty) - Math.round((v * was) / l.qty)
    return [{ key: l.key, itemId: l.itemId, name: l.name, qty: n, net: share(p.net), tax: share(p.tax), cost: l.cost, gift: l.card }]
  })
}
export const refundSum = (lines: RefundLine[], tip = 0) => lines.reduce((s, l) => s + l.net + l.tax, tip)

export const refundOrder = (id: string, r: { pick: Record<string, number>; tip: boolean; method: Refund['method']; charge?: string; reason: string; restock: boolean; by?: string; ok?: string }, now = new Date()) =>
  db.transaction('rw', [db.orders, db.refunds, db.items, db.moves, db.cards, db.cardMoves], async () => {
    const o = await db.orders.get(id)
    if (o?.status !== 'paid') throw new Error('order is not paid')
    const done = await db.refunds.where('orderId').equals(id).toArray()
    const lines = refundLines(o, done, r.pick), tip = r.tip ? tipLeft(o, done) : 0
    if (!lines.length && !tip) throw new Error('nothing to refund')
    const amount = refundSum(lines, tip), who = { orderId: id, by: r.by, ok: r.ok }
    for (const l of lines) if (l.gift) { // only as good as new: what was bought with it cannot come back this way
      if ((await db.cards.get(l.gift))?.balance !== l.net) throw new Error('Some of that gift card is spent')
      await moveCard(l.gift, 'void', -l.net, dayOf(now), now, who)
    }
    // shortcut: paid with two gift cards, it all goes back on the first; ask which one if shops need it
    const card = r.method === 'gift' ? o.payments!.find((p) => p.method === 'gift')?.card : undefined
    if (r.method === 'gift') await moveCard(card ?? '', 'refund', amount, dayOf(now), now, who)
    const row: Refund = { id: crypto.randomUUID(), orderId: id, billNo: o.billNo!, day: dayOf(now), at: now.getTime(), lines, tip, amount, method: r.method, card, charge: r.charge, reason: r.reason, restocked: r.restock, by: r.by, ok: r.ok, soldBy: o.by, till: mine() }
    await db.refunds.add(row)
    if (r.restock) for (const l of lines) await changeStock(l.itemId, 'refund', l.qty, now)
    return row
  })

// A refund by mistake, until the day is closed. The drawer and the stock go back with it.
export const undoRefund = (id: string, now = new Date()) =>
  db.transaction('rw', [db.refunds, db.closes, db.items, db.moves, db.cards, db.cardMoves], async () => {
    const r = await db.refunds.get(id)
    if (!r) return
    if (r.charge) throw new Error('That money is back on the card')
    if (r.day !== dayOf(now) || await db.closes.get(closeId(r.day, tillOf(r)))) throw new Error('that day is closed')
    if (r.card) await moveCard(r.card, 'refund', -r.amount, dayOf(now), now, { orderId: r.orderId })
    for (const l of r.lines) if (l.gift) await moveCard(l.gift, 'void', l.net, dayOf(now), now, { orderId: r.orderId })
    await db.refunds.delete(id)
    if (r.restocked) for (const l of r.lines) await changeStock(l.itemId, 'refund', -l.qty, now)
  })

// Days from `back` days ago to today, oldest first
export const lastDays = (n: number, now = new Date()) => Array.from({ length: n }, (_, i) => dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (n - 1 - i))))

// Paid orders by receipt number, item, note or name, newest first and 50 at most. Tells `seen` each time there are more; that says whether to go on.
// A month at a time, as a whole: asking the database about orders one by one took half a minute with two years of sales
export async function findPaid(q: string, seen: (list: Order[], all: boolean) => boolean) {
  const has = (s?: string) => !!s?.toLowerCase().includes(q)
  const list = (await db.orders.where('billNo').equals(q.toUpperCase()).toArray()).filter((o) => o.status === 'paid')
  const first = (await db.orders.orderBy('day').first())?.day, bills = new Set(list.map((o) => o.id))
  for (let to = '\uffff', at = new Date(); first && to > first && list.length < 50;) {
    if (!seen([...list], false)) return
    at = new Date(at.getFullYear(), at.getMonth(), at.getDate() - 30)
    const from = dayOf(at)
    const month = (await db.orders.where('day').between(from, to).toArray()).filter((o) => o.status === 'paid' && !bills.has(o.id) && (has(o.note) || has(o.who) || o.lines.some((l) => has(l.name))))
    list.push(...month.sort((a, b) => b.paidAt! - a.paidAt!))
    to = from
  }
  seen(list.slice(0, 50), true)
}

// Every till has its own drawer, and closes its own day
export const closeId = (day: string, till = here.till) => (till === 'A' ? day : `${day} ${till}`)
export async function drawer(day: string, till = here.till) {
  const start = (await db.cash.where('day').belowOrEqual(day).filter((c) => !!c.start && tillOf(c) === till).last())?.amount ?? 0
  const moves = await db.cash.where('day').equals(day).filter((c) => !c.start && tillOf(c) === till).sortBy('at')
  return { start, moves, sum: moves.reduce((s, m) => s + m.amount, start) }
}
export const setStart = (amount: number, now = new Date()) => db.cash.put({ id: `start:${closeId(dayOf(now))}`, till: mine(), day: dayOf(now), at: now.getTime(), amount, what: '', start: true })
export const addCash = (amount: number, what: string, now = new Date(), who: Pick<CashMove, 'by' | 'ok'> = {}) => db.cash.add({ ...who, till: mine(), id: crypto.randomUUID(), day: dayOf(now), at: now.getTime(), amount, what })

// Optional: paying without a tip takes no extra tap. Small bills get whole dollars, a percent of $4 means little.
export const tipChoices = (base: number) => (base < 1000 ? [100, 200, 300].map((n) => ({ n, label: money(n).replace('.00', '') })) : [15, 18, 20].map((p) => ({ n: Math.round((base * p) / 100), label: `${p}%` })))

// Sales of one day read as one line
export function history(moves: Move[]): Move[] {
  const out: Move[] = []
  for (const m of moves) {
    const same = m.kind === 'sale' && out.find((x) => x.kind === 'sale' && x.day === m.day)
    if (same) same.n += m.n
    else out.push({ ...m })
  }
  return out.filter((m) => m.n || m.kind === 'count')
}
