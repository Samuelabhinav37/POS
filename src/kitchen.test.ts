import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { makeBackup, readBackup, restoreBackup } from './backup'
import { db, saveShop, type Item, type Shop } from './db'
import { age, bringBack, finish, mood, readyOrders, tickItem } from './kitchen'
import { addLine, deleteOpen, draftOf, holdOrder, payOrder, priceLines, sendToKitchen, setQty, type Draft } from './orders'
import { joinOrders, moveOrder } from './tables'

const soup: Item = { id: 'soup', name: 'Soup', price: 800, group: 'Food', sort: 0 }
const beer: Item = { id: 'beer', name: 'Beer', price: 500, group: 'Drinks', sort: 1 }
const shop: Shop = { kind: 'restaurant', name: 'Corner', address: '', qr: '', taxRate: 0, paper: 80, kitchen: true, printer: 'none' }
const lines = addLine(addLine([], soup, [], 2), beer)
const at = (table: string, over: Partial<Draft> = {}): Draft => ({ lines, type: 'table', table, ...over })
const tickets = () => db.tickets.orderBy('at').toArray()
const tick = async (n: number) => { const k = (await tickets())[n]; await tickItem(k.id, k.items[0].id) }
// "2 Soup", "-1 Soup" removed, "+1 Soup" new, "(1 Soup)" made
const shown = async () => (await tickets()).map((k) => k.items.map((i) => { const s = `${i.gone ? '-' : i.fresh ? '+' : ''}${i.qty} ${i.name}`; return i.done ? `(${s})` : s }))
const pay = (d: Draft, s: Shop = shop, now?: Date) => { const amount = priceLines(d.lines, s, d.discount).total; return payOrder(d, { method: 'cash', amount, given: amount }, s, now) }

beforeEach(async () => { await db.delete(); await db.open(); await db.items.bulkAdd([soup, beer]); await saveShop(shop) })

test('sent once, one ticket; paying later does not send it again', async () => {
  const { order } = await sendToKitchen(at('4'))
  expect(await shown()).toEqual([['2 Soup', '1 Beer']])
  await pay(draftOf(order))
  expect(await shown()).toEqual([['2 Soup', '1 Beer']])
})

test('paid first sends it, saved for later does not, and a shop without a kitchen never does', async () => {
  await holdOrder(at('1'))
  await pay(at('2'), { ...shop, kitchen: false })
  expect(await shown()).toEqual([])
  await pay(at('3'))
  expect(await shown()).toEqual([['2 Soup', '1 Beer']])
})

test('added and removed items show on the open ticket', async () => {
  const { order } = await sendToKitchen(at('4'))
  const less = await holdOrder({ ...draftOf(order), lines: setQty(order.lines, 'soup', 1) }) // told without sending again
  expect(await shown()).toEqual([['1 Soup', '-1 Soup', '1 Beer']])
  await holdOrder(draftOf(less))
  expect(await shown()).toEqual([['1 Soup', '-1 Soup', '1 Beer']])
  await sendToKitchen({ ...draftOf(less), lines: setQty(less.lines, 'soup', 3) })
  expect(await shown()).toEqual([['1 Soup', '-1 Soup', '1 Beer', '+2 Soup']])
})

test('a removal takes what is not made yet', async () => {
  const { order } = await sendToKitchen(at('4'))
  await tick(0)
  const { order: more } = await sendToKitchen({ ...draftOf(order), lines: setQty(order.lines, 'soup', 3) })
  await holdOrder({ ...draftOf(more), lines: setQty(more.lines, 'soup', 2) })
  expect(await shown()).toEqual([['(2 Soup)', '1 Beer', '-1 Soup']])
})

test('after Done, more is a second ticket with only the new things, and less is not shown', async () => {
  const { order } = await sendToKitchen(at('4'), new Date(1000))
  await finish((await tickets())[0].id)
  const { order: more } = await sendToKitchen({ ...draftOf(order), lines: setQty(order.lines, 'beer', 2) }, new Date(2000))
  expect(await shown()).toEqual([['2 Soup', '1 Beer'], ['1 Beer']])
  await holdOrder({ ...draftOf(more), lines: setQty(more.lines, 'soup', 1) })
  expect(await shown()).toEqual([['2 Soup', '1 Beer'], ['1 Beer']])
})

test('a deleted order stays on the wall, all removed', async () => {
  const { order } = await sendToKitchen(at('4'))
  await deleteOpen(order.id)
  expect(await shown()).toEqual([['-2 Soup', '-1 Beer']])
})

test('a note written later is marked new; alone it still reaches a finished kitchen', async () => {
  const { order } = await sendToKitchen(at('4', { note: 'Nut allergy' }))
  expect((await tickets())[0]).toMatchObject({ note: 'Nut allergy' })
  expect((await tickets())[0].noteFresh).toBeUndefined()
  await sendToKitchen({ ...draftOf(order), note: 'Egg allergy' })
  expect((await tickets())[0]).toMatchObject({ note: 'Egg allergy', noteFresh: true })
  await finish((await tickets())[0].id)
  await sendToKitchen({ ...draftOf(order), note: 'In a hurry' })
  expect((await tickets()).filter((k) => !k.doneAt)).toMatchObject([{ note: 'In a hurry', items: [] }])
})

test('the ticket follows the table, and the way back', async () => {
  const { order } = await sendToKitchen(at('4'))
  const undo = await moveOrder(order.id, '9')
  expect((await tickets())[0].table).toBe('9')
  await undo()
  expect((await tickets())[0].table).toBe('4')
})

test('joined tables: both tickets keep their food under the new table, undo gives it back even after cooking started', async () => {
  const a = (await sendToKitchen(at('1'), new Date(1000))).order
  const b = (await sendToKitchen(at('2', { lines: addLine([], { ...soup, price: 900 }) }), new Date(2000))).order // the price changed in between
  const undo = await joinOrders(b.id, a.id)
  expect(await shown()).toEqual([['2 Soup', '1 Beer'], ['1 Soup']])
  expect((await tickets()).map((k) => [k.table, k.token])).toEqual([['1', a.token], ['1', a.token]])
  await tick(1)
  await undo()
  expect(await shown()).toEqual([['2 Soup', '1 Beer'], ['(1 Soup)']])
  expect((await tickets()).map((k) => [k.orderId, k.table, k.token])).toEqual([[a.id, '1', a.token], [b.id, '2', b.token]])
})

test('ready when every ticket is done, for a while', async () => {
  const { order } = await sendToKitchen(at('4')), id = (await tickets())[0].id, now = Date.now()
  const ready = async (when: number) => readyOrders(await tickets(), when, [order]).has(order.id)
  expect(await ready(now)).toBe(false)
  await finish(id, now)
  expect([await ready(now), await ready(now + 16 * 60_000)]).toEqual([true, false])
  await bringBack(id)
  expect(await ready(now)).toBe(false)
})

test('waiting time turns at 5 and 10 minutes', () => {
  expect([0, 4.9, 5, 9.9, 10].map((m) => mood(age({ at: 0 }, m * 60_000)))).toEqual(['ok', 'ok', 'wait', 'wait', 'late'])
})

test('a backup keeps the tickets; one from before there were any still opens', async () => {
  await sendToKitchen(at('4'))
  const b = await makeBackup()
  await restoreBackup(readBackup(JSON.stringify(b)))
  expect(await shown()).toEqual([['2 Soup', '1 Beer']])
  const { tickets: _, ...old } = b.tables
  await restoreBackup(readBackup(JSON.stringify({ ...b, version: 5, tables: old })))
  expect(await shown()).toEqual([])
  expect(await db.orders.count()).toBe(1)
})
