import 'fake-indexeddb/auto'
import { Dexie } from 'dexie'
import { IDBFactory } from 'fake-indexeddb'
import { afterEach, expect, test, vi } from 'vitest'
import { TABLES, wins, type Got, type Sent } from '../shared/rows'
import type { Order, Shop } from './db'
import { catchUp } from './settle'

// Three tills in one program, each with a database and a copy of the code of its own, and a server that decides like the real one
const shop: Shop = { kind: 'restaurant', name: 'Corner', address: '', qr: '', taxRate: 0, paper: 58, kitchen: true, printer: 'none', cards: { account: 'ready', readers: [{ id: 'tmr_1', name: 'Counter' }] } }
type Row = { seq: number; at: number; device: string; body: string }
const server = () => {
  const data = new Map<string, Row & { t: string; k: string }>()
  let seq = 0
  return {
    data, top: () => seq,
    take(device: string, rows: Sent[]) {
      const not: Got[] = [], ok: [string, number][] = []
      for (const r of rows) {
        const [t, k, body, at] = r, now = data.get(t + k)
        if (now?.body !== body && !wins(now, r, device)) { not.push([t, k, now!.body, now!.seq]); continue }
        if (now?.body !== body) data.set(t + k, { t, k, body, at, device, seq: ++seq })
        if (t === 'orders') ok.push([k, now?.body === body ? now.seq : seq])
      }
      return { not, ok, seq }
    },
    since: (n: number): Got[] => [...data.values()].filter((r) => r.seq > n).sort((a, b) => a.seq - b.seq).map((r) => [r.t, r.k, r.body, r.seq]),
  }
}
type Server = ReturnType<typeof server>

async function till(name: string, s: Server) {
  vi.resetModules()
  ;(Dexie.dependencies as { indexedDB: IDBFactory }).indexedDB = new IDBFactory()
  const [{ db, saveShop }, orders, rows, tables, cards, kitchen, me, bank] = await Promise.all([import('./db'), import('./orders'), import('./rows'), import('./tables'), import('./gift-cards'), import('./kitchen'), import('./till'), import('./cards')])
  await db.open()
  me.setHere(name, true)
  await rows.begin({ shop: 's', key: name, email: 'a@b.co', orders: 0, fresh: name === 'A', name, bill: 0 })
  if (name === 'A') await saveShop(shop)
  const pull = async () => { const since = (await db.link.get('me'))!.data ?? 0; await rows.takeRows(s.since(since), s.top(), true) }
  // `lost` = the server has it, but the answer never arrives
  const push = async (lost = false) => { const b = await rows.nextBatch(); if (!b) return false; const { not, ok, seq } = s.take(name, b.rows); if (!lost) await rows.took(b, not, seq, ok); return !lost }
  const sync = async () => { await pull(); while (await push()); }
  const open = async (id: string) => orders.draftOf((await db.orders.get(id))!)
  return { name, db, orders, tables, cards, kitchen, bank, pull, push, sync, open }
}
type Till = Awaited<ReturnType<typeof till>>
const line = (id: string, qty = 1) => ({ key: id, itemId: id, name: id, price: 100, qty, picks: [] })
const cash = (amount: number) => ({ method: 'cash' as const, amount, given: amount })
const sum = (lines: { price: number; qty: number }[]) => lines.reduce((s, l) => s + l.price * l.qty, 0)

async function start(n: number) {
  const s = server(), tills: Till[] = []
  for (const name of 'ABC'.slice(0, n)) tills.push(await till(name, s))
  const [a] = tills
  for (const [i, id] of ['soup', 'beer', 'cake'].entries()) { await a.db.items.add({ id, name: id, price: 100, group: 'x', sort: i }); await a.orders.countStock(id, 1000) }
  for (const t of [a, ...tills]) await t.sync()
  return { s, tills }
}
// Until nobody has anything left to say
async function settleAll(tills: Till[]) {
  for (let i = 0; i < 30; i++) {
    for (const t of tills) await t.sync()
    if ((await Promise.all(tills.map((t) => t.db.outbox.count()))).every((n) => !n)) { for (const t of tills) await t.pull(); if ((await Promise.all(tills.map((t) => t.db.outbox.count()))).every((n) => !n)) return }
  }
  throw new Error('they never agree')
}
const dump = async (t: Till) => Object.fromEntries(await Promise.all(TABLES.filter((x) => x !== 'shop').map(async (x) => [x, (await t.db.table(x).toArray()).map((r) => JSON.parse(JSON.stringify(r)))])))
const agree = async (tills: Till[]) => { const [first, ...rest] = await Promise.all(tills.map(dump)); for (const d of rest) expect(d).toEqual(first); return first as { orders: Order[]; items: { id: string; stock: number }[]; [k: string]: { id: string }[] } }
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.resetModules() })

