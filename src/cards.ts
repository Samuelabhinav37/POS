import type { CardState, CardsInfo } from '../shared/cards'
import { couponProblem } from './coupons'
import { db, type Charge, type Order, type Payment, type Shop } from './db'
import { report } from './faults'
import { ask, isLost, Refused } from './link'
import { money } from './menu'
import { BUSY, checkPart, customLine, dayOf, draftOf, giftOf, leftOf, payOrder, payTables, priceLines, refundOrder, undoPart, upsertOpen, type Draft } from './orders'
import type { Taxed } from './tax'
import { here, tillOf } from './till'
import { t } from './i18n'
import type { Part } from './ui'

const brands: Record<string, string> = { visa: 'Visa', mastercard: 'Mastercard', amex: 'Amex', discover: 'Discover', diners: 'Diners', jcb: 'JCB', unionpay: 'UnionPay' }
export const cardName = (p: Pick<Payment, 'brand' | 'last4'>) => (p.last4 ? `${brands[p.brand ?? ''] ?? t('Card')} ${p.last4}` : t('Card'))

// The reader of this till, else one that is nobody's, else the only one there is
export const readerOf = (shop: Pick<Shop, 'cards'>) => { const all = shop.cards?.account === 'ready' ? shop.cards.readers : []; return all.find((r) => r.till === here.till) ?? all.find((r) => !r.till) ?? all[0] }

const server = async <T,>(act: string, body: object = {}): Promise<T> => {
  const me = await db.link.get('me')
  if (!me?.email || !me.key) throw new Error('No connection')
  return ask<T>(`shop/${me.shop}/cards/${act}`, me.key, body, act === 'look' ? 5000 : undefined) // asked again right away, and the customer is standing there
}
export const cardsInfo = () => server<CardsInfo>('info')
export const startStripe = async () => (await server<{ url: string }>('start')).url
export const changeReader = (act: 'add' | 'edit' | 'drop', body: object) => server<CardsInfo>(act, body)
export const noNet = async () => !navigator.onLine || isLost(await db.link.get('me'), Date.now())

// What the tip is counted on: before tax, and nothing on a gift card. For a part of the bill, its share of that.
export function tipBase(d: Pick<Draft, 'lines' | 'discount' | 'type'>, shop: Taxed, due: number) {
  const bill = priceLines(d.lines, shop, d.discount, d.type)
  return Math.round((due * (bill.taxable - giftOf(d.lines))) / (bill.total || 1))
}

// ---- one payment

// Written down before the reader hears of it, so a till that goes off half way still knows
export const startCharge = (d: Draft, shop: Shop, part?: Part, by?: string, now = new Date()) =>
  db.transaction('rw', [db.orders, db.items, db.moves, db.tickets, db.kv, db.charges, db.coupons, db.voids], async () => {
    const reader = readerOf(shop)
    if (!reader) throw new Error('Add a reader in Settings first')
    const o = await upsertOpen({ ...d, tip: undefined }, now, true)
    if (o.charge) throw new Error(BUSY)
    const wrong = o.discount?.coupon && !o.payments?.length && await couponProblem(await db.coupons.get(o.discount.coupon), o, dayOf(now))
    if (wrong) throw new Error(wrong)
    const left = leftOf(o, shop), amount = part?.amount ?? left
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > left) throw new Error('payment does not match the bill')
    const charge: Charge = { id: crypto.randomUUID(), orderId: o.id, amount, tip: shop.tips ?? shop.kind !== 'shop' ? tipBase(o, shop, amount) : 0, reader: reader.id, name: reader.name, part: part && { guest: part.guest, rest: part.rest }, by, at: now.getTime() }
    const order: Order = { ...o, charge }
    await db.orders.put(order)
    await db.charges.put({ ...charge, want: 'charge' })
    return order
  }).then((order) => { wake(); return order }) // once it is written, not before

export const retryCharge = async (id: string, shop: Shop) => {
  const r = readerOf(shop)
  await db.charges.update(id, { want: 'charge', state: undefined, since: undefined, ...(r && { reader: r.id, name: r.name }) })
  wake()
}
export const cancelCharge = async (id: string) => { await db.charges.update(id, { want: 'cancel' }); wake() }
// An order that came here with its card still open: from another till, or this one was started again
export const adoptCharge = (o: Order) => db.transaction('rw', db.charges, async () => { if (o.charge && !await db.charges.get(o.charge.id)) await db.charges.put(o.charge) }).then(() => wake())

// The till that began it is gone, or has forgotten it: after two minutes any other one finishes it
export async function adoptOld(now = Date.now()) {
  if (!(await db.link.get('me'))?.email) return
  for (const o of await db.orders.where('status').equals('open').filter((o) => !!o.charge && o.charge.at < now - 120_000).toArray()) await adoptCharge(o)
}

export const isUnsure = (c: Charge, now: number) => (!!c.lostAt && now - c.lostAt > 5000) || (c.state === 'check' && !!c.since && now - c.since > 20_000)

export type Paid = Awaited<ReturnType<typeof payOrder>> & { charge: Charge }
const tables = () => [...payTables(), db.charges]

