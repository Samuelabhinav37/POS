import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { about, makeBackup, noteBackup, readBackup, restoreBackup } from './backup'
import { clock, firstFree, fromTime, isFree, saveBooking } from './bookings'
import { chosenOf, openOptions } from './choices'
import { db, getShop, saveShop, type Booking, type Item, type Shop } from './db'
import { addLine, atHome, countStock, emptyDraft, holdOrder, kitchenDelta, leaveOrder, payOrder, priceLines, sendToKitchen, type Draft } from './orders'
import { listOf, picksOf, removeItem, saveItem, setPrice, stockOf } from './sizes'
import { fits, floorsOf, joinOrders, moveOrder, newTable, reshape, seats, SHAPES, startTables } from './tables'

const soup: Item = { id: 'soup', name: 'Soup', price: 800, group: 'Food', sort: 0, stock: 10 }
const beer: Item = { id: 'beer', name: 'Beer', price: 750, group: 'Drinks', sort: 1 }
const shop: Shop = { kind: 'restaurant', name: 'Corner', address: '', qr: '', taxRate: 8.875, paper: 80, kitchen: true, printer: 'none' }
const at = (table: string, over: Partial<Draft> = {}): Draft => ({ lines: addLine(addLine([], soup), beer), type: 'table', table, ...over })
const pay = (d: Draft) => { const amount = priceLines(d.lines, shop, d.discount).total; return payOrder(d, { method: 'qr', amount }, shop) }

beforeEach(async () => {
  await db.delete()
  await db.open()
  await db.items.bulkAdd([soup, beer])
  await saveShop(shop)
})

// Backup
test('a backup brings everything back, on this device or an empty one', async () => {
  await pay(at('1'))
  await holdOrder(at('2'))
  await noteBackup(5)
  const text = JSON.stringify(await makeBackup(99))
  const before = await Promise.all(db.tables.filter((t) => !['kv', 'outbox'].includes(t.name)).map((t) => t.toArray()))
  await db.delete(); await db.open()
  await db.items.add({ ...soup, id: 'other' })
  const b = readBackup(text)
  expect(about(b)).toEqual({ name: 'Corner', at: 99, items: 2, orders: 2 })
  await restoreBackup(b)
  expect(await Promise.all(db.tables.filter((t) => !['kv', 'outbox'].includes(t.name)).map((t) => t.toArray()))).toEqual(before)
  expect(await db.kv.get('backup')).toBeUndefined() // this device never saved one
  expect((await pay(at('3'))).order.billNo).toBe('2') // receipt numbers go on
})
test('a wrong, damaged or newer file is refused before anything is touched', async () => {
  const good = await makeBackup()
  const broken = (f: (b: any) => void) => { const b = structuredClone(good); f(b); return JSON.stringify(b) }
  for (const text of ['', 'hello', '{}', 'null', '[]', broken((b) => { delete b.tables.orders }), broken((b) => { b.tables.items[0].price = 'x' }), broken((b) => { delete b.tables.items[0].id }),
    broken((b) => { b.tables.items.push(b.tables.items[0]) }), broken((b) => { b.tables.kv = [] }), broken((b) => { b.tables.orders = [{ id: 'a', token: 1, createdAt: 1, status: 'paid', lines: [] }] }), broken((b) => { b.version = 99 })])
    expect(() => readBackup(text), text.slice(0, 60)).toThrow(/backup/)
  expect(readBackup(broken((b) => { b.tables.kv[0].value.qr = 'javascript:alert(1)' })).tables.kv[0].value).toMatchObject({ qr: '' })
})
test('a restore that fails halfway leaves the device as it was', async () => {
  const b = await makeBackup()
  b.tables.orders = [{ id: {} as never }]
  await expect(restoreBackup(b)).rejects.toThrow()
  expect(await db.items.count()).toBe(2)
})

