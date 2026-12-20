import { describe, expect, test } from 'vitest'
import { IN, US, priceCart, type Cart } from './price'
import golden from './golden.json'

describe('golden carts (expected values from golden.py, a separate exact-fraction implementation)', () => {
  test.each(golden.map((c) => [c.name, c] as const))('%s', (_, c) => {
    const { expect: want, name, ...cart } = c
    expect(priceCart(cart as Cart)).toEqual(want)
  })
})

const one = (price: number, rate: number, qty = 1000) => ({ price, qty, rate })

describe('US: tax on top, rounded once per rate', () => {
  test('round 13 order: $26.00 at 8% is $28.08', () => {
    const r = priceCart({ policy: US, lines: [one(450, 8, 2000), one(420, 8), one(500, 8), one(380, 8), one(400, 8)] })
    expect([r.taxable, r.tax, r.total]).toEqual([2600, 208, 2808])
    expect(r.lines.reduce((s, l) => s + l.tax, 0)).toBe(208) // line shares add up for refunds
  })
  test('NYC 8.875% on $26.00 is $2.31 tax', () => {
    expect(priceCart({ policy: US, lines: [one(2600, 8.875)] }).tax).toBe(231)
  })
  test('two 10¢ items at 7%: 1¢ on the bill, not 2¢ from rounding each line', () => {
    expect(priceCart({ policy: US, lines: [one(10, 7), one(10, 7)] }).tax).toBe(1)
    expect(priceCart({ policy: { ...US, perLine: true }, lines: [one(10, 7), one(10, 7)] }).tax).toBe(2)
  })
  test('mixed rates keep separate totals, untaxed lines skipped', () => {
    const r = priceCart({ policy: US, lines: [one(1000, 10.25), one(500, 0), one(2000, 6.625)] })
    expect(r.rates.map((x) => [x.rate, x.taxable, x.tax])).toEqual([[6.625, 2000, 133], [10.25, 1000, 103]])
    expect([r.rounding, r.total]).toEqual([0, 3736])
  })
  test('no parts and no cash rounding', () => {
    const r = priceCart({ policy: US, lines: [one(333, 8)] })
    expect([r.rates[0].parts, r.rounding, r.total]).toEqual([[], 0, 360])
  })
})

describe('India: tax inside the price, per line, CGST and SGST', () => {
  test('round 6 order: 2 chai, 2 samosa, 1 cold coffee at 5% inclusive', () => {
    const r = priceCart({ policy: IN, lines: [one(2000, 5, 2000), one(2500, 5, 2000), one(11000, 5)] })
    expect(r.lines.map((l) => [l.taxable, l.tax])).toEqual([[3810, 190], [4762, 238], [10476, 524]])
    expect(r.rates[0].parts).toEqual([476, 476])
    expect([r.taxable, r.tax, r.rounding, r.total]).toEqual([19048, 952, 0, 20000])
  })
  test('half kg at ₹60.50 rounds ₹30.25 down to ₹30', () => {
    const r = priceCart({ policy: IN, lines: [one(6050, 0, 500)] })
    expect([r.rounding, r.total]).toEqual([-25, 3000])
  })
  test('odd tax paisa goes to CGST', () => {
    expect(priceCart({ policy: { ...IN, inclusive: false }, lines: [one(100, 5)] }).rates[0].parts).toEqual([3, 2])
  })
})

describe('shared rules', () => {
  test('bill discount shares add up exactly', () => {
    const r = priceCart({ policy: US, billDiscount: 100, lines: [one(1000, 0), one(1000, 0), one(1000, 0)] })
    expect(r.lines.map((l) => l.net)).toEqual([966, 967, 967])
    expect(r.total).toBe(2900)
  })
  test('tax off charges no tax', () => {
    expect(priceCart({ policy: US, taxOff: true, lines: [one(1000, 8)] }).total).toBe(1000)
  })
  test('rejects bad input', () => {
    expect(() => priceCart({ policy: US, lines: [one(10.5, 8)] })).toThrow(RangeError)
    expect(() => priceCart({ policy: US, lines: [one(100, 8, 0)] })).toThrow(RangeError)
    expect(() => priceCart({ policy: US, lines: [one(100, 8.00001)] })).toThrow(RangeError)
    expect(() => priceCart({ policy: US, lines: [{ ...one(100, 8), discount: 101 }] })).toThrow(RangeError)
    expect(() => priceCart({ policy: US, billDiscount: 200, lines: [one(100, 8)] })).toThrow(RangeError)
  })
})
