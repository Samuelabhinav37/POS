import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { tipBase } from './cards'
import { db, type Item, type Shop } from './db'
import { addLine, draftOf, giftOf, holdOrder, leftOf, LOCKED, payOrder, priceLines, refundOrder, type Draft } from './orders'
import { giftLine } from './gift-cards'
import { saveItem } from './sizes'
import { sharesOf } from './split'
import { putOn, taxByRate } from './tax'

const shop: Shop = { kind: 'cafe', name: 'Corner', address: '', qr: '', taxRate: 8.875, paper: 58, kitchen: false, printer: 'none',
  taxes: [{ id: 'cold', name: 'Bakery', rate: 8.875, here: true }, { id: 'bar', name: 'Alcohol', rate: 10.25 }] }
const item = (id: string, price: number, more: Partial<Item> = {}): Item => ({ id, name: id, price, group: 'All', sort: 0, ...more })
const coffee = item('coffee', 900), bread = item('bread', 380, { tax: 'cold' }), beer = item('beer', 700, { tax: 'bar' }), beans = item('beans', 1600, { taxFree: true })
const lines = [coffee, bread, beer].reduce((all, i) => addLine(all, i), [] as Draft['lines'])
const pay = (d: Draft, s = shop) => payOrder(d, { method: 'qr', amount: priceLines(d.lines, s, d.discount, d.type).total }, s)

beforeEach(async () => { await Promise.all(db.tables.map((t) => t.clear())) })

test('every item has its own tax, and to go leaves out what is only taxed here', () => {
  expect(priceLines(lines, shop, undefined, 'here').tax).toBe(114 + 72) // 12.80 at 8.875, 7.00 at 10.25
  expect(priceLines(lines, shop, undefined, 'table').tax).toBe(114 + 72)
  expect(priceLines(lines, shop, undefined, 'togo').tax).toBe(80 + 72)
  expect(priceLines(addLine([], bread), { taxRate: 5 }, undefined, 'togo').tax).toBe(19) // its tax is gone: the usual one
  expect(priceLines(addLine([], coffee), { taxRate: 5, taxHere: true }, undefined, 'togo').tax).toBe(0)
})

test('the total is the same wherever it is worked out', async () => {
  for (const type of ['here', 'togo'] as const) {
    const d: Draft = { type, lines, discount: { kind: '%', value: 10 } }, bill = priceLines(lines, shop, d.discount, type)
    expect(leftOf(d, shop)).toBe(bill.total)
    expect(sharesOf(d, { mode: 'item', guests: 2, who: { 'coffee#0': [0], 'bread#0': [1], 'beer#0': [1] } }, shop, bill.total).reduce((a, n) => a + n)).toBe(bill.total)
    expect(tipBase(d, shop, bill.total)).toBe(bill.taxable)
    expect((await pay(d)).order.bill).toEqual(bill)
  }
})

test('to go cannot be switched once a guest has paid', async () => {
  const o = await holdOrder({ type: 'here', lines })
  await payOrder(draftOf(o), { method: 'cash', amount: 500, given: 500 }, shop, undefined, { guest: 0 })
  const now = (await db.orders.get(o.id))!
  await expect(holdOrder({ ...draftOf(now), type: 'togo' })).rejects.toThrow(LOCKED)
  await holdOrder({ ...draftOf(now), type: 'table', table: '4' })
})

test('tax by rate adds up to the bills, less refunds, without gift cards', async () => {
  const { order: a } = await pay({ type: 'here', lines: addLine(lines, beans) })
  const { order: b } = await pay({ type: 'togo', lines: [...lines, giftLine(5000)] })
  const refund = async () => { await refundOrder(a.id, { pick: { beer: 1, bread: 1 }, tip: false, method: 'cash', reason: '', restock: false }); return db.refunds.toArray() }
  const rows = taxByRate([a, b])
  expect(rows).toEqual([{ rate: 8.875, on: 1280 + 900, tax: 114 + 80 }, { rate: 10.25, on: 1400, tax: 144 }, { rate: 0, on: 1600 + 380, tax: 0 }])
  expect(rows.reduce((s, r) => s + r.on, 0)).toBe(a.bill!.taxable + b.bill!.taxable - giftOf(b.lines))
  const back = await refund(), after = taxByRate([a, b], back)
  expect(after.find((r) => r.rate === 10.25)).toEqual({ rate: 10.25, on: 700, tax: 72 })
  expect(after.reduce((s, r) => s + r.tax, 0)).toBe(a.bill!.tax + b.bill!.tax - back[0].lines.reduce((s, l) => s + l.tax, 0))
  expect(taxByRate([], back, [a]).find((r) => r.rate === 10.25)).toEqual({ rate: 10.25, on: -700, tax: -72 }) // sold on an earlier day
})

test('a bill from before there were several taxes', async () => {
  const { order } = await pay({ type: 'here', lines: addLine(addLine([], coffee), beans) }, { ...shop, taxes: undefined })
  order.bill!.lines.forEach((l) => delete l.rate)
  await db.orders.put(order)
  await refundOrder(order.id, { pick: { coffee: 1, beans: 1 }, tip: false, method: 'cash', reason: '', restock: false })
  expect(taxByRate([order], await db.refunds.toArray())).toEqual([])
  expect(taxByRate([order])).toEqual([{ rate: 8.875, on: 900, tax: 80 }, { rate: 0, on: 1600, tax: 0 }])
  const none = await pay({ type: 'here', lines: addLine([], beans) })
  expect(taxByRate([none.order])).toEqual([]) // no tax at all: nothing to show
})

test('putting an item on a tax takes its sizes along', async () => {
  await saveItem(item('tee', 2000, { sizes: { rows: [], cols: ['S', 'M'] } }))
  const all = async () => (await db.items.toArray()).map((i) => [i.tax, i.taxFree])
  await putOn(['tee'], 'bar')
  expect(await all()).toEqual(Array(3).fill(['bar', false]))
  await putOn(['tee'], false)
  expect(await all()).toEqual(Array(3).fill([undefined, true]))
})
