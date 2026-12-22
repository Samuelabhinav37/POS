import 'fake-indexeddb/auto'
import { beforeEach, expect, test, vi } from 'vitest'
import { splitAddress, type CardState } from '../shared/cards'
import { adoptOld, cancelCharge, cardLeft, cardName, chargeDone, readerOf, refundToCard, startCharge, stepCharge, undoPaid } from './cards'
import { db, saveShop, type Item, type Payment, type Shop } from './db'
import { addLine, BUSY, deleteOpen, draftOf, drawer, holdOrder, leftOf, payOrder, priceLines, undoRefund, dayOf, type Draft } from './orders'
import { billRows, dayCsv, dayStats, how, rowsToText } from './print/receipts'
import { settle } from './settle'
import { setHere } from './till'

const soup: Item = { id: 'soup', name: 'Soup', price: 800, group: 'Food', sort: 0, stock: 10 }
const shop: Shop = { kind: 'cafe', name: 'Corner', address: '', qr: '', taxRate: 10, paper: 58, kitchen: false, printer: 'none', cards: { account: 'ready', readers: [{ id: 'tmr_1', name: 'Counter' }] } }
const draft: Draft = { type: 'here', lines: addLine([], soup, [], 2) } // 16.00 and 1.60 tax
const done = (amount: number): Extract<CardState, { state: 'done' }> => ({ state: 'done', amount, brand: 'visa', last4: '4242', app: 'VISA CREDIT', aid: 'A0000000031010' })
// What the server says next; undefined = no answer
let says: { status?: number; body?: object } | undefined, asked: { act: string; body: Record<string, unknown> }[]
const charge = async () => (await db.charges.toCollection().first())!
const step = async () => stepCharge(await charge(), shop)

beforeEach(async () => {
  await db.delete(); await db.open()
  await db.items.add(soup); await saveShop(shop)
  await db.link.put({ id: 'me', role: 'till', shop: 's', key: 'k', email: 'a@b.co', seq: 0, devices: [], on: true })
  setHere('A', false)
  asked = []; says = undefined
  vi.stubGlobal('fetch', async (url: string, init: { body: string }) => {
    asked.push({ act: url.split('/').pop()!, body: JSON.parse(init.body) })
    if (!says) throw new TypeError('offline')
    return Response.json(says.body ?? {}, { status: says.status ?? 200 })
  })
})

