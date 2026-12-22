import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { makeBackup, readBackup, restoreBackup } from './backup'
import { saveBooking } from './bookings'
import { addCustomer, again, find, forget, historyOf, nicePhone, problem, startOf } from './customers'
import { db, saveShop, type Item, type Shop } from './db'
import { addLine, customLine, holdOrder, payOrder, priceLines, refundOrder, type Draft } from './orders'
import { joinOrders } from './tables'

const shop: Shop = { kind: 'cafe', name: 'Corner', address: '', qr: '', taxRate: 10, paper: 80, kitchen: false, printer: 'none' }
const latte: Item = { id: 'latte', name: 'Latte', price: 500, group: 'Coffee', sort: 0, options: [{ name: 'Size', choices: [{ name: 'Large', price: 80 }] }] }
const muffin: Item = { id: 'muffin', name: 'Muffin', price: 300, group: 'Bakery', sort: 1, stock: 5 }
const at = (s: string) => new Date(`2026-12-${s}T09:00`)
const pay = (d: Draft, now: Date) => payOrder(d, { method: 'qr', amount: priceLines(d.lines, shop, d.discount).total }, shop, now)

beforeEach(async () => { await db.delete(); await db.open(); await db.items.bulkAdd([latte, muffin]); await saveShop(shop) })

test('found by name or any way of writing the number, last seen first', async () => {
  const dana = await addCustomer('Dana Reyes', '4155550134', 1), lee = await addCustomer('Marcus Lee', '+1 (415) 555-0178', 2)
  expect([dana.phone, lee.phone, nicePhone('+44 20 7946 0958')]).toEqual(['(415) 555-0134', '(415) 555-0178', '+44 20 7946 0958'])
  const names = (q: string) => find([dana, { ...lee, seen: 9 }], q).map((c) => c.name)
  expect([names(''), names('reyes'), names('415-555-0134'), names('1415555'), names('0178'), names('nobody')]).toEqual([['Marcus Lee', 'Dana Reyes'], ['Dana Reyes'], ['Dana Reyes'], ['Marcus Lee', 'Dana Reyes'], ['Marcus Lee'], []])
  expect([startOf('4155550199'), startOf('Priya ')]).toEqual([{ name: '', phone: '(415) 555-0199' }, { name: 'Priya', phone: '' }])
  await expect(addCustomer('Copy', '415 555 0134')).rejects.toThrow('Someone else has that number')
  expect([problem([], { name: ' ' }), problem([], { name: 'A', phone: '555' }), problem([], { name: 'A', email: 'a@b' }), problem([dana], dana)]).toEqual(['Enter a name', 'That phone number is not complete', 'That email is not complete', ''])
})

test('visits and spending come from the sales, less refunds', async () => {
  const c = await addCustomer('Dana', '')
  const d = (): Draft => ({ lines: addLine([], muffin, [], 2), type: 'here', customer: c.id, who: 'Dana' })
  const a = (await pay(d(), at('20'))).order
  await pay(d(), at('21'))
  await holdOrder(d(), at('22')) // not paid, not a visit
  await refundOrder(a.id, { pick: { muffin: 1 }, tip: false, method: 'cash', reason: '', restock: false }, at('21'))
  expect(await historyOf(c.id)).toMatchObject({ visits: 2, spent: 1320 - 330, last: at('21').getTime() })
  expect((await db.customers.get(c.id))!.seen).toBe(at('21').getTime())
})

test('same again takes the prices of today and leaves out what cannot be sold', () => {
  const past = [...addLine(addLine([], latte, ['Large']), muffin, [], 2), customLine('Cake', 900)]
  expect(again(past, [{ ...latte, price: 600 }, muffin]).map((l) => [l.name, l.qty, l.price])).toEqual([['Latte', 1, 680], ['Muffin', 2, 300]])
  expect(again(past, [{ ...latte, soldOut: true }, { ...muffin, stock: 1 }])).toEqual([])
})

test('forgetting someone keeps the sales and takes the name off them', async () => {
  const c = await addCustomer('Dana', '4155550134')
  const booking = (id: string, day: string) => ({ id, day, at: 600, mins: 30, staff: 'me', itemId: 'latte', service: 'Latte', name: 'Dana', customer: c.id, status: 'booked' as const })
  await saveBooking(booking('old', '2026-12-20')); await saveBooking(booking('new', '2026-12-29'))
  const { order } = await pay({ lines: addLine([], muffin), type: 'here', customer: c.id, who: 'Dana' }, at('20'))
  await forget(c.id, '2026-12-22')
  const kept = (await db.orders.get(order.id))!
  expect([kept.who, kept.customer, kept.bill]).toEqual([undefined, undefined, order.bill])
  expect([(await db.bookings.get('old'))!.name, (await db.bookings.get('new'))!.name]).toEqual(['Walk-in', 'Dana']) // still coming
  expect(JSON.stringify([await db.customers.toArray(), await db.orders.toArray()])).not.toContain('Dana')
})

test('two tables joined keep the customer; backups keep the list, older ones still open', async () => {
  const c = await addCustomer('Dana', '')
  const [a, b] = [await holdOrder({ lines: addLine([], muffin), type: 'table', table: '1', customer: c.id, who: 'Dana' }), await holdOrder({ lines: addLine([], latte), type: 'table', table: '2' })]
  await joinOrders(a.id, b.id)
  expect(await db.orders.get(b.id)).toMatchObject({ customer: c.id, who: 'Dana' })
  const file = await makeBackup(), { customers: _, ...before } = file.tables
  await restoreBackup(readBackup(JSON.stringify(file)))
  expect(await db.customers.count()).toBe(1)
  await restoreBackup(readBackup(JSON.stringify({ ...file, version: 7, tables: before })))
  expect(await db.customers.count()).toBe(0)
})
