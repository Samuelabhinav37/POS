import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { makeBackup, readBackup, restoreBackup } from './backup'
import { couponUse, findCoupon, saveCoupon, toValue } from './coupons'
import { addCustomer } from './customers'
import { db, saveShop, type Coupon, type Item, type Shop } from './db'
import { addLine, dayOf, holdOrder, payOrder, priceLines, type Draft } from './orders'
import { billRows, dayCsv, rowsToText } from './print/receipts'

const shop: Shop = { kind: 'cafe', name: 'Corner', address: '', qr: '', taxRate: 10, paper: 80, kitchen: false, printer: 'none' }
const muffin: Item = { id: 'muffin', name: 'Muffin', price: 1000, group: 'Bakery', sort: 1 }
const coupon = (p: Partial<Coupon> = {}): Coupon => ({ id: p.code ?? 'ten', code: 'TEN', kind: '%', value: 10, at: 1, ...p })
const total = (d: Draft) => priceLines(d.lines, shop, d.discount).total
const pay = (d: Draft, now = new Date()) => payOrder(d, { method: 'qr', amount: total(d) }, shop, now)
const draft = async (code: string, p: Partial<Draft> = {}): Promise<Draft> => ({ lines: addLine([], muffin), type: 'here', ...p, discount: await findCoupon(code, p) })

beforeEach(async () => { await db.delete(); await db.open(); await db.items.add(muffin); await saveShop(shop) })

test('typed any way, comes off before tax, and is named on the receipt', async () => {
  await saveCoupon(coupon())
  const { order } = await pay(await draft(' ten '))
  expect(order.bill!.total).toBe(990)
  expect(rowsToText(billRows(order, shop))).toContain('Coupon TEN  -1.00')
  expect(dayCsv([order])).toContain(',1,9,0.9,9.9,')
  expect(await couponUse('ten')).toEqual({ used: 1, took: 100 })
  await expect(findCoupon('nope', {})).rejects.toThrow('No such coupon')
})

test('works on its last day and not after, and not once stopped', async () => {
  await saveCoupon(coupon({ until: dayOf() }))
  await findCoupon('TEN', {})
  const d = await draft('TEN')
  const tomorrow = new Date(Date.now() + 86_400_000)
  await expect(pay(d, tomorrow)).rejects.toThrow('This coupon has ended') // an order kept overnight
  await db.coupons.update('ten', { stopped: 1 })
  await expect(findCoupon('TEN', {})).rejects.toThrow('No such coupon')
  await saveCoupon(coupon({ id: 'new' })) // the code is free again
  await expect(saveCoupon(coupon({ id: 'other' }))).rejects.toThrow('That code is taken')
})

test('once per customer', async () => {
  await saveCoupon(coupon({ once: true }))
  const [dana, lee] = [await addCustomer('Dana', ''), await addCustomer('Lee', '')]
  await expect(findCoupon('TEN', {})).rejects.toThrow('Add the customer first')
  const first = await draft('TEN', { customer: dana.id }), second = await draft('TEN', { customer: dana.id }) // two orders open at once
  await pay(first)
  await expect(pay(second)).rejects.toThrow('This customer has used it')
  expect(await db.orders.where('status').equals('open').count()).toBe(0) // nothing half saved
  await pay(await draft('TEN', { customer: lee.id }))
})

test('a limit in all; the first guest who pays holds the coupon for the table', async () => {
  await saveCoupon(coupon({ max: 1, kind: '$', value: 300 }))
  const a = await holdOrder(await draft('TEN')), b = await draft('TEN')
  const part = await payOrder({ ...a, id: a.id }, { method: 'cash', amount: 300, given: 300 }, shop, new Date(), {})
  await expect(pay(b)).rejects.toThrow('This coupon is used up')
  await db.coupons.update('ten', { stopped: 1 }) // the guests who are left still pay the price they were told
  const rest = await payOrder({ ...part.order, id: a.id }, { method: 'cash', amount: 470, given: 470 }, shop, new Date(), {})
  expect(rest.order).toMatchObject({ status: 'paid', bill: { total: 770 } })
})

test('amounts that make no sense are refused; backups keep coupons', async () => {
  expect([toValue('%', '10'), toValue('%', '101'), toValue('%', '0'), toValue('$', '5'), toValue('$', 'x')]).toEqual([10, null, null, 500, null])
  await saveCoupon(coupon())
  const file = await makeBackup(), { coupons: _, ...before } = file.tables
  await restoreBackup(readBackup(JSON.stringify(file)))
  expect(await db.coupons.get('ten')).toEqual(coupon())
  await restoreBackup(readBackup(JSON.stringify({ ...file, version: 8, tables: before })))
  expect(await db.coupons.count()).toBe(0)
})
