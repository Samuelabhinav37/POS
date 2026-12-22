import { expect, test } from 'vitest'
import { fitGrid, PAGER } from './grid'

test('phone: two columns and pages', () => {
  const g = fitGrid(358, 480, 12, 12)
  expect([g.cols, g.per, g.pages]).toEqual([2, 6, 2])
})
test('computer: everything on one page, no pager', () => {
  expect(fitGrid(760, 760, 24, 16)).toMatchObject({ cols: 4, pages: 1 })
})
test('rows never spill out of the room, and every item has a page', () => {
  for (let h = 180; h < 1200; h += 37) for (let n = 0; n < 80; n += 7) {
    const g = fitGrid(700, h, n, 16), rows = g.per / g.cols
    expect(rows * g.tile + 16 * (rows - 1)).toBeLessThanOrEqual(h - (g.pages > 1 ? PAGER : 0) + 0.01)
    expect(g.per * g.pages).toBeGreaterThanOrEqual(n)
  }
})
