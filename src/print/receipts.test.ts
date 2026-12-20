import { describe, expect, test } from 'vitest'
import type { Order, Shop } from '../db'
import { priceLines } from '../orders'
import { billRows, dayCsv, dayStats, kitchenRows, rowsToText } from './receipts'

const shop: Shop = { name: 'Sharma Chai Point', address: 'MG Road, Pune', upi: 'sharma@okaxis', gstin: '27ABCDE1234F1Z5', gst: true, lang: 'en', paper: 58, kitchen: true, printer: 'none' }
const lines = [
  { key: 'chai', itemId: 'chai', name: 'Masala chai', price: 2000, qty: 2, rate: 5, picks: [] },
  { key: 'cold|Ice cream', itemId: 'cold', name: 'Cold coffee', price: 14000, qty: 1, rate: 5, picks: ['Ice cream'] },
]
const paid = (over: Partial<Order> = {}): Order => ({
  id: 'a', day: '2026-12-20', token: 14, type: 'counter', lines, sent: {}, status: 'paid', createdAt: 0,
  paidAt: new Date('2026-12-20T09:41').getTime(), billNo: '2627/142', payments: [{ method: 'cash', amount: 18000, given: 20000 }],
  bill: priceLines(lines, shop), ...over,
})

describe('bill', () => {
  test('GST shop: tax invoice with GSTIN, CGST and SGST, cash change', () => {
    const text = rowsToText(billRows(paid(), shop))
    expect(text).toContain('TAX INVOICE')
    expect(text).toContain('GSTIN 27ABCDE1234F1Z5')
    expect(text).toContain('Bill 2627/142')
    expect(text).toContain('CGST 2.5%')
    expect(text).toContain('TOTAL  ₹180')
    expect(text).toContain('Give back  20')
    expect(text).toContain('   Ice cream')
  })
  test('no GST: no tax lines; bill of supply only when the shop has a GSTIN', () => {
    const noGst = { ...shop, gst: false }
    expect(rowsToText(billRows(paid({ bill: priceLines(lines, noGst) }), noGst))).toContain('BILL OF SUPPLY')
    const plain = rowsToText(billRows(paid({ bill: priceLines(lines, noGst) }), { ...noGst, gstin: '' }))
    expect(plain).not.toMatch(/CGST|BILL OF SUPPLY|TAX INVOICE|GSTIN/)
  })
  test('refuses an unpaid order', () => {
    expect(() => billRows(paid({ bill: undefined }), shop)).toThrow()
  })
})

test('kitchen ticket has the token and no prices', () => {
  const text = rowsToText(kitchenRows({ token: 21, type: 'table', table: '3' }, lines))
  expect(text).toContain('21')
  expect(text).toContain('Table 3')
  expect(text).toContain('2 x Masala chai')
  expect(text).not.toContain('₹')
})

test('day stats and CSV', () => {
  const orders = [paid(), paid({ id: 'b', billNo: '2627/143', payments: [{ method: 'upi', amount: 18000 }] })]
  const s = dayStats(orders)
  expect([s.total, s.orders, s.upi, s.cash]).toEqual([36000, 2, 18000, 18000])
  expect(s.top[0]).toEqual(['Masala chai', 4])
  const csv = dayCsv(orders).split('\r\n')
  expect(csv).toHaveLength(3)
  expect(csv[1]).toContain('2627/142')
  expect(csv[1]).toContain('180,CASH')
})
