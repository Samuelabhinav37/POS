import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import type { Got } from '../shared/rows'
import { makeBackup } from './backup'
import { db, firstCounts, getShop, saveShop, type Item, type Shop } from './db'
import { giftLine } from './gift-cards'
import { countStock, deleteOpen, holdOrder, payOrder, receiveStock, refundOrder, type Draft } from './orders'
import { begin, nextBatch, took, takeRows } from './rows'

const soup: Item = { id: 'soup', name: 'Soup', price: 800, group: 'Food', sort: 0, stock: 9 }
const shop: Shop = { kind: 'shop', name: 'Corner', address: '', qr: '', taxRate: 0, paper: 58, kitchen: false, printer: 'bluetooth' }
const draft = (qty = 1): Draft => ({ type: 'here', lines: [{ key: 'soup', itemId: 'soup', name: 'Soup', price: 800, qty, picks: [] }] })
const cash = (d: Draft) => payOrder(d, { method: 'cash', amount: d.lines.reduce((s, l) => s + l.price * l.qty, 0), given: 99_999 }, shop)
const got = { shop: 's', key: 'k', email: 'a@b.co', orders: 0, name: 'A', bill: 0 }

// What the server keeps, without its rule for two tills
let copy: Map<string, Got>, seq: number
const push = async () => {
  for (let b; (b = await nextBatch());) {
    for (const [t, k, body] of b.rows) { copy.delete(t + k); copy.set(t + k, [t, k, body]); seq++ }
    await took(b, [], seq)
  }
}
const left = () => db.outbox.count()

beforeEach(async () => {
  copy = new Map(); seq = 0
  await db.delete(); await db.open()
  await db.items.add(soup); await firstCounts(db); await saveShop(shop)
})

test('a new device gets back everything, and counts on from the last receipt', async () => {
  await cash(draft())
  await begin({ ...got, fresh: true })
  await push()
  const { order } = await cash(draft(2))
  await refundOrder(order.id, { pick: { soup: 1 }, tip: false, method: 'cash', reason: '', restock: true })
  await cash({ type: 'here', lines: [giftLine(2000)] })
  const open = await holdOrder(draft())
  await deleteOpen((await holdOrder(draft(3))).id)
  await push()
  expect(await left()).toBe(0)
  const before = (await makeBackup()).tables

  await db.delete(); await db.open()
  await begin({ ...got, orders: 4, bill: 3, fresh: false })
  expect((await db.link.get('me'))!.filling).toBe(5)
  const rows = [...copy.values()]
  for (let i = 0; i < rows.length; i += 3) await takeRows(rows.slice(i, i + 3), i + 3, i + 3 >= rows.length)
  const { kv, ...after } = (await makeBackup()).tables, { kv: old, ...rest } = before
  const byKey = (a: object, b: object) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1)
  for (const t of Object.keys(rest)) expect(after[t].sort(byKey), t).toEqual(rest[t].sort(byKey))
  expect(kv.find((r) => r.key === 'bill')).toEqual(old.find((r) => r.key === 'bill'))
  expect(await getShop()).toEqual({ ...shop, printer: 'none', paper: 80 }) // the printer belongs to the old device
  expect((await db.link.get('me'))!.filling).toBeUndefined()
  expect((await nextBatch())?.rows ?? []).toEqual([]) // nothing of it goes back up
  expect((await cash({ ...draft(), id: open.id })).order.billNo).toBe('4')
})

test('a sale that fails leaves nothing to send; one that works leaves all of it', async () => {
  await db.outbox.clear()
  await expect(payOrder(draft(), { method: 'cash', amount: 1, given: 1 }, shop)).rejects.toThrow()
  expect(await left()).toBe(0)
  await cash(draft())
  expect((await db.outbox.toArray()).map((o) => o.t).sort()).toEqual(['moves', 'orders']) // not the item: a sale must not undo a new price
  const undo = await receiveStock([{ id: 'soup', n: 5 }])
  await push()
  await undo()
  expect((await nextBatch())!.rows.filter((r) => !r[2]).map((r) => r[0])).toEqual(['moves']) // a deletion is sent too
})

test('changed again while on its way: it goes once more', async () => {
  await db.outbox.clear()
  await db.items.update('soup', { price: 850 })
  const b = (await nextBatch())!
  await db.items.update('soup', { price: 875 })
  await took(b, [], 1)
  expect((await nextBatch())!.rows.map((r) => JSON.parse(r[2]).price)).toEqual([875])
})

test('a change made here is not lost to an older one from outside, unless the server says so', async () => {
  await push()
  await db.items.update('soup', { price: 900 })
  const theirs: Got = ['items', '"soup"', JSON.stringify({ ...soup, price: 100 })]
  await takeRows([theirs], 50, false)
  expect((await db.items.get('soup'))!.price).toBe(900)
  const b = (await nextBatch())!
  await took(b, [theirs], 51)
  expect((await db.items.get('soup'))!.price).toBe(100)
  expect(await left()).toBe(0)
})

test('settings travel one by one, the printer and paper never', async () => {
  const first = (await nextBatch())!
  expect(first.rows.filter((r) => r[0] === 'shop').map((r) => JSON.parse(r[1])).sort()).toEqual(['address', 'kind', 'kitchen', 'name', 'qr', 'taxRate'])
  await push()
  await saveShop({ ...shop, name: 'New name', tips: true, paper: 80 })
  await takeRows([['shop', '"taxRate"', '5'], ['shop', '"name"', '"Theirs"']], 60, false)
  expect(await getShop()).toMatchObject({ name: 'New name', taxRate: 5, tips: true, paper: 80 })
  expect((await nextBatch())!.rows.filter((r) => r[0] === 'shop').map((r) => [r[1], r[2]]).sort()).toEqual([['"name"', '"New name"'], ['"tips"', 'true']])
})

test('signing in again at the same shop sends only what changed meanwhile', async () => {
  await begin({ ...got, fresh: true })
  await push()
  await db.link.update('me', { email: undefined })
  await cash(draft())
  await begin({ ...got, fresh: false })
  expect(await db.orders.count()).toBe(1)
  expect((await nextBatch())!.rows.map((r) => r[0]).sort()).toEqual(['moves', 'orders'])
})
