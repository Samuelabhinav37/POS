import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { Dexie } from 'dexie'
import { db, type Item, type Order, type Shop } from './db'
import { addCash, addLine, countStock, customLine, dayOf, findPaid, discountOf, drawer, history, isLow, lastDays, payOrder, priceLines, receiveStock, refundLines, refundOrder, sendToKitchen, setStart, tipChoices, undoRefund, wasteStock, type Draft } from './orders'
import { billRows, dayCsv, dayStats, kitchenRows, rowsToText } from './print/receipts'

const muffin: Item = { id: 'muffin', name: 'Muffin', price: 333, group: 'Bakery', sort: 0, stock: 10, cost: 100 }
const tea: Item = { id: 'tea', name: 'Tea', price: 250, group: 'Drinks', sort: 1 }
const shop: Shop = { kind: 'cafe', name: 'Corner', address: '', qr: '', taxRate: 8.875, paper: 80, kitchen: true, printer: 'none' }
const now = new Date('2026-12-22T10:00')
const order = (over: Partial<Draft> = {}): Draft => ({ lines: addLine(addLine([], muffin, [], 3), tea), type: 'here', ...over })
const pay = (d: Draft, method: 'cash' | 'qr' = 'cash', at = now) => {
  const amount = priceLines(d.lines, shop, d.discount).total + (d.tip ?? 0)
  return payOrder(d, { method, amount, given: amount }, shop, at).then((r) => r.order)
}
const stock = async () => (await db.items.get('muffin'))!.stock

beforeEach(async () => {
  await db.delete()
  await db.open()
  await db.items.bulkAdd([muffin, tea])
})

test('discount: percent or dollars, before tax, never below zero', () => {
  const lines = order().lines // 9.99 + 2.50 = 12.49
  expect(discountOf(lines, { kind: '%', value: 10 })).toBe(125)
  expect(discountOf(lines, { kind: '$', value: 99999 })).toBe(1249)
  const b = priceLines(lines, shop, { kind: '%', value: 10 })
  expect([b.taxable, b.tax, b.total]).toEqual([1124, 100, 1224])
  expect(priceLines(lines, shop, { kind: '$', value: 99999 }).total).toBe(0)
})

test('discount, note and tip stay with the order and on the paper', async () => {
  const sent = await sendToKitchen(order({ note: 'No nuts' }), now)
  expect(sent.newNote).toBe(true)
  expect((await sendToKitchen({ ...order({ note: 'No nuts' }), id: sent.order.id }, now)).newNote).toBe(false)
  expect((await sendToKitchen({ ...order({ note: 'No milk' }), id: sent.order.id }, now)).newNote).toBe(true)
  expect(rowsToText(kitchenRows(sent.order, sent.order.lines))).toContain('No nuts')
  const o = await pay({ ...order({ discount: { kind: '%', value: 10 }, tip: 200, note: 'No milk' }), id: sent.order.id })
  const text = rowsToText(billRows(o, shop))
  for (const row of ['3 Muffin  9.99', '   3.33 each', 'Subtotal  12.49', 'Discount 10%  -1.25', 'Tip  2.00', 'Total  $14.24']) expect(text).toContain(row)
})

test('the payment must cover the tip', async () => {
  const d = order({ tip: 200 }), bill = priceLines(d.lines, shop).total
  await expect(payOrder(d, { method: 'qr', amount: bill }, shop, now)).rejects.toThrow()
  await expect(payOrder(d, { method: 'cash', amount: bill + 200, given: bill }, shop, now)).rejects.toThrow()
  await expect(payOrder({ ...d, tip: -5 }, { method: 'qr', amount: bill - 5 }, shop, now)).rejects.toThrow()
  expect(await stock()).toBe(10)
})

test('tips: dollars on a small bill, percent on the rest', () => {
  expect(tipChoices(999).map((x) => [x.n, x.label])).toEqual([[100, '$1'], [200, '$2'], [300, '$3']])
  expect(tipChoices(1000).map((x) => x.n)).toEqual([150, 180, 200])
})

test('a typed amount sells without touching stock', async () => {
  const o = await pay(order({ lines: [customLine('Catering', 5000), customLine('Catering', 5000)] }))
  expect(o.bill!.taxable).toBe(10000)
  expect(await stock()).toBe(10)
  expect(await db.moves.count()).toBe(0)
})

