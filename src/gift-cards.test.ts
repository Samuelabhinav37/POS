import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { makeBackup, readBackup, restoreBackup } from './backup'
import { addCustomer, historyOf } from './customers'
import { db, saveShop, type Item, type Order, type Payment, type Shop, type SplitBy } from './db'
import { cleanCard, giftLine, newCard, payOut } from './gift-cards'
import { addLine, dayOf, discountOf, drawer, kitchenDelta, payOrder, priceLines, refundOrder, restOf, sendToKitchen, undoPart, undoRefund, type Draft } from './orders'
import { soldBy } from './people'
import { billRows, dayCsv, dayStats, partRows, rowsToText } from './print/receipts'
import { sharesOf } from './split'

const shop: Shop = { kind: 'cafe', name: 'Corner', address: '', qr: '', taxRate: 10, paper: 80, kitchen: true, printer: 'none' }
const muffin: Item = { id: 'muffin', name: 'Muffin', price: 1000, group: 'Bakery', sort: 1, cost: 400 }
const total = (d: Draft) => priceLines(d.lines, shop, d.discount).total
const food = (n = 1, p: Partial<Draft> = {}): Draft => ({ lines: addLine([], muffin, [], n), type: 'here', ...p })
const cash = (d: Draft) => payOrder(d, { method: 'cash', amount: total(d), given: total(d) }, shop)
const gift = (d: Draft, card: string, amount: number, part?: { guest?: number }) => payOrder(d, { method: 'gift', card, amount }, shop, new Date(), part)
const sell = async (amount: number, card = 'PRINTED1') => { await cash({ lines: [giftLine(amount, card)], type: 'here' }); return card }
const balance = async (card: string) => (await db.cards.get(card))?.balance
// Whatever happens to a card, its history explains the balance
const adds = async () => { for (const c of await db.cards.toArray()) expect((await db.cardMoves.where('card').equals(c.id).toArray()).reduce((s, m) => s + m.n, 0)).toBe(c.balance) }
// And the money that came in is what was sold, plus tips, plus cards sold
const stats = async () => {
  const [orders, refunds] = [await db.orders.toArray(), await db.refunds.toArray()], paid = orders.filter((o) => o.status === 'paid')
  const s = dayStats(paid, refunds)
  expect(s.cash + s.qr + s.gift).toBe(s.total + s.tips + s.giftSold)
  expect(soldBy(paid, refunds).reduce((x, [, n]) => x + n, 0)).toBe(s.total)
  return s
}

beforeEach(async () => { await db.delete(); await db.open(); await db.items.add(muffin); await saveShop(shop) })

test('selling a card: no tax, no discount, no kitchen, not a sale yet', async () => {
  const d: Draft = { lines: [...food().lines, giftLine(5000)], type: 'here', discount: { kind: '%', value: 10 } }
  expect([discountOf(d.lines, d.discount), total(d)]).toEqual([100, 900 + 90 + 5000])
  const sent = await sendToKitchen(d)
  expect(sent.delta.map((l) => l.name)).toEqual(['Muffin'])
  expect((await db.tickets.toArray()).flatMap((t) => t.items.map((i) => i.name))).toEqual(['Muffin'])
  const { order } = await cash({ ...d, id: sent.order.id })
  const card = order.lines[1].card!
  expect(card).toMatch(/^[2-9A-HJ-NP-Z]{11}[A-Z]$/)
  expect([await balance(card), kitchenDelta(order)]).toEqual([5000, []])
  expect(await stats()).toMatchObject({ total: 990, cash: 5990, giftSold: 5000, gift: 0, profit: 500, allCosted: true, top: [['Muffin', 1]] })
  expect(rowsToText(billRows(order, shop))).toContain(`Ends in ${card.slice(-4)}`)
  const [head, row] = dayCsv([order]).split('\r\n')
  expect(head).toMatch(/Paid by,Gift cards sold$/)
  expect(row).toMatch(/,1,9,0.9,9.9,0,CASH,50$/)
})

test('a card pays all or a part, and never more than is on it', async () => {
  const card = await sell(2500)
  const a = (await gift(food(), card, 1100)).order
  expect([await balance(card), a.payments![0].left]).toEqual([1400, 1400])
  expect(rowsToText(billRows(a, shop))).toContain('Gift card TED1  11.00\nLeft on the card  14.00')
  await expect(gift(food(2), card, 2200)).rejects.toThrow('Not enough on the gift card')
  expect([await balance(card), await db.orders.count()]).toEqual([1400, 2]) // nothing half saved
  const part = (await gift(food(2), card, 1400, {})).order
  expect([part.status, await balance(card), restOf(part, shop)]).toEqual(['open', 0, { amount: 800, rest: true }])
  const done = (await payOrder(part, { method: 'cash', amount: 800, given: 1000 }, shop, new Date(), {})).order
  expect(rowsToText(billRows(done, shop))).toContain('Gift card TED1  14.00\nLeft on the card  0.00\nCash  10.00\nChange  2.00')
  expect(await stats()).toMatchObject({ total: 3300, gift: 2500, giftSold: 2500, cash: 3300 })
  await expect(gift(food(), 'NOPE', 1100)).rejects.toThrow('No such gift card')
  await expect(gift({ lines: [giftLine(1000)], type: 'here' }, card, 1000)).rejects.toThrow('cannot pay')
  await adds()
})

