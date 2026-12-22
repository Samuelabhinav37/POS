import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { db, saveShop, type Item, type Order, type Payment, type Shop, type SplitBy } from './db'
import { addLine, dayOf, deleteOpen, draftOf, holdOrder, leftOf, LOCKED, paidOf, payOrder, priceLines, refundOrder, undoPart, type Draft } from './orders'
import { billRows, checkRows, dayStats, partRows, type Row } from './print/receipts'
import { partOf, sharesOf } from './split'
import { joinOrders } from './tables'

const soup: Item = { id: 'soup', name: 'Soup', price: 800, group: 'Food', sort: 0, stock: 10 }
const beer: Item = { id: 'beer', name: 'Beer', price: 755, group: 'Drinks', sort: 1 }
const shop: Shop = { kind: 'restaurant', name: 'Corner', address: '', qr: '', taxRate: 8.875, paper: 80, kitchen: true, printer: 'none' }
const lines = addLine(addLine([], soup, [], 2), beer)
const even = (guests: number): SplitBy => ({ mode: 'even', guests, who: {} })
const table = (over: Partial<Draft> = {}): Draft => ({ lines, type: 'table', table: '4', split: even(3), ...over })
const part = (d: Draft, base: number, guest?: number, more: Partial<Payment> = {}, now?: Date) => {
  const amount = base + (d.tip ?? 0)
  return payOrder(d, { method: 'cash', amount, given: amount, ...more }, shop, now, { guest })
}
// Money in the right column, so a receipt can be added up like a guest would
const cents = (r: Row) => ('right' in r && r.right ? Math.round(Number(r.right.replace(/[$,]/g, '')) * 100) : 0)
const upToTotal = (rows: Row[]) => {
  const i = rows.findIndex((r) => 'text' in r && r.text === 'Total')
  return { total: cents(rows[i]), rows: rows.slice(0, i) }
}

beforeEach(async () => {
  await db.delete()
  await db.open()
  await db.items.bulkAdd([soup, beer])
  await saveShop(shop)
})

test('every way of splitting adds up to the bill, whoever pays first', () => {
  for (const discount of [undefined, { kind: '%' as const, value: 33 }, { kind: '$' as const, value: 101 }])
    for (let guests = 2; guests <= 9; guests++)
      for (const mode of ['even', 'item'] as const) {
        const who = { 'soup#0': [0], 'soup#1': Array.from({ length: guests }, (_, g) => g), 'beer#0': [guests - 1, 0] }
        const s: SplitBy = { mode, guests, who }, total = priceLines(lines, shop, discount).total
        for (const order of [Array.from({ length: guests }, (_, g) => g), Array.from({ length: guests }, (_, g) => guests - 1 - g)]) {
          const payments: Payment[] = []
          const first = sharesOf({ lines, discount, payments }, s, shop, total)
          expect(first.reduce((a, b) => a + b, 0)).toBe(total)
          for (const guest of order) {
            const left = total - paidOf({ payments }), amount = sharesOf({ lines, discount, payments }, s, shop, left)[guest]
            expect(amount).toBe(first[guest]) // what a guest was told never moves
            payments.push({ method: 'cash', amount, guest })
          }
          expect(paidOf({ payments })).toBe(total)
        }
      }
})

test('things shared out after a payment still close the bill', () => {
  const total = priceLines(lines, shop).total
  const payments: Payment[] = [{ method: 'cash', amount: sharesOf({ lines }, { mode: 'item', guests: 2, who: { 'soup#0': [0] } }, shop, total)[0], guest: 0 }]
  const left = total - payments[0].amount
  expect(sharesOf({ lines, payments }, { mode: 'item', guests: 2, who: { 'soup#0': [0], 'soup#1': [1], 'beer#0': [1] } }, shop, left)).toEqual([0, left])
})

