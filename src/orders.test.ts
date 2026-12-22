import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, test } from 'vitest'
import { Dexie } from 'dexie'
import { db, type Item } from './db'
import { addLine, deleteOpen, holdOrder, kitchenDelta, payOrder, sendToKitchen, setQty, type Draft } from './orders'

const muffin: Item = { id: 'muffin', name: 'Muffin', price: 320, group: 'Bakery', sort: 0 }
const latte: Item = { id: 'latte', name: 'Iced latte', price: 500, group: 'Coffee', sort: 1, options: [{ name: 'Size', choices: [{ name: 'Large', price: 80 }] }] }
const shop = { taxRate: 8.875 }
const at = (s: string) => new Date(s)

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('lines', () => {
  test('same item and picks merge, different picks split', () => {
    let l = addLine([], muffin)
    l = addLine(l, muffin)
    l = addLine(l, latte, ['Large'])
    expect(l.map((x) => [x.name, x.qty, x.price])).toEqual([['Muffin', 2, 320], ['Iced latte', 1, 580]])
    expect(setQty(l, l[0].key, 0)).toHaveLength(1)
  })
})

test('picks follow the order the item is made in, however they were tapped', () => {
  const item: Item = { ...latte, options: [{ name: 'Size', choices: [{ name: 'Large', price: 80 }] }, { name: 'Milk', choices: [{ name: 'Oat', price: 0 }] }] }
  const l = addLine(addLine([], item, ['Oat', 'Large']), item, ['Large', 'Oat'])
  expect(l).toHaveLength(1)
  expect(l[0].picks).toEqual(['Large', 'Oat'])
})

describe('orders in the database', () => {
  const draft = (): Draft => ({ lines: addLine(addLine([], muffin), muffin), type: 'here' })

  test('order numbers count up per day and restart the next day', async () => {
    const a = await payOrder(draft(), { method: 'qr', amount: 697 }, shop, at('2026-12-20T09:00'))
    const b = await payOrder(draft(), { method: 'qr', amount: 697 }, shop, at('2026-12-20T09:05'))
    const c = await payOrder(draft(), { method: 'qr', amount: 697 }, shop, at('2026-12-21T09:00'))
    expect([a.order.token, b.order.token, c.order.token]).toEqual([1, 2, 1])
  })

  test('saved for later: kept under its number, the kitchen still gets everything', async () => {
    const held = await holdOrder(draft())
    expect([held.status, held.token]).toEqual(['open', 1])
    const sent = await sendToKitchen({ id: held.id, lines: held.lines, type: held.type })
    expect(sent.delta.map((l) => l.qty)).toEqual([2])
    expect(await db.orders.count()).toBe(1)
  })

  test('receipt numbers run on across days and years', async () => {
    const a = await payOrder(draft(), { method: 'qr', amount: 697 }, shop, at('2026-12-31T20:00'))
    const b = await payOrder(draft(), { method: 'qr', amount: 697 }, shop, at('2027-01-01T09:00'))
    expect([a.order.billNo, b.order.billNo]).toEqual(['1', '2'])
  })

  test('kitchen first, then more items: second ticket only has the new ones', async () => {
    const first = await sendToKitchen(draft())
    expect(first.delta.map((l) => l.qty)).toEqual([2])
    const more = { id: first.order.id, type: 'table' as const, table: '3', lines: addLine(first.order.lines, latte) }
    const paid = await payOrder(more, { method: 'cash', amount: 1241, given: 2000 }, shop)
    expect(paid.delta.map((l) => [l.name, l.qty])).toEqual([['Iced latte', 1]])
    expect(paid.order.token).toBe(first.order.token)
    expect(paid.order.bill?.total).toBe(1241) // 11.40 + 8.875%
  })

  test('paid orders cannot be paid or changed again', async () => {
    const p = await payOrder(draft(), { method: 'qr', amount: 697 }, shop)
    await expect(payOrder({ ...draft(), id: p.order.id }, { method: 'qr', amount: 697 }, shop)).rejects.toThrow('not open')
    await deleteOpen(p.order.id)
    expect(await db.orders.get(p.order.id)).toBeTruthy()
  })

  test('payment must match the bill, and cash must cover it', async () => {
    await expect(payOrder(draft(), { method: 'qr', amount: 640 }, shop)).rejects.toThrow('does not match')
    await expect(payOrder(draft(), { method: 'cash', amount: 697, given: 500 }, shop)).rejects.toThrow('not enough')
    expect(await db.orders.count()).toBe(0) // failed payment leaves nothing behind
  })

  test('kitchenDelta ignores lines already sent', () => {
    expect(kitchenDelta({ lines: draft().lines, sent: { muffin: 2 } })).toEqual([])
  })
})

test('rupee data from version 1 is cleared, not read as dollars', async () => {
  await db.delete()
  const old = new Dexie('pos')
  old.version(1).stores({ items: 'id, sort', orders: 'id, day, status, billNo', closes: 'day', kv: 'key' })
  await old.table('items').add({ id: 'chai', name: 'Masala chai', price: 2000, sort: 0 })
  await old.table('kv').add({ key: 'shop', value: { gst: true } })
  old.close()
  await db.open()
  expect([await db.items.count(), await db.kv.count()]).toEqual([0, 0])
})