// The money is in. It goes on the order; when that cannot take it any more, it still has to be somewhere to give it back from.
export async function chargeDone(c: Charge, done: Extract<CardState, { state: 'done' }>, shop: Shop, now = new Date()): Promise<Paid | undefined> {
  const tip = done.amount - c.amount, card: Payment = { method: 'card', amount: done.amount, charge: c.id, brand: done.brand, last4: done.last4, app: done.app, aid: done.aid }
  const write = (run: (o?: Order) => Promise<Awaited<ReturnType<typeof payOrder>>>) => db.transaction('rw', tables(), async () => {
    if (!await db.charges.get(c.id)) return // another window was first
    await db.charges.delete(c.id)
    const near = [await db.orders.get(c.orderId), ...await db.orders.where('day').aboveOrEqual(dayOf(new Date(c.at))).toArray()]
    if (near.some((o) => o?.payments?.some((p) => p.charge === c.id))) { // or another till
      if (near[0]?.charge?.id === c.id) await db.orders.put({ ...near[0], charge: undefined })
      return
    }
    return { ...await run(await db.orders.get(c.orderId)), charge: c }
  })
  try {
    return await write((o) => {
      const left = o?.status === 'open' ? leftOf(o, shop) : 0
      if (!o || c.amount > left) throw new Error('no room')
      const whole = c.amount === left && !o.payments?.length && !c.part
      return payOrder({ ...draftOf(o), tip: tip || undefined }, card, shop, now, whole ? undefined : { guest: c.part?.guest }, c.by)
    })
  } catch (e) {
    report(e)
    return write(async (o) => {
      if (o?.charge?.id === c.id) await db.orders.put({ ...o, charge: undefined })
      const got = await payOrder({ type: 'here', lines: [{ ...customLine(t('Card payment'), c.amount), taxFree: true }], tip: tip || undefined }, card, { taxRate: 0 }, now, undefined, c.by)
      const order: Order = { ...got.order, id: c.id, twice: true, clash: c.orderId } // the same id on every till that ends up here
      await db.orders.delete(got.order.id)
      await db.orders.put(order)
      return { order, delta: [], newNote: false }
    })
  }
}
export const chargeOver = (c: Charge) => db.transaction('rw', db.orders, db.charges, async () => {
  await db.charges.delete(c.id)
  const o = await db.orders.get(c.orderId)
  if (o?.charge?.id === c.id) await db.orders.put({ ...o, charge: undefined })
})

// Asks once how it stands, or tells the server what is wanted. Only the server's word ends it.
export async function stepCharge(c: Charge, shop: Shop): Promise<Paid | undefined> {
  let got: CardState | undefined, off = false
  try { got = await server<CardState>(c.want ?? 'look', { id: c.id, order: c.orderId, amount: c.amount, tip: c.tip, reader: c.reader }) } catch (e) {
    if (e instanceof Refused && [400, 404, 409, 422, 503].includes(e.status)) got = { state: 'stopped' }; else off = true // the first is a clear no
  }
  if (got?.state === 'done') return chargeDone(c, got, shop)
  if (got?.state === 'cancelled') { await chargeOver(c); return }
  await db.transaction('rw', db.charges, async () => {
    const now = await db.charges.get(c.id)
    if (!now) return
    if (off) { if (!now.lostAt) await db.charges.update(c.id, { lostAt: Date.now() }); return }
    if (now.want !== c.want) return // something else is wanted by now
    // A reader with nothing to do says no more about why; keep what was said first
    const state = got!.state === 'stopped' && ['declined', 'off', 'busy'].includes(now.state ?? '') ? now.state : got!.state
    if (now.want || now.lostAt || state !== now.state) await db.charges.update(c.id, { want: undefined, lostAt: undefined, state, since: state === now.state ? now.since : Date.now() })
  })
}

// Follows every open card until it is over, also when nobody is looking at it any more
let wake = () => {}
export function watchCharges(shop: () => Shop, paid: (p: Paid) => void) {
  let on = true
  const run = async () => {
    while (on) {
      let woken = false
      const rest = new Promise<void>((go) => { wake = () => { woken = true; go() } })
      await adoptOld()
      const rows = await db.charges.toArray()
      await Promise.all(rows.map((c) => stepCharge(c, shop()).then((p) => p && paid(p), report)))
      if (woken) continue
      const quick = rows.some((c) => !c.lostAt && (!c.state || c.state === 'wait' || c.state === 'check'))
      await Promise.race([rest, new Promise((go) => setTimeout(go, !rows.length ? 30_000 : quick ? 1000 : 3000))])
    }
  }
  run()
  const back = () => wake()
  addEventListener('online', back)
  return () => { on = false; wake(); removeEventListener('online', back) }
}

// ---- giving it back

// The same `id` is one refund, however often it is asked for
async function giveBack(id: string, charge: string, amount: number) {
  try { await server('refund', { id, charge, amount }) } catch (e) {
    if (e instanceof Refused && e.status === 409 && e.amount) throw new Error(t('{n} already went back to the card, refund that first', { n: money(e.amount) }))
    throw new Error(e instanceof Refused && e.status === 422 ? t('Stripe did not allow this refund') : t('No answer, try the same refund again'))
  }
}
// At Stripe first, then here: asked again after a break, it is the same refund and only gets written down
export async function refundToCard(o: Order, charge: string, amount: number, r: Omit<Parameters<typeof refundOrder>[1], 'method' | 'charge'>) {
  const n = await db.refunds.where('orderId').equals(o.id).filter((x) => tillOf(x) === here.till).count()
  await giveBack(`${o.id} ${here.till} ${n}`, charge, amount)
  return refundOrder(o.id, { ...r, method: 'card', charge })
}
export const cardLeft = (o: Order, done: { charge?: string; amount: number }[], charge: string) => (o.payments!.find((p) => p.charge === charge)?.amount ?? 0) - done.reduce((s, r) => s + (r.charge === charge ? r.amount : 0), 0)

// Undoes one payment of a bill that is still open; one by card goes back to it first
export async function undoPaid(id: string, index: number) {
  const p = await checkPart(id, index)
  if (!p.charge) return undoPart(id, index)
  await giveBack(`${p.charge} undo`, p.charge, p.amount)
  return undoPart(id, (await db.orders.get(id))!.payments!.findIndex((x) => x.charge === p.charge))
}
