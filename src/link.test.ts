import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { apply, diff, mend, type Mark, type Row, type ToRoom } from '../shared/ticket'
import { makeBackup, readBackup, restoreBackup } from './backup'
import { db, saveShop, type Item, type Shop, type Ticket } from './db'
import { bringBack, finish, tickItem } from './kitchen'
import { bodyOf, receive, toSend, waiting } from './link'
import { addLine, deleteOpen, draftOf, holdOrder, sendToKitchen } from './orders'

const soup: Item = { id: 'soup', name: 'Soup', price: 800, group: 'Food', sort: 0 }
const beer: Item = { id: 'beer', name: 'Beer', price: 500, group: 'Drinks', sort: 1 }
const shop: Shop = { kind: 'restaurant', name: 'Corner', address: '', qr: '', taxRate: 0, paper: 80, kitchen: true, printer: 'none' }
const none: Mark = { done: {} }
const kitchen = { id: 'k', role: 'kitchen', on: true, have: 0 } as const
const pair = (role: 'till' | 'kitchen' = 'till') => db.link.put({ id: 'me', role, shop: 's', key: 'secret', seq: 0, devices: [{ id: 't', role: 'till', on: true, have: 0 }, kitchen], on: true })
const card = (over: Partial<Ticket> = {}): Ticket => ({ id: 'a', orderId: '', token: 1, type: 'here', at: Date.now(), items: [{ id: '1', key: '1', name: 'Soup', picks: [], qty: 1 }, { id: '2', key: '2', name: 'Beer', picks: [], qty: 1 }], ...over })
const row = (k: Ticket, mark: Mark = none, seq = 1, n?: number): Row => ({ t: 'row', id: k.id, seq, b: seq, body: bodyOf(k), mark, n })
const only = async () => (await db.tickets.toArray())[0]

beforeEach(async () => { await db.delete(); await db.open(); await db.items.bulkAdd([soup, beer]); await saveShop(shop) })

test('done while the till adds something: the ticket opens again with the rest ticked', () => {
  const k = card(), seen = diff({ ...k, doneAt: 5 }, none)!
  expect(apply(k, mend(none, seen)).doneAt).toBe(5)
  const more = card({ items: [...k.items, { id: '3', key: '3', name: 'Pie', picks: [], qty: 1 }] })
  const now = apply(more, mend(none, seen))
  expect(now.doneAt).toBeUndefined()
  expect(now.items.map((i) => !!i.done)).toEqual([true, true, false])
  expect(apply({ ...k, note: 'No salt' }, mend(none, seen)).doneAt).toBeUndefined()
})

test('undo and untick travel; finishing covers what was unticked before', () => {
  let m = mend(none, { done: { 1: true } })
  m = mend(m, diff({ ...card(), doneAt: 5 }, m)!)
  expect(apply(card(), m).doneAt).toBe(5)
  m = mend(m, { end: null })
  expect(apply(card(), m)).toMatchObject({ doneAt: undefined, items: [{ done: undefined }, { done: undefined }] })
  expect(diff(apply(card(), m), m)).toBeUndefined()
})

test('nothing is sent before a screen is connected, and never a price or a payment', async () => {
  await sendToKitchen({ lines: addLine(addLine([], soup, ['No salt'], 2), beer), type: 'table', table: '4', note: 'Birthday' })
  expect(await toSend(new Map())).toEqual([])
  await pair()
  const [m] = await toSend(new Map()) as [Extract<ToRoom, { t: 'put' }>]
  expect(Object.keys(JSON.parse(m.body)).sort()).toEqual(['at', 'items', 'note', 'table', 'token', 'type'])
  const { at, items, ...rest } = JSON.parse(m.body) as { at: number; items: { id: string }[] } // a time or an id may have the digits of a price in it
  for (const i of items) expect(['fresh', 'gone', 'id', 'name', 'picks', 'qty']).toEqual(expect.arrayContaining(Object.keys(i)))
  expect(JSON.stringify([rest, items.map(({ id, ...i }) => i)])).not.toMatch(/price|800|500|orderId|Corner/)
})