test('two tills: own numbers, one stock, one drawer each, and a sale does not undo a new price', async () => {
  const { tills: [a, b] } = await start(2)
  const one = await a.orders.payOrder({ type: 'here', lines: [line('soup', 2)] }, cash(200), shop)
  await a.db.items.update('soup', { price: 150 })
  const two = await b.orders.payOrder({ type: 'here', lines: [line('soup', 3)] }, cash(300), shop)
  await b.orders.addCash(-50, 'Milk')
  await settleAll([a, b])
  expect([one.order.billNo, two.order.billNo, two.order.token, two.order.till]).toEqual(['1', 'B1', 1, 'B'])
  const all = await agree([a, b])
  expect(all.items.find((i) => i.id === 'soup')).toMatchObject({ stock: 995, price: 150 })
  const day = one.order.day
  expect([(await a.orders.drawer(day)).sum, (await a.orders.drawer(day, 'B')).sum]).toEqual([0, -50])
})

async function clash(does: (a: Till, b: Till, id: string) => Promise<unknown>, first = [line('soup')]) {
  const { tills: [a, b] } = await start(2)
  const { order } = await a.orders.sendToKitchen({ type: 'table', table: '4', lines: first })
  await settleAll([a, b])
  await does(a, b, order.id)
  await settleAll([a, b])
  const all = await agree([a, b])
  const stock = () => Object.fromEntries(all.items.map((i) => [i.id, 1000 - i.stock]).filter(([, n]) => n))
  return { a, b, id: order.id, orders: all.orders, stock, o: all.orders.find((o) => o.id === order.id), x: all.orders.find((o) => o.id !== order.id), tickets: all.tickets as unknown as { orderId: string; items: { name: string; qty: number; gone?: boolean }[] }[] }
}
const add = async (t: Till, id: string, ...l: ReturnType<typeof line>[]) => { const d = await t.open(id); return t.orders.sendToKitchen({ ...d, lines: [...d.lines, ...l] }) }
const names = (o?: Order) => o?.lines.map((l) => `${l.qty} ${l.key}`).sort()

test('both added to it: the second is an order of its own, and can be put together or kept', async () => {
  const both = () => clash(async (a, b, id) => { await add(a, id, line('cake')); await add(b, id, line('beer', 2)) })
  const c = await both()
  expect([names(c.o), names(c.x), c.x!.clash, c.x!.table]).toEqual([['1 cake', '1 soup'], ['2 beer'], c.id, '4'])
  expect(c.stock()).toEqual({ soup: 1, cake: 1, beer: 2 })
  expect(c.tickets.flatMap((k) => k.items.filter((i) => !i.gone).map((i) => `${i.qty} ${i.name}`)).sort()).toEqual(['1 cake', '1 soup', '2 beer'])
  await c.a.tables.putTogether(c.x!.id)
  await settleAll([c.a, c.b])
  const all = await agree([c.a, c.b])
  expect(all.orders.map((o) => names(o))).toEqual([['1 cake', '1 soup', '2 beer']])
  expect(all.tickets.flatMap((k) => (k as unknown as { items: { gone?: boolean }[] }).items).filter((i) => i.gone)).toEqual([])
  expect((await c.a.orders.sendToKitchen(await c.a.open(c.id))).delta).toEqual([]) // nothing is cooked twice

  const d = await both()
  await d.b.tables.keepBoth(d.x!.id)
  await d.b.orders.payOrder(await d.b.open(d.x!.id), cash(200), shop)
  await settleAll([d.a, d.b])
  expect((await agree([d.a, d.b])).orders.find((o) => o.id === d.x!.id)).toMatchObject({ status: 'paid', billNo: 'B1' })
})
test('what does not collide is put together without asking', async () => {
  const c = await clash(async (a, b, id) => { await a.tables.moveOrder(id, '7'); await add(b, id, line('beer')) })
  expect(c.orders.length).toBe(1)
  expect([c.o!.table, names(c.o)]).toEqual(['7', ['1 beer', '1 soup']])
})
test('paid on one till, more ordered on the other: the rest is still to be paid', async () => {
  for (const flip of [false, true]) {
    const c = await clash(async (a, b, id) => { const [p, q] = flip ? [b, a] : [a, b]; await p.orders.payOrder(await p.open(id), cash(100), shop); await add(q, id, line('beer')) })
    expect([c.o!.status, names(c.o), c.x!.status, names(c.x)]).toEqual(['paid', ['1 soup'], 'open', ['1 beer']])
    expect(c.stock()).toEqual({ soup: 1, beer: 1 })
  }
})
test('paid on both: both payments are there', async () => {
  const c = await clash(async (a, b, id) => { for (const t of [a, b]) await t.orders.payOrder(await t.open(id), cash(100), shop) })
  expect(c.orders.map((o) => [o.status, o.billNo]).sort()).toEqual([['paid', '1'], ['paid', 'B1']])
  expect(c.x!.clash).toBe(c.id)
  expect(c.stock()).toEqual({ soup: 1 }) // it was only served once
})
test('deleted on one till, more ordered on the other: only what is new stays', async () => {
  for (const flip of [false, true]) {
    const c = await clash(async (a, b, id) => { const [p, q] = flip ? [b, a] : [a, b]; await p.orders.deleteOpen(id); await add(q, id, line('beer')) })
    expect(c.orders.map(names)).toEqual([['1 beer']])
    expect(c.stock()).toEqual({ beer: 1 })
  }
})
test('two guests pay their part on two tills: both count', async () => {
  const c = await clash(async (a, b, id) => { for (const [t, guest] of [[a, 0], [b, 1]] as const) await t.orders.payOrder(await t.open(id), cash(100), shop, undefined, { guest }) }, [line('soup', 3)])
  expect(c.orders.length).toBe(1)
  expect(c.o!.payments!.map((p) => p.guest).sort()).toEqual([0, 1])
})
test('an answer that got lost does not look like a change by somebody else', async () => {
  const { tills: [a, b] } = await start(2)
  const { order } = await a.orders.sendToKitchen({ type: 'here', lines: [line('soup')] })
  await a.push(true)
  await b.sync()
  await add(b, order.id, line('beer'))
  await b.sync()
  await add(a, order.id, line('cake'))
  await settleAll([a, b])
  const { orders } = await agree([a, b])
  expect(orders.map(names).sort()).toEqual([['1 beer', '1 soup'], ['1 cake']])
})