test('the table stays open until the last guest, then it is one sale', async () => {
  const total = priceLines(lines, shop).total
  const a = (await part(table({ tip: 200 }), 900, 0)).order
  expect([a.status, a.billNo, a.tip, leftOf(a, shop)]).toEqual(['open', undefined, undefined, total - 900])
  const b = (await part(draftOf(a), 700, 1, { method: 'qr', given: undefined })).order
  expect((await db.items.get('soup'))!.stock).toBe(8) // once, not once per guest
  await expect(part(draftOf(b), total, 2)).rejects.toThrow(/match/) // never more than what is left
  await expect(part(draftOf(b), 0, 2)).rejects.toThrow(/match/)
  await expect(payOrder(draftOf(b), { method: 'qr', amount: total }, shop)).rejects.toThrow(/match/)
  const done = await part({ ...draftOf(b), tip: 50 }, total - 1600, 2)
  expect(done.order).toMatchObject({ status: 'paid', billNo: '1', tip: 250 })
  expect(done.delta).toHaveLength(2)
  expect(await db.orders.count()).toBe(1)
  expect(dayStats([done.order])).toMatchObject({ orders: 1, total, tips: 250, qr: 700, cash: total + 250 - 700 })
await refundOrder(done.order.id, { pick: { soup: 2, beer: 1 }, tip: true, method: 'cash', reason: '', restock: true })
  const refunds = await db.refunds.toArray()
  expect(dayStats([done.order], refunds)).toMatchObject({ total: 0, tips: 0 }) // a refund still works on the whole order
})

test('a payment can be undone, and what was paid for cannot change', async () => {
  const { order: o } = await part(table(), 900, 0)
  const d = draftOf(o)
  await expect(holdOrder({ ...d, lines: addLine(d.lines, beer) })).rejects.toThrow(LOCKED)
  await expect(holdOrder({ ...d, discount: { kind: '%', value: 10 } })).rejects.toThrow(LOCKED)
  await expect(deleteOpen(o.id)).rejects.toThrow(LOCKED)
  const other = await holdOrder(table({ table: '5' }))
  await expect(joinOrders(o.id, other.id)).rejects.toThrow(LOCKED)
  await holdOrder({ ...d, note: 'window' }) // the rest of the order still can
  expect((await undoPart(o.id, 0)).payments).toEqual([])
  await holdOrder({ ...d, payments: [], lines: addLine(d.lines, beer) })
  await deleteOpen(o.id)
  expect((await db.items.get('soup'))!.stock).toBe(8) // only table 5 is left
})

test('money taken on a closed day stays there', async () => {
  const { order: o } = await part(table(), 900, 0, {}, new Date('2026-12-20T21:00'))
  await expect(undoPart(o.id, 0, new Date('2026-12-21T09:00'))).rejects.toThrow('closed')
  const { order } = await part(draftOf(o), leftOf(o, shop), 1, {}, new Date('2026-12-21T09:00'))
  expect(order.day).toBe('2026-12-21')
  expect(order.payments!.map((p) => dayOf(new Date(p.at!)))).toEqual(['2026-12-20', '2026-12-21'])
})

test('each guest gets a receipt that adds up', async () => {
  const split: SplitBy = { mode: 'item', guests: 3, who: { 'soup#0': [0], 'soup#1': [0, 1, 2], 'beer#0': [1, 2] } }
  for (const [taxRate, discount] of [[8.875, undefined], [8.875, { kind: '%', value: 15 }], [0, { kind: '$', value: 100 }], [0, undefined]] as const) {
    const s = { ...shop, taxRate }
    let d = table({ split, discount }), o!: Order
    for (const guest of [0, 1, 2]) {
      const left = leftOf(d, s), amount = sharesOf(d, split, s, left)[guest], tip = guest * 100
      o = (await payOrder({ ...d, tip }, { method: 'cash', amount: amount + tip, given: amount + tip }, s, undefined, { guest })).order
      d = draftOf(o)
    }
    expect(o.status).toBe('paid')
    let all = 0
    for (const i of [0, 1, 2]) {
      const { total, rows } = upToTotal(partRows(o, i, s))
      const sum = rows.filter((r) => 'text' in r && r.text !== 'Subtotal' && !/^(Receipt|Order)/.test(r.text)).reduce((x, r) => x + cents(r), 0)
      expect(sum, `tax ${taxRate} guest ${i}`).toBe(total)
      all += total
    }
    expect(all).toBe(o.bill!.total + 300)
  }
  expect(partOf({ lines, split } as Order, { method: 'qr', amount: 1, guest: 0 })).toMatchObject([{ qty: 1, of: 1 }, { qty: 1, of: 3 }])
})

test('the full receipt lists who paid what, the table bill only what is left', async () => {
  const { order: a } = await part(table(), 900, 0)
  const bill = JSON.stringify(checkRows(a, shop))
  expect(bill).toContain('-9.00')
  expect(bill).toContain(`$${(leftOf(a, shop) / 100).toFixed(2)}`)
  const { order } = await part(draftOf(a), leftOf(a, shop), 1)
  const rows = JSON.stringify(billRows(order, shop))
  expect(rows).toContain('Guest 1, Cash')
  expect(rows).toContain('Guest 2, Cash')
})