test('refunding one by one gives back exactly what was paid, never more', async () => {
  for (const discount of [undefined, { kind: '%' as const, value: 15 }]) {
    const o = await pay(order({ discount, tip: 100 }))
    let back = 0
    for (let i = 0; i < 3; i++) back += (await refundOrder(o.id, { pick: { [o.lines[0].key]: 1 }, tip: i === 2, method: 'cash', reason: 'Not happy', restock: false }, now)).amount
    back += (await refundOrder(o.id, { pick: { [o.lines[1].key]: 1 }, tip: false, method: 'cash', reason: '', restock: false }, now)).amount
    expect(back).toBe(o.payments![0].amount)
    await expect(refundOrder(o.id, { pick: { [o.lines[0].key]: 1 }, tip: false, method: 'cash', reason: '', restock: false }, now)).rejects.toThrow()
    await expect(refundOrder(o.id, { pick: {}, tip: true, method: 'cash', reason: '', restock: false }, now)).rejects.toThrow()
    expect(() => refundLines(o, [], { [o.lines[0].key]: 1.5 })).toThrow()
    expect((await db.orders.get(o.id))!.payments).toEqual(o.payments) // the sale itself never changes
  }
})

test('an open order cannot be refunded', async () => {
  const { order: o } = await sendToKitchen(order(), now)
  await expect(refundOrder(o.id, { pick: { [o.lines[0].key]: 1 }, tip: false, method: 'cash', reason: '', restock: false }, now)).rejects.toThrow()
})

test('refunded food goes back in stock only when asked', async () => {
  const o = await pay(order())
  const one = { pick: { [o.lines[0].key]: 1 }, tip: false, method: 'cash' as const, reason: '' }
  await refundOrder(o.id, { ...one, restock: false }, now)
  expect(await stock()).toBe(7)
  await refundOrder(o.id, { ...one, restock: true }, now)
  expect(await stock()).toBe(8)
})

test('stock history adds up: sale, delivery, waste, count, undo', async () => {
  await pay(order(), 'cash', now); await pay(order(), 'qr', now)
  expect(await stock()).toBe(4)
  const undo = await receiveStock([{ id: 'muffin', n: 20 }, { id: 'tea', n: 0 }], now)
  expect(await stock()).toBe(24)
  await undo()
  expect(await stock()).toBe(4)
  await receiveStock([{ id: 'muffin', n: 6 }], now)
  await wasteStock('muffin', 99, 'Spoiled', now) // cannot throw away more than there is
  expect(await stock()).toBe(0)
  await countStock('muffin', 12, now)
  const moves = await db.moves.where('itemId').equals('muffin').sortBy('id')
  expect(moves.map((m) => [m.kind, m.n, m.stock])).toEqual([['sale', -3, 7], ['sale', -3, 4], ['delivery', 6, 10], ['waste', -10, 0], ['count', 12, 12]])
  expect(moves.reduce((s, m) => s + m.n, 10)).toBe(await stock())
  expect(history(moves)[0].n).toBe(-6)
  expect((await db.items.get('muffin'))!.reorder).toBe(6)
  await countStock('muffin', undefined, now)
  expect(await stock()).toBeUndefined()
})

test('running low: 4 or fewer unless the shop says otherwise, counted items only', () => {
  expect([isLow({ ...muffin, stock: 5 }), isLow({ ...muffin, stock: 4 }), isLow({ ...muffin, stock: 9, lowAt: 10 }), isLow(tea), isLow({ ...muffin, stock: 1, lowAt: 0 })]).toEqual([false, true, true, false, false])
})

test('drawer: starting cash carries on, cash tips in, refunds and hand-outs off', async () => {
  await setStart(10000, new Date('2026-12-20T08:00'))
  await addCash(-1500, 'Milk', now)
  await addCash(-900, 'Yesterday', new Date('2026-12-21T09:00'))
  const o = await pay(order({ tip: 100 })) // 12.49 + 1.11 + 1.00 = 14.60
  await pay(order(), 'qr')
  await refundOrder(o.id, { pick: { [o.lines[1].key]: 1 }, tip: false, method: 'cash', reason: '', restock: false }, now)
  const d = await drawer('2026-12-22')
  const paid = await db.orders.toArray(), refunds = await db.refunds.toArray()
  const s = dayStats(paid, refunds)
  expect([d.start, d.sum]).toEqual([10000, 8500])
  expect(s.cash).toBe(1460 - 272)
  expect(s.tips).toBe(100)
  expect(s.total + s.tips).toBe(s.cash + s.qr)
  expect(s.allCosted).toBe(false)
  expect(s.profit).toBe(2 * (999 - 300))
  const csv = dayCsv(paid, refunds).split('\r\n')
  expect(csv).toHaveLength(4)
  expect(csv[3]).toBe(`${o.billNo} refund,2026-12-22,10:00 AM,,1 Tea,0,-2.5,-0.22,-2.72,0,CASH`)
})

test('last days cross a month and a year', () => {
  expect(lastDays(3, new Date('2027-01-01T00:30'))).toEqual(['2026-12-30', '2026-12-31', '2027-01-01'])
  expect(lastDays(30, now)).toHaveLength(30)
})

