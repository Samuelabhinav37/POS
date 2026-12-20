import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, test } from 'vitest'
import { db, type Item } from './db'
import { addLine, deleteOpen, fyOf, kitchenDelta, payOrder, sendToKitchen, setQty, type Draft } from './orders'

const chai: Item = { id: 'chai', name: 'Masala chai', price: 2000, rate: 5, group: 'Chai', sort: 0 }
const cold: Item = { id: 'cold', name: 'Cold coffee', price: 11000, rate: 5, group: 'Coffee', sort: 1, options: [{ name: 'Add', multi: true, choices: [{ name: 'Ice cream', price: 3000 }] }] }
const shop = { gst: true }
const at = (s: string) => new Date(s)

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('lines', () => {
  test('same item and picks merge, different picks split', () => {
    let l = addLine([], chai)
    l = addLine(l, chai)
    l = addLine(l, cold, ['Ice cream'])
    expect(l.map((x) => [x.name, x.qty, x.price])).toEqual([['Masala chai', 2, 2000], ['Cold coffee', 1, 14000]])
    expect(setQty(l, l[0].key, 0)).toHaveLength(1)
  })
  test('financial year turns over in April', () => {
    expect(fyOf(at('2027-03-31T12:00'))).toBe('2627')
    expect(fyOf(at('2027-04-01T12:00'))).toBe('2728')
  })
})

describe('orders in the database', () => {
  const draft = (): Draft => ({ lines: addLine(addLine([], chai), chai), type: 'counter' })

  test('tokens count up per day and restart the next day', async () => {
    const a = await payOrder(draft(), { method: 'upi', amount: 4000 }, shop, at('2026-12-20T09:00'))
    const b = await payOrder(draft(), { method: 'upi', amount: 4000 }, shop, at('2026-12-20T09:05'))
    const c = await payOrder(draft(), { method: 'upi', amount: 4000 }, shop, at('2026-12-21T09:00'))
    expect([a.order.token, b.order.token, c.order.token]).toEqual([1, 2, 1])
  })

  test('bill numbers run on across days and restart each financial year', async () => {
    const a = await payOrder(draft(), { method: 'upi', amount: 4000 }, shop, at('2027-03-31T20:00'))
    const b = await payOrder(draft(), { method: 'upi', amount: 4000 }, shop, at('2027-04-01T09:00'))
    const c = await payOrder(draft(), { method: 'upi', amount: 4000 }, shop, at('2027-04-01T09:01'))
    expect([a.order.billNo, b.order.billNo, c.order.billNo]).toEqual(['2627/1', '2728/1', '2728/2'])
  })

  test('kitchen first, then more items: second ticket only has the new ones', async () => {
    const first = await sendToKitchen(draft())
    expect(first.delta.map((l) => l.qty)).toEqual([2])
    const more = { id: first.order.id, type: 'table' as const, table: '3', lines: addLine(first.order.lines, cold) }
    const paid = await payOrder(more, { method: 'cash', amount: 15000, given: 20000 }, shop)
    expect(paid.delta.map((l) => [l.name, l.qty])).toEqual([['Cold coffee', 1]])
    expect(paid.order.token).toBe(first.order.token)
    expect(paid.order.bill?.total).toBe(15000)
  })

  test('paid orders cannot be paid or changed again', async () => {
    const p = await payOrder(draft(), { method: 'upi', amount: 4000 }, shop)
    await expect(payOrder({ ...draft(), id: p.order.id }, { method: 'upi', amount: 4000 }, shop)).rejects.toThrow('not open')
    await deleteOpen(p.order.id)
    expect(await db.orders.get(p.order.id)).toBeTruthy()
  })

  test('payment must match the bill, and cash must cover it', async () => {
    await expect(payOrder(draft(), { method: 'upi', amount: 3900 }, shop)).rejects.toThrow('does not match')
    await expect(payOrder(draft(), { method: 'cash', amount: 4000, given: 2000 }, shop)).rejects.toThrow('not enough')
    expect(await db.orders.count()).toBe(0) // failed payment leaves nothing behind
  })

  test('kitchenDelta ignores lines already sent', () => {
    expect(kitchenDelta({ lines: draft().lines, sent: { chai: 2 } })).toEqual([])
  })
})
