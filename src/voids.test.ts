import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { makeBackup, readBackup } from './backup'
import { startCharge } from './cards'
import { db, saveShop, type Item, type Shop } from './db'
import { addLine, deleteOpen, draftOf, holdOrder, leaveOrder, payOrder, setQty } from './orders'
import { joinOrders } from './tables'
import { here } from './till'

const soup: Item = { id: 'soup', name: 'Soup', price: 800, group: 'Food', sort: 0 }, beer: Item = { id: 'beer', name: 'Beer', price: 700, group: 'Drinks', sort: 1 }
const shop: Shop = { kind: 'cafe', name: 'Corner', address: '', qr: '', taxRate: 0, paper: 80, kitchen: false, printer: 'none', cards: { account: 'ready', readers: [{ id: 'tmr_1', name: 'Counter', on: true }] } }
const saved = async () => draftOf(await holdOrder({ type: 'here', lines: addLine(addLine([], soup, [], 2), beer) }))
const voids = async () => (await db.voids.toArray()).map((v) => [v.by, v.all, v.lines.map((l) => [l.name, l.qty, l.price, l.ok])])

beforeEach(async () => { await db.delete(); await db.open(); await db.items.bulkAdd([soup, beer]); await saveShop(shop); here.by = 'maya' })

test('a deleted order leaves what was on it, who did it and who allowed it', async () => {
  await deleteOpen((await saved()).id!, undefined, () => 'sam')
  expect(await voids()).toEqual([['maya', true, [['Soup', 2, 800, 'sam'], ['Beer', 1, 700, 'sam']]]])
})
test('so does an order that is emptied and left', async () => {
  await leaveOrder({ ...await saved(), lines: [], okOff: { beer: 'sam' } })
  expect(await voids()).toEqual([['maya', true, [['Soup', 2, 800, undefined], ['Beer', 1, 700, 'sam']]]])
})
test('and what is taken off before paying, in cash or by card, once', async () => {
  const d = await saved(), less = { ...d, lines: setQty(d.lines, 'soup', 1) }
  await payOrder(less, { method: 'cash', amount: 1500, given: 1500 }, shop)
  const e = await saved()
  await startCharge({ ...e, lines: setQty(e.lines, 'beer', 0) }, shop)
  expect(await voids()).toEqual([['maya', undefined, [['Soup', 1, 800, undefined]]], ['maya', undefined, [['Beer', 1, 700, undefined]]]])
})
test('adding, joining and orders never saved leave nothing', async () => {
  const d = await saved(), e = await saved()
  await holdOrder({ ...d, lines: addLine(d.lines, beer) })
  await joinOrders(e.id!, d.id!)
  await leaveOrder({ type: 'here', lines: [] })
  expect(await voids()).toEqual([])
})
test('backups from before this can still be read', async () => {
  const b = await makeBackup()
  delete b.tables.voids; delete b.tables.charges
  expect(readBackup(JSON.stringify({ ...b, version: 12 })).tables).toMatchObject({ voids: [], charges: [] })
})