test('a shop saved by the first version gets what is missing, once and for good', async () => {
  await db.kv.put({ key: 'shop', value: { name: 'Corner', address: '', upi: 'x@bank', gst: false, lang: 'en', paper: 58, kitchen: true, printer: 'none' } })
  expect(await getShop()).toMatchObject({ name: 'Corner', paper: 58, kind: 'cafe', taxRate: 0, qr: '' })
  expect(about(readBackup(JSON.stringify(await makeBackup()))).name).toBe('Corner') // was refused as damaged
})

// Tables
test('the starting tables fit the room, and a new one finds a free spot', () => {
  startTables.forEach((t, i) => expect(fits(t, startTables.filter((_, j) => j !== i)), t.name).toBe(true))
  const [round] = SHAPES, bar = SHAPES.find((s) => s.kind === 'bar')!
  const main = floorsOf({}), t = newTable(main, 0, round)
  expect(t && fits(t, startTables)).toBe(true)
  expect(newTable([{ name: 'Main', tables: [] }], 0, round)).toMatchObject({ name: '1', x: 0, y: 0 })
  expect(fits({ name: 'a', x: 13, y: 0, w: 2, h: 2 }, [])).toBe(false)
  const full = { name: 'Main', tables: [{ name: '4', x: 0, y: 0, w: 14, h: 10 }] }
  expect(newTable([full], 0, round)).toBeUndefined()
  expect(newTable([{ name: 'Main', tables: [{ name: '1', x: 0, y: 0, w: 2, h: 2 }] }], 0, round)).toMatchObject({ x: 3, y: 0 }) // not touching
  // Numbers and names run on over all floors: an order knows its table by name only
  const two = [full, { name: 'Patio', tables: [] }]
  expect(newTable(two, 1, round)).toMatchObject({ name: '5', x: 0, y: 0 })
  const one = newTable(two, 1, bar)!
  expect([one.name, newTable([full, { name: 'Patio', tables: [one] }], 1, bar)!.name]).toEqual(['Bar', 'Bar 2'])
  expect(seats([full, { name: 'Patio', tables: [one] }])).toHaveLength(1)
})
test('a shop from before there were floors keeps its own layout', () => {
  const tables = [{ name: 'Window', x: 1, y: 1, w: 2, h: 2 }]
  expect(floorsOf({ tables })).toEqual([{ name: 'Main', tables }])
  expect(floorsOf({ tables, floors: [{ name: 'Patio', tables: [] }] })).toEqual([{ name: 'Patio', tables: [] }])
})
test('a new shape stays in the room and never lands on a neighbour', () => {
  const t = { name: '1', x: 12, y: 0, w: 2, h: 2 }
  expect(reshape(t, { w: 4, h: 2 }, [])).toMatchObject({ x: 10, w: 4 })
  expect(reshape(t, { w: 4, h: 2 }, [{ name: '2', x: 9, y: 0, w: 2, h: 2 }])).toBeUndefined()
})
test('the first screen: tables until an order is open, and back after it is left or paid', async () => {
  expect([atHome(shop, emptyDraft()), atHome({ kind: 'cafe' }, emptyDraft()), atHome(shop, { ...emptyDraft(), started: true }), atHome(shop, at('1'))]).toEqual([true, false, false, false])
  await leaveOrder(at('4'))
  const o = (await db.orders.toArray())[0]
  expect([o.table, o.status]).toEqual(['4', 'open'])
  await leaveOrder({ ...at('4'), id: o.id, lines: [] }) // everything taken off: the table is free, the soup is back
  expect([await db.orders.count(), (await db.items.get('soup'))!.stock]).toEqual([0, 10])
  await leaveOrder(emptyDraft())
  expect(await db.orders.count()).toBe(0)
})
test('move an order to a free table, and back', async () => {
  const o = await holdOrder(at('1'))
  const undo = await moveOrder(o.id, '7')
  expect((await db.orders.get(o.id))!.table).toBe('7')
  await undo()
  expect((await db.orders.get(o.id))!.table).toBe('1')
})
test('join two tables: one bill, nothing cooked twice, stock untouched, and undo', async () => {
  const a = (await sendToKitchen(at('1', { note: 'No nuts' }))).order
  const b = await holdOrder({ ...at('2'), lines: addLine([], { ...soup, price: 900 }) }) // soup got dearer
  const left = (await db.items.get('soup'))!.stock
  const undo = await joinOrders(a.id, b.id)
  const one = (await db.orders.get(b.id))!
  expect(await db.orders.count()).toBe(1)
  expect(one.lines.reduce((s, l) => s + l.price * l.qty, 0)).toBe(900 + 800 + 750)
  expect(new Set(one.lines.map((l) => l.key)).size).toBe(3)
  expect(kitchenDelta(one).map((l) => [l.name, l.price])).toEqual([['Soup', 900]])
  expect([one.note, one.sentNote, (await db.items.get('soup'))!.stock]).toEqual(['No nuts', 'No nuts', left])
  await undo()
  expect((await db.orders.toArray()).sort((x, y) => x.token - y.token)).toEqual([a, b])
})
test('undo after the joined order was paid changes nothing, and a discount blocks joining', async () => {
  const a = await holdOrder(at('1')), b = await holdOrder(at('2')), c = await holdOrder(at('3', { discount: { kind: '%', value: 10 } }))
  await expect(joinOrders(a.id, c.id)).rejects.toThrow('discount')
  await expect(joinOrders(a.id, a.id)).rejects.toThrow()
  const undo = await joinOrders(a.id, b.id)
  const o = (await db.orders.get(b.id))!
  expect(o.lines.map((l) => l.qty)).toEqual([2, 2])
  await pay({ id: o.id, lines: o.lines, type: o.type, table: o.table })
  await undo()
  expect((await db.orders.toArray()).map((x) => x.status).sort()).toEqual(['open', 'paid'])
})
test('a changed order makes the printed bill out of date', async () => {
  const o = await holdOrder(at('1'))
  await db.orders.update(o.id, { billAt: 5 })
  await holdOrder({ ...at('1'), id: o.id })
  expect((await db.orders.get(o.id))!.billAt).toBe(5)
  await holdOrder({ ...at('1'), id: o.id, lines: addLine(o.lines, beer) })
  expect((await db.orders.get(o.id))!.billAt).toBeUndefined()
})

