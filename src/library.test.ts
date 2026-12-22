import { expect, test } from 'vitest'
import { ALLERGENS, fromLibrary, LIBRARY, SETS } from './library'
import { choicesText, parseChoices, starterMenu, toStock } from './menu'

test('every ready-made item is complete and sane', () => {
  for (const r of LIBRARY) {
    expect(r.price, r.name).toBeGreaterThan(0)
    if (!r.ingredients) expect(fromLibrary(r), r.name).toMatchObject({ allergens: undefined, typical: undefined }) // never looks like "no allergens"
    expect((r.choices ?? []).every((c) => SETS[c]), r.name).toBe(true)
    expect((r.allergens ?? []).every((a) => ALLERGENS.includes(a)), r.name).toBe(true)
    if (r.cal !== undefined) expect(r.cal, r.name).toBeLessThan(1000)
    const names = fromLibrary(r).options?.flatMap((o) => o.choices.map((c) => c.name)) ?? []
    expect(new Set(names).size, r.name).toBe(names.length) // picks are stored by name
  }
  expect(LIBRARY.find((r) => r.name === 'French fries')!.cal).toBeGreaterThan(200) // one portion, not one fry
})
test('about 300 ready-made items', () => expect(LIBRARY.length).toBeGreaterThan(290))
test('the usual choice exists and is free, so leaving it off the ticket never hides a price', () => {
  for (const o of Object.values(SETS)) if (o.usual) expect(o.choices.find((c) => c.name === o.usual), o.name).toMatchObject({ price: 0 })
})
test('sample menus have unique ids for every kind of shop', () => {
  for (const k of ['cafe', 'restaurant', 'shop', 'salon'] as const) {
    const m = starterMenu(k)
    expect(new Set(m.map((i) => i.id)).size).toBe(m.length)
  }
})
test('choices survive a round trip through the text line', () => {
  expect(choicesText(SETS.Size)).toBe('Small, Regular, Large +0.80')
  for (const o of Object.values(SETS)) expect(parseChoices(choicesText(o))).toEqual(o.choices)
  expect(parseChoices(' Cheese , Bacon + $1.5,, ')).toEqual([{ name: 'Cheese', price: 0 }, { name: 'Bacon', price: 150 }])
})
test('typed stock', () => expect(['', '12', '-1', '1.5', 'x'].map(toStock)).toEqual([undefined, 12, -1, null, null]))
