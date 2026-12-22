import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { db, type Item, type Order, type Shop } from './db'
import { addCash, addLine, emptyDraft, payOrder, priceLines, refundOrder } from './orders'
import { canDrop, cleanRecovery, matches, newRecovery, peopleOf, personName, putPerson, scramble, soldBy, usesPins, withPin } from './people'
import { dayCsv } from './print/receipts'

const tea: Item = { id: 'tea', name: 'Tea', price: 500, group: 'Drinks', sort: 0 }
const rate = { taxRate: 10 }
beforeEach(async () => { await db.delete(); await db.open(); await db.items.add(tea) })
const sell = async (qty: number, by?: string, ok?: string): Promise<Order> => {
  const d = { ...emptyDraft(), lines: addLine([], tea, [], qty), ...(ok && { discount: { kind: '%' as const, value: 10, ok } }) }
  const amount = priceLines(d.lines, rate, d.discount).total
  return (await payOrder(d, { method: 'qr', amount }, rate, undefined, undefined, by)).order
}

test('a shop without people has one owner and no PINs', () => {
  expect(peopleOf({})).toEqual([{ id: 'me', name: 'Me', role: 'owner' }])
  expect(usesPins(peopleOf({}))).toBe(false)
})

test('the first person stays owner when the list changes', () => {
  const old = { staff: [{ id: 'a', name: 'Ana' }, { id: 'b', name: 'Ben' }] } // saved before there were roles
  expect(peopleOf(old).map((p) => p.role)).toEqual(['owner', 'staff'])
  const staff = putPerson(old, { id: 'c', name: 'Cy', role: 'staff', pin: 'x' })
  expect(staff.map((p) => p.role)).toEqual(['owner', 'staff', 'staff'])
  expect(personName({ staff: putPerson({ staff }, { id: 'c', gone: true }) }, 'c')).toBe('Cy') // still named on old sales
})

test('PINs count from two people on, one of them an owner; the last owner stays', () => {
  const of = (...p: [string, 'owner' | 'staff', string?][]): Pick<Shop, 'staff'> => ({ staff: p.map(([id, role, pin]) => ({ id, name: id, role, pin })) })
  const on = (...p: Parameters<typeof of>) => usesPins(peopleOf(of(...p)))
  expect(on(['a', 'owner', 'x'])).toBe(false)
  expect(on(['a', 'owner'], ['b', 'staff', 'x'], ['c', 'staff', 'x'])).toBe(false) // nobody could let them in
  expect(on(['a', 'owner', 'x'], ['b', 'staff', 'x'])).toBe(true)
  const team = peopleOf(of(['a', 'owner', 'x'], ['b', 'staff', 'x'], ['c', 'owner']))
  expect(team.map((p) => canDrop(team, p))).toEqual([false, true, true]) // c has no PIN, so a may not go
})

test('PINs and recovery codes are kept scrambled', async () => {
  const kept = await scramble('1234')
  expect(kept).not.toContain('1234')
  expect(await scramble('1234')).not.toBe(kept)
  expect([await matches('1234', kept), await matches('1235', kept), await matches('1234', undefined), await matches('', 'broken')]).toEqual([true, false, false, false])
  const team = [{ id: 'a', name: 'A', pin: await scramble('1111') }, { id: 'b', name: 'B', pin: kept }, { id: 'c', name: 'C' }]
  expect((await withPin(team, '1234'))?.id).toBe('b')
  expect(await withPin(team, '9999')).toBeUndefined()
  const code = newRecovery()
  expect(code).toMatch(/^[2-9A-HJ-NP-Z]{8}$/)
  expect(cleanRecovery(` ${code.slice(0, 4).toLowerCase()} ${code.slice(4)} `)).toBe(code)
})

test('sales, refunds, discounts and cash keep who did it and who allowed it', async () => {
  await sell(1)
  const o = await sell(2, 'b', 'a')
  expect([o.by, o.discount?.ok]).toEqual(['b', 'a'])
  await sell(3, 'c')
  await refundOrder(o.id, { pick: { [o.lines[0].key]: 1 }, tip: false, method: 'cash', reason: '', restock: false, by: 'c', ok: 'a' })
  const paid = await db.orders.toArray(), refunds = await db.refunds.toArray()
  expect(refunds[0]).toMatchObject({ by: 'c', ok: 'a', soldBy: 'b' })
  const by = soldBy(paid, refunds) // the refund comes off b, who sold it
  expect(Object.fromEntries(by)).toEqual({ '': 550, b: 495, c: 1650 })
  await addCash(-500, 'Milk', undefined, { by: 'b', ok: 'a' })
  expect((await db.cash.toArray())[0]).toMatchObject({ amount: -500, by: 'b', ok: 'a' })
  const csv = dayCsv(paid, refunds, (id) => ({ a: 'Ana', b: 'Ben', c: 'Cy' })[id ?? '']).split('\r\n')
  expect(csv[0]).toMatch(/,Person,Approved by$/)
  expect(csv.some((l) => l.endsWith(',QR,Ben,Ana'))).toBe(true)
  expect(csv.at(-1)).toMatch(/,CASH,Cy,Ana$/)
  expect(dayCsv(paid.filter((x) => !x.by))).not.toContain('Person')
})