// Choices
const pizza: Item = { id: 'p', name: 'Pizza', price: 1400, group: 'Pizza', sort: 0, options: [
  { name: 'Crust', usual: 'Classic', choices: [{ name: 'Classic', price: 0 }, { name: 'Stuffed', price: 300 }] },
  { name: 'Filling', usual: 'Mozzarella', when: 'Stuffed', choices: [{ name: 'Mozzarella', price: 0 }, { name: 'Garlic', price: 50 }] },
  { name: 'Toppings', multi: true, halves: true, choices: [{ name: 'Pepperoni', price: 150 }, { name: 'Olives', price: 125 }] },
] }
test('half a topping costs half, and reads whole, left, right on the ticket', () => {
  const [l] = addLine([], pizza, ['Right: Olives', 'Left: Pepperoni'])
  expect([l.price, l.picks]).toEqual([1400 + 75 + 63, ['Left: Pepperoni', 'Right: Olives']])
  expect(addLine([], pizza, ['Pepperoni'])[0].price).toBe(1550)
})
test('a choice opens one more question, and closing it drops the answer and its price', () => {
  expect(openOptions(pizza, []).map((o) => o.name)).toEqual(['Crust', 'Toppings'])
  expect(openOptions(pizza, ['Stuffed']).map((o) => o.name)).toEqual(['Crust', 'Filling', 'Toppings'])
  expect(chosenOf(pizza, ['Stuffed', 'Garlic']).map((c) => c.name)).toEqual(['Stuffed', 'Garlic'])
  expect(chosenOf(pizza, ['Garlic'])).toEqual([])
  const loop = { options: [{ name: 'A', when: 'b', choices: [{ name: 'a', price: 0 }] }, { name: 'B', when: 'a', choices: [{ name: 'b', price: 0 }] }] }
  expect(openOptions(loop, ['a', 'b'])).toEqual([]) // two that wait for each other never hang the till
})