test('the till sends a change once, and again after the connection was lost', async () => {
  await pair()
  const { order } = await sendToKitchen({ lines: addLine([], soup), type: 'here' })
  const flying = new Map<string, string>()
  expect(await toSend(flying)).toMatchObject([{ t: 'put' }])
  expect(await toSend(flying)).toEqual([])
  expect(await toSend(new Map())).toHaveLength(1)
  await receive(row(await only()))
  expect(await toSend(new Map())).toEqual([])
  await holdOrder({ ...draftOf(order), type: 'togo' })
  expect(await toSend(flying)).toMatchObject([{ t: 'put' }])
  await deleteOpen(order.id)
  expect(JSON.parse((await toSend(flying) as { body: string }[])[0].body).items).toMatchObject([{ gone: true }])
  await db.tickets.clear()
  expect(await toSend(flying)).toMatchObject([{ t: 'drop' }])
})

test('an answer lost with the connection does not lose the undo', async () => {
  await pair('kitchen')
  const k = card()
  await receive(row(k))
  await finish('a', 5)
  const [done] = await toSend(new Map()) as Extract<ToRoom, { t: 'mark' }>[] // the room gets it, we never hear back
  const mark = mend(none, done.patch)
  await bringBack('a')
  await receive({ ...row(k, mark, 2), b: 1 }) // back again: the room still says done
  expect((await only()).doneAt).toBeUndefined()
  const out = (await db.synced.get('a'))!.out
  const undo = await toSend(new Map()) as Extract<ToRoom, { t: 'mark' }>[]
  const end = [...out, ...undo].reduce((m, o) => mend(m, o.patch), mark)
  expect(apply(k, end).doneAt).toBeUndefined()
})

test('both sides change the same ticket offline and end up alike', async () => {
  await pair('kitchen')
  const k = card()
  await receive(row(k))
  await tickItem('a', '1')
  await finish('a', 5)
  const more = card({ at: k.at, table: '9', items: [...k.items, { id: '3', key: '3', name: 'Pie', picks: [], qty: 1, fresh: true }] })
  await receive(row(more, none, 2))
  expect(await only()).toMatchObject({ table: '9', items: [{ done: true }, { done: true }, { name: 'Pie' }] })
  expect((await only()).doneAt).toBeUndefined()
  const mark = (await toSend(new Map()) as Extract<ToRoom, { t: 'mark' }>[]).reduce((m, o) => mend(m, o.patch), none)
  expect(apply(more, mark).items.map((i) => !!i.done)).toEqual((await only()).items.map((i) => !!i.done))
})

test('the till hears that food is made without losing its own newer change', async () => {
  await pair()
  const { order } = await sendToKitchen({ lines: addLine([], soup), type: 'here' })
  const k = await only()
  await receive(row(k))
  await sendToKitchen({ ...draftOf(order), lines: addLine(order.lines, beer) })
  await receive({ ...row(k, mend(none, diff({ ...k, doneAt: 5 }, none)!), 2), b: 1 })
  expect(await only()).toMatchObject({ orderId: order.id, doneAt: undefined, items: [{ name: 'Soup', done: true }, { name: 'Beer', done: undefined }] })
})

test('waiting orders are named only once it has gone on for a while', async () => {
  await pair()
  await sendToKitchen({ lines: addLine([], soup), type: 'here' })
  const now = Date.now(), see = async (at: number, offAt?: number) => { const me = (await db.link.get('me'))!; return waiting({ ...me, offAt }, await db.tickets.toArray(), await db.synced.toArray(), at) }
  expect((await see(now)).off).toBe(false)
  expect((await see(now + 5000, now)).orders.size).toBe(1)
  await receive(row(await only()), now)
  expect((await see(now + 9000)).orders.size).toBe(1) // the server has it, the tablet never answered
  await db.link.update('me', { devices: [{ ...kitchen, have: 1 }] })
  expect(await see(now + 9000)).toEqual({ off: false, orders: new Set() })
})

test('a backup never holds the key, and opening one keeps this device connected', async () => {
  await pair()
  await sendToKitchen({ lines: addLine([], soup), type: 'here' })
  const text = JSON.stringify(await makeBackup())
  expect(text).not.toContain('secret')
  const old = JSON.parse(text)
  old.version = 6
  for (const i of old.tables.tickets[0].items) delete i.id
  await restoreBackup(readBackup(JSON.stringify(old)))
  expect((await only()).items[0].id).toBeTruthy()
  expect((await db.link.get('me'))?.key).toBe('secret')
})