test('a part paid by card can be undone', async () => {
  const card = await sell(500)
  const part = (await gift(food(), card, 500, {})).order
  expect((await undoPart(part.id, 0)).payments).toEqual([])
  expect(await balance(card)).toBe(500)
  await adds()
})

test('a table with a gift card still splits evenly, by item, and every receipt adds up', async () => {
  const card = await sell(501)
  const two = [{ ...food().lines[0], key: 'a' }, { ...food().lines[0], key: 'b', name: 'Cake' }]
  const ways: SplitBy[] = [{ mode: 'even', guests: 2, who: {} }, { mode: 'item', guests: 2, who: { 'a#0': [0], 'b#0': [1] } }]
  for (const split of ways) {
    await db.cards.update(card, { balance: 501 })
    let o: Order = (await gift({ lines: two, type: 'here', split }, card, 501, {})).order
    const told = sharesOf(o, split, shop, 2200 - 501)
    expect(told[0] + told[1]).toBe(1699)
    for (const guest of [0, 1]) {
      const [amount] = [sharesOf(o, split, shop, 2200 - o.payments!.reduce((s, p) => s + p.amount, 0))[guest]]
      expect(amount).toBe(told[guest]) // what a guest was told does not move while others pay
      const p: Payment = { method: 'cash', amount, given: amount }
      o = (await payOrder(o, p, shop, new Date(), { guest })).order
      const rows = partRows(o, guest + 1, shop), nums = rows.flatMap((r) => ('right' in r && r.right ? [[r.text, Math.round(Number(r.right.replace('$', '')) * 100)] as const] : []))
      if (split.mode === 'item') {
        const get = (n: string) => nums.find(([x]) => x === n)?.[1] ?? 0
        expect(get('Subtotal') + get('Tax') + get('Gift card')).toBe(amount)
        expect(get('Tax')).toBe(100)
      }
    }
    expect(o.status).toBe('paid')
  }
})

test('refunds go back on the card; undoing one takes it off again, unless it is spent', async () => {
  const card = await sell(1100)
  const { order } = await gift(food(), card, 1100)
  const refund = () => refundOrder(order.id, { pick: { muffin: 1 }, tip: false, method: 'gift', reason: '', restock: false })
  const r = await refund()
  expect([await balance(card), r.card]).toEqual([1100, card])
  expect(await stats()).toMatchObject({ total: 0, gift: 0, giftSold: 1100 })
  await undoRefund(r.id)
  expect(await balance(card)).toBe(0)
  const again = await refund()
  await gift(food(), card, 1100)
  await expect(undoRefund(again.id)).rejects.toThrow('Not enough on the gift card')
  expect(await db.refunds.count()).toBe(1)
  await adds()
})

test('a card can be given back only while nothing on it is spent', async () => {
  const o = (await cash({ lines: [giftLine(5000, 'AAAA1111')], type: 'here' })).order
  const back = () => refundOrder(o.id, { pick: { [o.lines[0].key]: 1 }, tip: false, method: 'cash', reason: '', restock: true })
  const r = await back()
  expect(await balance('AAAA1111')).toBe(0)
  expect(await stats()).toMatchObject({ total: 0, cash: 0, giftSold: 0 })
  await undoRefund(r.id)
  await gift(food(), 'AAAA1111', 1100)
  await expect(back()).rejects.toThrow('Some of that gift card is spent')
  await adds()
})

test('paid out in cash, once, and the drawer knows', async () => {
  const card = await sell(840)
  expect(await payOut(card, dayOf())).toBe(840)
  await expect(payOut(card, dayOf())).rejects.toThrow('Nothing left')
  expect((await drawer(dayOf())).sum).toBe(-840)
  await adds()
})

test('a printed card is sold once; codes are read any way they are typed; a customer is not billed twice', async () => {
  await sell(2500)
  await expect(sell(2500)).rejects.toThrow('already sold')
  expect(await db.orders.count()).toBe(1)
  expect(cleanCard(' 7h4k-2mxq 9trb ')).toBe('7H4K2MXQ9TRB')
  expect(new Set(Array.from({ length: 500 }, newCard)).size).toBe(500)
  const c = await addCustomer('Dana', '')
  await cash({ lines: [giftLine(3000, 'BBBB2222')], type: 'here', customer: c.id, who: 'Dana' })
  await gift(food(1, { customer: c.id, who: 'Dana' }), 'BBBB2222', 1100)
  expect(await historyOf(c.id)).toMatchObject({ visits: 2, spent: 1100 })
})

test('backups keep cards and their history; older ones still open', async () => {
  const card = await sell(2500)
  const file = await makeBackup(), { cards: _, cardMoves: __, ...before } = file.tables
  await restoreBackup(readBackup(JSON.stringify(file)))
  expect(await balance(card)).toBe(2500)
  await adds()
  await restoreBackup(readBackup(JSON.stringify({ ...file, version: 9, tables: before })))
  expect(await db.cards.count()).toBe(0)
})