test('a card payment is written down before anything is sent, and nothing else gets at the order', async () => {
  const o = await startCharge(draft, shop)
  expect(asked).toEqual([])
  expect((await db.orders.get(o.id))!.charge).toMatchObject({ amount: 1760, tip: 1600, reader: 'tmr_1' })
  const d = draftOf(o), cash = { method: 'cash' as const, amount: 1760, given: 1760 }
  for (const run of [() => payOrder(d, cash, shop), () => deleteOpen(o.id), () => holdOrder({ ...d, lines: [] as never, note: 'x' }), () => startCharge(d, shop), () => holdOrder({ ...d, lines: addLine(d.lines, soup) })]) await expect(run()).rejects.toThrow()
  await expect(payOrder(d, cash, shop)).rejects.toThrow(BUSY)
  expect(await db.charges.count()).toBe(1)
})
test('paid with a tip on the reader: the bill, the receipt and the day add up', async () => {
  const o = await startCharge(draft, shop)
  says = { body: { state: 'wait' } }; await step()
  expect(asked[0]).toMatchObject({ act: 'charge', body: { id: o.charge!.id, order: o.id, amount: 1760, tip: 1600 } })
  await step()
  expect(asked[1].act).toBe('look')
  says = { body: done(2048) }
  const paid = (await step())!.order
  expect(paid).toMatchObject({ id: o.id, status: 'paid', tip: 288, billNo: '1', payments: [{ method: 'card', amount: 2048, tip: 288, charge: o.charge!.id }] })
  expect([paid.charge, await db.charges.count()]).toEqual([undefined, 0])
  expect(how(paid.payments![0])).toBe('Visa 4242')
  expect(rowsToText(billRows(paid, shop))).toMatch(/Total {2}\$20\.48[\s\S]*Visa 4242 {2}20\.48\nVISA CREDIT\nAID A0000000031010/)
  expect(dayStats([paid])).toMatchObject({ total: 1760, card: 2048, cash: 0, qr: 0, tips: 288, cardTips: 288 })
  expect(dayCsv([paid])).toContain(',CARD')
  expect((await db.items.get('soup'))!.stock).toBe(8)
})
test('no answer is not a no: it stays open, and the answer that comes later counts once', async () => {
  const o = await startCharge(draft, shop)
  await step(); await step()
  expect(await charge()).toMatchObject({ want: 'charge', lostAt: expect.any(Number) })
  await cancelCharge(o.charge!.id); await step()
  expect((await db.orders.get(o.id))!.charge).toBeTruthy() // wanting to stop is not stopped
  says = { status: 502 }; await step()
  expect((await db.orders.get(o.id))!.charge).toBeTruthy()
  says = { body: done(1760) } // the card had gone through all along
  const c = await charge(), all = await Promise.all([stepCharge(c, shop), stepCharge(c, shop)])
  expect(all.filter(Boolean).length).toBe(1)
  expect((await db.orders.toArray()).map((x) => [x.status, x.payments!.length])).toEqual([['paid', 1]])
})
test('declined, then stopped: only the word of the server frees the order', async () => {
  const o = await startCharge(draft, shop)
  says = { body: { state: 'declined' } }; await step()
  says = { body: { state: 'stopped' } }; await step()
  expect((await charge()).state).toBe('declined') // still says why
  await cancelCharge(o.charge!.id)
  says = { body: { state: 'cancelled' } }; await step()
  expect(asked.at(-1)!.act).toBe('cancel')
  expect([(await db.orders.get(o.id))!.charge, await db.charges.count()]).toEqual([undefined, 0])
  await payOrder(draftOf((await db.orders.get(o.id))!), { method: 'cash', amount: 1760, given: 2000 }, shop)
})
test('an answer to something older does not undo what is wanted now', async () => {
  const o = await startCharge(draft, shop), old = await charge()
  await cancelCharge(o.charge!.id)
  says = { body: { state: 'wait' } }; await stepCharge(old, shop)
  expect((await charge()).want).toBe('cancel')
})
test('money for an order that is gone, paid or smaller is still there to give back', async () => {
  for (const how of ['gone', 'paid', 'smaller']) {
    const o = await startCharge(draft, shop), c = await charge()
    if (how === 'gone') await db.orders.delete(o.id)
    if (how === 'paid') await db.orders.put({ ...o, status: 'paid', charge: undefined, bill: priceLines(o.lines, shop), billNo: 'B7', payments: [{ method: 'cash', amount: 1760 }] })
    if (how === 'smaller') await db.orders.put({ ...o, lines: addLine([], soup) })
    const { order } = (await chargeDone(c, done(1960), shop))!
    expect([order.id === o.id, order.status, order.bill!.total, order.tip, order.payments![0].charge]).toEqual([false, 'paid', 1760, 200, c.id])
  }
  expect((await db.items.get('soup'))!.stock).toBe(4) // three orders of two; the money by itself is no soup
})
test('more was ordered meanwhile: the card is a part, the rest is still to be paid', async () => {
  const o = await startCharge(draft, shop), c = await charge()
  await db.orders.put({ ...o, lines: addLine(o.lines, soup) })
  const { order } = (await chargeDone(c, done(1860), shop))!
  expect([order.status, leftOf(order, shop), order.charge]).toEqual(['open', 880, undefined])
})
test('a guest pays by card, and undoing it goes to the card first', async () => {
  const d = { ...draft, split: { mode: 'even' as const, guests: 2, who: {} } }
  const o = await startCharge(d, shop, { amount: 880, guest: 1 })
  expect(o.charge).toMatchObject({ amount: 880, tip: 800, part: { guest: 1 } })
  says = { body: done(1000) }; const part = (await step())!.order
  expect([part.status, part.payments![0].guest, part.payments![0].tip, leftOf(part, shop)]).toEqual(['open', 1, 120, 880])
  says = undefined; await expect(undoPaid(o.id, 0)).rejects.toThrow('No answer')
  expect((await db.orders.get(o.id))!.payments!.length).toBe(1)
  says = {}; await undoPaid(o.id, 0)
  expect(asked.slice(-2).map((a) => a.body.id)).toEqual([`${o.charge!.id} undo`, `${o.charge!.id} undo`]) // one refund, asked twice
  expect((await db.orders.get(o.id))!.payments).toEqual([])
})
test('a refund goes to the card first, once, and cannot be undone', async () => {
  await startCharge(draft, shop); says = { body: done(2048) }
  const o = (await step())!.order, id = o.payments![0].charge!, r = { pick: { soup: 1 }, tip: true, reason: '', restock: false }
  says = undefined; await expect(refundToCard(o, id, 1168, r)).rejects.toThrow('No answer')
  expect(await db.refunds.count()).toBe(0)
  says = { status: 409, body: { amount: 1168 } }; await expect(refundToCard(o, id, 880, { ...r, tip: false })).rejects.toThrow('$11.68 already went back')
  says = {}; const row = await refundToCard(o, id, 1168, r)
  expect(new Set(asked.slice(-3).map((a) => a.body.id)).size).toBe(1)
  expect(row).toMatchObject({ method: 'card', charge: id, amount: 1168 })
  expect(cardLeft(o, [row], id)).toBe(880)
  expect(dayStats([o], [row])).toMatchObject({ card: 880, cash: 0, cardTips: 0, total: 880 })
  await expect(undoRefund(row.id)).rejects.toThrow('back on the card')
  await refundToCard(o, id, 880, { ...r, tip: false })
  expect(asked.at(-1)!.body.id).not.toBe(asked.at(-2)!.body.id)
  expect(rowsToText(billRows(o, shop, [row]))).toContain('Back on Visa 4242')
  expect((await drawer(dayOf())).sum).toBe(0)
})
test('the same card payment on two tills counts once', async () => {
  const base = await startCharge(draft, shop), pay = (till?: string): Payment => ({ method: 'card', amount: 1760, charge: 'c', till })
  const paid = (till: string | undefined, billNo: string) => ({ ...base, charge: undefined, status: 'paid' as const, billNo, bill: priceLines(base.lines, shop), payments: [pay(till)], paidAt: 1 })
  expect(settle(base, paid(undefined, '4'), paid('B', 'B9'), 'x')).toEqual({ keep: paid('B', 'B9'), extra: undefined })
  expect(settle(base, { ...base, note: 'x' }, undefined, 'x').keep).toMatchObject({ charge: { id: base.charge!.id } }) // deleted elsewhere while the card is asked
})
test('a card whose till is gone is finished by another one', async () => {
  const o = await startCharge(draft, shop)
  await db.charges.clear() // on the other till there is only the order
  await adoptOld(); expect(await db.charges.count()).toBe(0)
  await adoptOld(o.charge!.at + 130_000)
  says = { body: done(1760) }
  expect((await step())!.order).toMatchObject({ id: o.id, status: 'paid' })
})
test('which reader, and small things', () => {
  const cards = { account: 'ready' as const, readers: [{ id: '1', name: 'a', till: 'A' }, { id: '2', name: 'b', till: 'B' }, { id: '3', name: 'c' }] }
  const of = (till: string) => { setHere(till, true); return readerOf({ cards })?.id }
  expect([of('B'), of('C'), of('A'), readerOf({ cards: { account: 'more', readers: [] } })]).toEqual(['2', '3', '1', undefined])
  expect([cardName({ brand: 'amex', last4: '0005' }), cardName({ brand: 'new', last4: '1' }), cardName({})]).toEqual(['Amex 0005', 'Card 1', 'Card'])
  expect(splitAddress('12 Main St, Apt 4, Brooklyn, ny 11201-1234')).toEqual({ line1: '12 Main St, Apt 4', city: 'Brooklyn', state: 'NY', postal_code: '11201' })
  expect(splitAddress('12 Main St\nBrooklyn NY 11201')).toEqual({ line1: '12 Main St', city: 'Brooklyn', state: 'NY', postal_code: '11201' })
  expect([splitAddress('Main Street'), splitAddress('')]).toEqual([undefined, undefined])
})