// Sizes
const shirt: Item = { id: 'shirt', name: 'T-shirt', price: 2400, group: 'Clothes', sort: 5, cost: 900, sizes: { rows: ['Black', 'White'], cols: ['S', 'M'] } }
const sizes = () => db.items.where('of').equals('shirt').toArray()
test('every size has its own stock and barcode, kept when sizes change', async () => {
  expect(picksOf({ rows: [], cols: ['8', '9'] })).toEqual(['8', '9'])
  expect(listOf(' S, M ,,M')).toEqual(['S', 'M'])
  await saveItem(shirt)
  const m = (await sizes()).find((i) => i.pick === 'Black, M')!
  expect([m.name, m.price, m.stock]).toEqual(['T-shirt, Black, M', 2400, undefined])
  await countStock(m.id, 5)
  await db.items.update(m.id, { code: '0028400516464' })
  await saveItem({ ...shirt, price: 2500, sizes: { rows: ['Black'], cols: ['M', 'L'] } })
  const now = await sizes()
  expect(now.map((i) => i.pick).sort()).toEqual(['Black, L', 'Black, M'])
  expect(now.find((i) => i.pick === 'Black, M')).toMatchObject({ id: m.id, stock: 5, code: '0028400516464', price: 2500 })
  expect([stockOf(now), stockOf([])]).toEqual([5, undefined])
  await pay({ lines: addLine([], now.find((i) => i.id === m.id)!, [], 2), type: 'here' })
  expect((await db.items.get(m.id))!.stock).toBe(3)
})
test('price and removal reach every size', async () => {
  await saveItem(shirt)
  await setPrice((await sizes())[0], 1999)
  expect(new Set([...(await sizes()), (await db.items.get('shirt'))!].map((i) => i.price))).toEqual(new Set([1999]))
  expect((await db.items.get('soup'))!.price).toBe(800)
  const undo = await removeItem(shirt)
  expect(await db.items.count()).toBe(2)
  await undo()
  expect(await db.items.count()).toBe(7)
})

// Calendar
const slot = (over: Partial<Booking>): Booking => ({ id: crypto.randomUUID(), day: '2026-12-22', at: 600, mins: 45, staff: 'a', itemId: 'cut', service: 'Haircut', name: 'Dana', status: 'booked', ...over })
test('nobody is booked twice at one time, a no show frees it', async () => {
  const d = slot({})
  await saveBooking(d)
  await expect(saveBooking(slot({ at: 630 }))).rejects.toThrow('busy')
  await saveBooking(slot({ at: 645 })) // right after
  await saveBooking(slot({ staff: 'b' }))
  await saveBooking(slot({ day: '2026-12-23' }))
  await saveBooking({ ...d, at: 595 }) // moving its own time
  await db.bookings.update(d.id, { status: 'noshow' })
  await saveBooking(slot({ at: 600 }))
  await expect(saveBooking(slot({ at: 1430 }))).rejects.toThrow('time')
  expect(isFree([], d)).toBe(true)
})
test('a walk-in goes to whoever is free first', () => {
  const staff = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }]
  const list = [slot({}), slot({ staff: 'b', at: 600, mins: 30 })]
  expect(firstFree(list, staff, 607, 30, 1080)).toEqual({ staff: 'b', at: 630 })
  expect(firstFree([], staff, 1070, 30, 1080)).toBeUndefined()
  expect([clock(0), clock(765), fromTime('13:05'), fromTime('x')]).toEqual(['12:00', '12:45', 785, null])
})
test('paying a booking marks it paid, also after pay later', async () => {
  const b = slot({})
  await saveBooking(b)
  const o = await holdOrder({ lines: addLine([], beer), type: 'here', who: 'Dana', booking: b.id })
  expect((await db.bookings.get(b.id))!.status).toBe('booked')
  await pay({ id: o.id, lines: o.lines, type: 'here', who: o.who, booking: o.booking })
  expect(await db.bookings.get(b.id)).toMatchObject({ status: 'paid', orderId: o.id })
})
