import { expect, test } from 'vitest'
import { clean, faultOf, placesOf } from '../shared/fault'
import { isOrdinary } from './faults'
import { Refused } from './link'

test('what was sold and to whom never goes along', () => {
  expect(clean(`SyntaxError: Unexpected token 'M', "{"name":"Maria","total":1250}" is not valid JSON`)).toBe('SyntaxError: Unexpected token … is not valid JSON')
  expect(clean("TypeError: Cannot use 'in' operator to search for 'a' in Maria Lopez")).not.toMatch(/Maria|Lopez/)
  expect(clean("TypeError: Cannot create property 'x' on string 'Maria'")).not.toContain('Maria')
  expect(clean('Error: sent to maria@example.com, $12.50, order 1234567')).toBe('Error: sent to … $#, order #')
  expect(clean('Error: see https://example.com/x')).toBe('Error: see …')
  expect(clean('Error: a\nb')).toBe('Error: a b')
})
test('what the code was doing stays', () => {
  expect(clean("TypeError: Cannot read properties of undefined (reading 'total')")).toBe("TypeError: Cannot read properties of undefined (reading 'total')")
  expect(clean('Error: stripe 500 api_error')).toBe('Error: stripe 500 api_error')
})
test('only places are taken from a stack', () => {
  const stack = "Error: Maria\n    at pay (https://shop.test/assets/index-Ab_1.js:1:2345)\n    at https://shop.test/assets/index-Ab_1.js:2:9\n"
  expect(placesOf(stack)).toEqual(['index-Ab_1.js:1:2345', 'index-Ab_1.js:2:9'])
  expect(faultOf('gone')).toEqual({ text: 'Error: gone', at: [] })
  expect(faultOf(undefined).text).toBe('Error: undefined')
})
test('no internet, a camera that is not allowed and a no from the server are not faults', () => {
  for (const e of [new TypeError('Failed to fetch'), new TypeError('Load failed'), new DOMException('', 'TimeoutError'), new DOMException('', 'NotAllowedError'), new Refused(409), 'ResizeObserver loop completed']) expect(isOrdinary(e)).toBe(typeof e !== 'string')
  expect(isOrdinary({ message: 'ResizeObserver loop completed' })).toBe(true)
  for (const e of [new TypeError('x is not a function'), new DOMException('', 'QuotaExceededError'), undefined, new Error('no room')]) expect(isOrdinary(e)).toBe(false)
})