test('the order on screen goes along with what another till did to it', () => {
  const l = (key: string, qty = 1) => ({ key, itemId: key, name: key, price: 100, qty, picks: [] }), now = (...a: Parameters<typeof catchUp>) => catchUp(...a).map((x) => `${x.qty} ${x.key}`)
  expect(now([l('soup')], [l('soup'), l('beer')], [l('soup'), l('cake')])).toEqual(['1 soup', '1 cake', '1 beer'])
  expect(now([l('soup', 2)], [l('soup')], [l('soup', 2), l('cake')])).toEqual(['1 soup', '1 cake'])
  expect(now([l('soup')], [l('soup'), l('beer')], [l('soup'), l('beer')])).toEqual(['1 soup', '1 beer']) // our own change, just saved
})

// Every till sells, changes, pays, loses its connection and comes back, in random order
const ROUNDS = Number(process.env.ROUNDS ?? 12), SEED = Number(process.env.SEED ?? 0)
for (let round = 0; round < ROUNDS; round++) test(`three tills at random, ${SEED + round}`, { timeout: 60_000 }, async () => {
  let x = (SEED + round + 1) * 2654435761 % 2 ** 32
  const rnd = (n: number) => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x % n }
  // The same round goes the same way every time: names and the clock are part of it
  let u = SEED + round + 1, clock = Date.UTC(2026, 11, 22, 15)
  const hex = () => { u = (u + 0x6d2b79f5) | 0; let y = Math.imul(u ^ (u >>> 15), 1 | u); y = (y + Math.imul(y ^ (y >>> 7), 61 | y)) ^ y; return ((y ^ (y >>> 14)) >>> 0).toString(16).padStart(8, '0') }
  vi.spyOn(crypto, 'randomUUID').mockImplementation(() => { const h = hex() + hex() + hex() + hex(); return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20)}` })
  vi.useFakeTimers({ toFake: ['Date'], now: clock })
  const { tills } = await start(3)
  const online = [true, true, true], paid: number[] = [], items = ['soup', 'beer', 'cake']
  let amount = 0
  const got = (n: number) => { paid.push(n); amount += n }, pay = (n: number) => ({ ...cash(n), given: 1000_000 + paid.length }) // no two alike
  // What the bank decided about each card, told to whichever till asks, once or more often
  const bank = new Map<string, boolean>()
  const ask = async (t: Till, id: string) => {
    const c = await t.db.charges.get(id)
    if (!c) return
    if (!bank.has(id)) { bank.set(id, rnd(4) > 0); if (bank.get(id)) amount += c.amount }
    if (bank.get(id)) await t.bank.chargeDone(c, { state: 'done', amount: c.amount, brand: 'visa', last4: '4242' }, shop); else await t.bank.chargeOver(c)
  }
  for (let step = 0; step < 60; step++) {
    vi.setSystemTime(clock += 1000)
    const i = rnd(3), t = tills[i], list = await t.db.orders.where('status').equals('open').toArray(), o = list.length ? list[rnd(list.length)] : undefined
    const act = rnd(14), more = () => line(items[rnd(3)], 1 + rnd(2))
    if (act < 2) online[i] = !online[i]
    else if (act < 4 || !o) await t.orders.sendToKitchen({ type: 'table', table: String(1 + rnd(5)), lines: [more()] })
    else {
      if (o.charge) { // nothing else gets at it; another till may take it over
        await t.bank.adoptCharge(o)
        if (act < 9) await ask(t, o.charge.id)
        continue
      }
      const d = await t.open(o.id), due = sum(o.lines) - t.orders.paidOf(o)
      if (act >= 12) { if (due > 0) await t.bank.startCharge(d, shop, rnd(2) && due > 100 ? { amount: 100, guest: rnd(9) } : undefined) }
      else if (o.payments?.length || act === 4) {
        if (due <= 0) continue
        if (due > 100 && rnd(2)) { await t.orders.payOrder(d, pay(100), shop, undefined, { guest: rnd(9) }); got(100) } else { await t.orders.payOrder(d, pay(due), shop, undefined, o.payments?.length ? {} : undefined); got(due) }
      } else if (act < 8) { const l = more(); await t.orders.sendToKitchen({ ...d, lines: t.orders.setQty([...d.lines.filter((y) => y.key !== l.key), { ...l, qty: l.qty + (d.lines.find((y) => y.key === l.key)?.qty ?? 0) }], '', 0) }) }
      else if (act === 8 && d.lines.length > 1) await t.orders.holdOrder({ ...d, lines: d.lines.slice(1) })
      else if (act === 9) await t.orders.deleteOpen(o.id)
      else if (act === 10) await t.tables.moveOrder(o.id, String(1 + rnd(5)))
      else if (o.clash) { if (rnd(2)) await t.tables.putTogether(o.id).catch(() => {}); else await t.tables.keepBoth(o.id) }
      else { const other = list.find((y) => y.id !== o.id && !y.payments?.length && !y.charge); if (other) await t.tables.joinOrders(o.id, other.id) }
    }
    if (online[i]) { await t.pull(); if (rnd(5)) await t.sync(); else await t.push(!!rnd(2)) }
  }
  vi.spyOn(console, 'error').mockImplementation(() => {})
  for (let i = 0; i < 3; i++) { for (const t of tills) { for (const o of await t.db.orders.where('status').equals('open').toArray()) if (i) await t.bank.adoptCharge(o); for (const c of await t.db.charges.toArray()) await ask(t, c.id) } await settleAll(tills) }
  const all = await agree(tills)
  const byCard = all.orders.flatMap((o) => o.payments ?? []).filter((p) => p.charge)
  expect(byCard.map((p) => p.charge).sort()).toEqual([...bank].filter(([, ok]) => ok).map(([id]) => id).sort()) // each card once, whoever wrote it down
  expect(all.orders.filter((o) => o.charge)).toEqual([])
  const payments = all.orders.flatMap((o) => o.payments ?? []).filter((p) => !p.charge)
  expect(payments.map((p) => p.given! - 1000_000).sort((a, b) => a - b)).toEqual(paid.map((_, i) => i))
  expect([...payments, ...byCard].reduce((s, p) => s + p.amount, 0)).toBe(amount)
  expect(payments.length).toBe(paid.length)
  for (const o of all.orders) if (o.status === 'paid') expect(o.payments!.reduce((s, p) => s + p.amount, 0)).toBe(sum(o.lines))
  const bills = all.orders.flatMap((o) => o.billNo ?? []), numbers = all.orders.map((o) => `${o.day}${o.till ?? ''}${o.token}`)
  expect(new Set(bills).size).toBe(bills.length)
  expect(numbers.length - new Set(numbers).size).toBeLessThanOrEqual(all.orders.filter((o) => o.twice).length) // the same order, paid on two tills
  // The kitchen has what was sent, no more and no less
  const tickets = all.tickets as unknown as { orderId: string; doneAt?: number; items: { key: string; qty: number; gone?: boolean }[] }[]
  for (const o of all.orders) if (o.status === 'open' && !o.twice) {
    const { kin, ids } = await tills[0].kitchen.kinOf(o)
    for (const key of items) expect([key, tickets.filter((k) => ids.includes(k.orderId)).flatMap((k) => k.items).reduce((s, i) => s + (i.key === key && !i.gone ? i.qty : 0), 0)]).toEqual([key, kin.reduce((s, o) => s + Math.min(o.sent[key] ?? 0, o.lines.find((l) => l.key === key)?.qty ?? 0), 0)])
  }
  // Stock is what was sold, except for what two tills took money for
  if (!all.orders.some((o) => o.twice)) for (const i of all.items) expect([i.id, 1000 - i.stock]).toEqual([i.id, all.orders.flatMap((o) => o.lines).filter((l) => l.itemId === i.id).reduce((s, l) => s + l.qty, 0)])
})
