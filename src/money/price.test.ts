import { describe, expect, test } from 'vitest'
import { priceCart, type Cart } from './price'
import golden from './golden.json'

describe('golden carts (expected values from scripts/golden.py, a separate exact-fraction implementation)', () => {
  test.each(golden.map((c) => [c.name, c] as const))('%s', (_, c) => {
    const { expect: want, name, ...cart } = c
    expect(priceCart(cart as Cart)).toEqual(want)
  })
})

describe('hand-checked', () => {
  test('round 6 order: 2 chai, 2 samosa, 1 cold coffee at 5% inclusive', () => {
    const r = priceCart({ lines: [{ price: 2000, qty: 2000, rate: 5 }, { price: 2500, qty: 2000, rate: 5 }, { price: 11000, qty: 1000, rate: 5 }] })
    // 4000/1.05 = 3809.52 -> 3810; 5000/1.05 = 4761.90 -> 4762; 11000/1.05 = 10476.19 -> 10476
    expect(r.lines.map((l) => [l.taxable, l.cgst, l.sgst])).toEqual([[3810, 95, 95], [4762, 119, 119], [10476, 262, 262]])
    expect([r.taxable, r.tax, r.roundOff, r.total]).toEqual([19048, 952, 0, 20000])
  })
  test('exclusive 18% on ₹100 is ₹118', () => {
    expect(priceCart({ inclusive: false, lines: [{ price: 10000, qty: 1000, rate: 18 }] }).total).toBe(11800)
  })
  test('half kg at ₹60.50 rounds ₹30.25 down to ₹30', () => {
    const r = priceCart({ lines: [{ price: 6050, qty: 500, rate: 0 }] })
    expect([r.roundOff, r.total]).toEqual([-25, 3000])
  })
  test('50 paise rounds up', () => {
    expect(priceCart({ gst: false, lines: [{ price: 1050, qty: 1000, rate: 5 }] }).total).toBe(1100)
  })
  test('odd tax paisa goes to CGST', () => {
    const l = priceCart({ inclusive: false, lines: [{ price: 100, qty: 1000, rate: 5 }] }).lines[0]
    expect([l.cgst, l.sgst]).toEqual([3, 2])
  })
  test('bill discount shares add up exactly', () => {
    const r = priceCart({ gst: false, roundOff: false, billDiscount: 100, lines: [1, 1, 1].map(() => ({ price: 1000, qty: 1000, rate: 0 })) })
    // 33.33 each: floors 33, the spare paisa goes to the first line on a tie
    expect(r.lines.map((l) => l.net)).toEqual([966, 967, 967])
    expect(r.total).toBe(2900)
  })
  test('rejects bad input', () => {
    expect(() => priceCart({ lines: [{ price: 10.5, qty: 1000, rate: 5 }] })).toThrow(RangeError)
    expect(() => priceCart({ lines: [{ price: 100, qty: 0, rate: 5 }] })).toThrow(RangeError)
    expect(() => priceCart({ lines: [{ price: 100, qty: 1000, rate: 5, discount: 101 }] })).toThrow(RangeError)
    expect(() => priceCart({ billDiscount: 200, lines: [{ price: 100, qty: 1000, rate: 5 }] })).toThrow(RangeError)
  })
})