test('finding an old order', async () => {
  await db.orders.clear()
  const at = (d: number, billNo: string, name: string, more: object = {}) => { const t = new Date(now.getTime() - d * 864e5); return { id: `f${billNo}`, day: dayOf(t), token: 1, type: 'here', status: 'paid', lines: [{ key: name, itemId: name, name, price: 100, qty: 1, picks: [] }], sent: {}, createdAt: t.getTime(), paidAt: t.getTime(), billNo, ...more } as unknown as Order }
  await db.orders.bulkAdd([at(0, '9', 'Tea'), at(30, '8', 'Tea'), at(31, '7', 'Cake', { note: 'Birthday 9' }), at(500, 'B2', 'Green tea'), at(400, '6', 'Tea', { status: 'open' }), ...Array.from({ length: 60 }, (_, i) => at(100, String(100 + i), 'Coffee'))])
  const find = async (q: string) => { const said: [string[], boolean][] = []; await findPaid(q, (l, all) => { said.push([l.map((o) => o.billNo!), all]); return true }); expect(said.at(-1)![1]).toBe(true); return said }
  expect((await find('tea')).at(-1)![0]).toEqual(['9', '8', 'B2'])
  expect((await find('b2'))[0]).toEqual([['B2'], false]) // the number is there at once
  expect((await find('9')).at(-1)![0]).toEqual(['9', '7'])
  expect((await find('coffee')).at(-1)![0]).toHaveLength(50)
  expect((await find('nope')).at(-1)![0]).toEqual([])
  let n = 0
  await findPaid('nope', () => ++n < 2); expect(n).toBe(2) // typed on: this one stops
  await db.orders.clear()
  expect((await find('tea')).at(-1)![0]).toEqual([])
})

test('a shop already on the last version keeps everything', async () => {
  await db.delete()
  const old = new Dexie('pos')
  old.version(3).stores({ items: 'id, sort, code', orders: 'id, status, day', closes: 'day', kv: 'key' })
  await old.open()
  await old.table('items').add(muffin)
  await old.table('orders').add({ id: 'x', day: '2026-12-20', status: 'open', lines: [], sent: {}, token: 1, type: 'here', createdAt: 0 })
  old.close()
  await db.open()
  expect([await db.items.count(), await db.orders.count(), await db.refunds.count(), await db.moves.count()]).toEqual([1, 1, 0, 1]) // the one move is the first count of the item
})

test('a refund by mistake is taken back, stock and drawer with it, until the day is closed', async () => {
  const o = await pay(order())
  const all = { pick: { [o.lines[0].key]: 3 }, tip: false, method: 'cash' as const, reason: '', restock: true }
  const had = await stock()
  const r = await refundOrder(o.id, all, now)
  expect(await stock()).toBe(had! + 3)
  await undoRefund(r.id, now)
  await undoRefund(r.id, now) // a second tap does nothing
  expect([await stock(), await db.refunds.count()]).toEqual([had, 0])
  const again = await refundOrder(o.id, all, now)
  await db.closes.put({ day: again.day, expected: 0, counted: 0, total: 0, orders: 1, closedAt: now.getTime() })
  await expect(undoRefund(again.id, now)).rejects.toThrow('closed')
  expect(await db.refunds.count()).toBe(1)
})

test('the receipt adds up from top to bottom, and after refunds ends with what was really paid', async () => {
  const o = await pay(order({ discount: { kind: '%', value: 10 }, tip: 200 }))
  const cents = (r: { right?: string }) => Math.round(Number(r.right!.replace('$', '')) * 100)
  const rows = billRows(o, shop).flatMap((r) => ('text' in r && r.right ? [r] : []))
  const at = (text: string) => rows.findIndex((r) => r.text.startsWith(text))
  const sum = (from: number, to: number) => rows.slice(from, to).reduce((s, r) => s + cents(r), 0)
  expect(sum(at('Muffin'), at('Subtotal'))).toBe(cents(rows[at('Subtotal')]))
  expect(sum(at('Subtotal'), at('Total'))).toBe(cents(rows[at('Total')]))
  expect(rows.filter((r) => /total/i.test(r.text))).toHaveLength(2) // one subtotal, one total

  const one = await refundOrder(o.id, { pick: { [o.lines[0].key]: 1 }, tip: false, method: 'cash', reason: '', restock: false }, now)
  const two = await refundOrder(o.id, { pick: { [o.lines[0].key]: 2 }, tip: true, method: 'qr', reason: '', restock: false }, now)
  const text = rowsToText(billRows(o, shop, [one, two]))
  expect(text).toContain('Paid back in cash')
  expect(text).toContain('Paid back by QR')
  expect(text).toContain(`You paid  $${((o.payments![0].amount - one.amount - two.amount) / 100).toFixed(2)}`)
})
