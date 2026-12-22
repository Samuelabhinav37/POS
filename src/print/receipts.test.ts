import { describe, expect, test } from 'vitest'
import type { Order, Shop } from '../db'
import { priceLines } from '../orders'
import { billRows, dayCsv, dayStats, kitchenRows, rowsToText } from './receipts'

const shop: Shop = { kind: 'cafe', name: 'Corner Cafe', address: '12 Main St, New York', qr: '', taxRate: 8.875, paper: 80, kitchen: true, printer: 'none' }
const lines = [
  { key: 'flat', itemId: 'flat', name: 'Flat white', price: 450, qty: 2, picks: [] },
  { key: 'latte|Large', itemId: 'latte', name: 'Iced latte', price: 580, qty: 1, picks: ['Large'] },
  { key: 'beans', itemId: 'beans', name: 'Bag of beans', price: 350, qty: 1, taxFree: true, picks: [] },
]
// 18.30 before tax; 8.875% of the 14.80 that is taxed = 1.31
const paid = (over: Partial<Order> = {}): Order => ({
  id: 'a', day: '2026-12-20', token: 14, type: 'here', lines, sent: {}, status: 'paid', createdAt: 0,
  paidAt: new Date('2026-12-20T09:41').getTime(), billNo: '142', payments: [{ method: 'cash', amount: 1961, given: 2000 }],
  bill: priceLines(lines, shop), ...over,
})

describe('receipt', () => {
  test('subtotal, tax on taxed items only, total and change', () => {
    const text = rowsToText(billRows(paid(), shop))
    for (const row of ['Receipt 142', 'Order 14  Here', '2 Flat white  9.00', '   Large', 'Subtotal  18.30', 'Tax 8.875%  1.31', 'Total  $19.61', 'Cash  20.00', 'Change  0.39']) expect(text).toContain(row)
    expect(text).toContain('Dec 20, 2026')
  })
  test('no sales tax: no subtotal or tax rows', () => {
    const text = rowsToText(billRows(paid({ bill: priceLines(lines, { taxRate: 0 }) }), shop))
    expect(text).not.toMatch(/Tax|Subtotal/)
    expect(text).toContain('Total  $18.30')
  })
  test('a shop or salon has no Here or To go', () => {
    expect(rowsToText(billRows(paid(), { ...shop, kind: 'shop' }))).not.toContain('Here')
  })
  test('refuses an unpaid order', () => {
    expect(() => billRows(paid({ bill: undefined }), shop)).toThrow()
  })
})

test('kitchen ticket has the order number and no prices', () => {
  const text = rowsToText(kitchenRows({ token: 21, type: 'table', table: '3' }, lines))
  for (const row of ['21', 'Table 3', '2 x Flat white']) expect(text).toContain(row)
  expect(text).not.toContain('$')
})

test('day stats and CSV', () => {
  const orders = [paid(), paid({ id: 'b', billNo: '143', payments: [{ method: 'qr', amount: 1961 }] })]
  const s = dayStats(orders)
  expect([s.total, s.orders, s.qr, s.cash]).toEqual([3922, 2, 1961, 1961])
  expect(s.top[0]).toEqual(['Flat white', 4])
  const csv = dayCsv(orders).split('\r\n')
  expect(csv).toHaveLength(3)
  expect(csv[1]).toMatch(/^142,.*,0,18\.3,1\.31,19\.61,0,CASH$/)
})

test('a formula typed as a name stays text in the CSV', () => {
  const evil = paid({ billNo: '=1+1' })
  expect(dayCsv([evil]).split('\r\n')[1]).toMatch(/^'=1\+1,/)
})
