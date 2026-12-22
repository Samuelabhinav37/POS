import { expect, test } from 'vitest'
import { money, quickCash, toCents, toRate, validQr } from './menu'

test('money always shows cents', () => {
  expect([money(450), money(123450), money(-500)]).toEqual(['$4.50', '$1,234.50', '-$5.00'])
})
test('typed amounts, including a half typed one', () => {
  expect(['28.35', '30', '30.', '0.07', '', '1.234', '-5', 'abc'].map(toCents)).toEqual([2835, 3000, 3000, 7, null, null, null, null])
})
test('tax rate: up to 4 decimals, zero is allowed, empty is not', () => {
  expect(['8.875', '0', '10.25', '', '8.87555', '8%', '100'].map(toRate)).toEqual([8.875, 0, 10.25, null, null, null, null])
})
test('quick cash starts at exact and never goes below the total', () => {
  expect(quickCash(2835)).toEqual([2835, 3000, 4000, 5000])
  expect(quickCash(500)).toEqual([500, 1000, 2000, 5000])
  expect(quickCash(13210)).toEqual([13210, 13500, 14000, 15000])
})
test('payment link must be a web link', () => {
  expect(['https://venmo.com/u/corner', 'http://venmo.com/x', 'javascript:alert(1)', 'corner'].map(validQr)).toEqual([true, false, false, false])
})
