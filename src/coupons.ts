import { db, type Coupon, type Discount } from './db'
import { isMany } from './link'
import { toCents } from './menu'
import { dayOf, discounted } from './orders'

export const cleanCoupon = (s: string) => s.toUpperCase().replace(/[^0-9A-Z]/g, '')
// "10" percent, or "5.00" dollars in cents; null when it makes no sense
export const toValue = (kind: Discount['kind'], text: string) => (kind === '$' ? toCents(text) : /^\d{1,3}$/.test(text) && Number(text) <= 100 ? Number(text) : null) || null
export const ended = (c: Coupon, today = dayOf()) => !!c.stopped || (!!c.until && c.until < today)

// Counted from the orders themselves: paid, or on its way with a first guest who has paid
const uses = (id: string) => db.orders.where('discount.coupon').equals(id).filter((o) => o.status === 'paid' || !!o.payments?.length).toArray()
export async function couponUse(id: string) {
  const list = await uses(id)
  return { used: list.length, took: list.reduce((s, o) => s + (o.bill ? discounted(o) : 0), 0) }
}

// Why a coupon cannot go on this order, or nothing. Asked when the code is typed and again when the money comes in.
export async function couponProblem(c: Coupon | undefined, o: { id?: string; customer?: string }, today = dayOf()) {
  if (!c) return 'No such coupon'
  if (ended(c, today)) return 'This coupon has ended'
  if (c.once && !o.customer) return 'Add the customer first'
  const others = c.once || c.max ? (await uses(c.id)).filter((x) => x.id !== o.id) : []
  if (c.max && others.length >= c.max) return 'This coupon is used up'
  if (c.once && others.some((x) => x.customer === o.customer)) return 'This customer has used it'
  return ''
}

export async function findCoupon(code: string, o: { id?: string; customer?: string }): Promise<Discount> {
  const same = await db.coupons.where('code').equals(cleanCoupon(code)).toArray()
  const c = same.find((x) => !x.stopped), wrong = await couponProblem(c, o)
  if (wrong) throw new Error(wrong)
  if (c!.once || c!.max) { const me = await db.link.get('me'); if (isMany(me) && !me!.on) throw new Error('This coupon needs internet') } // another till may have used it
  return { kind: c!.kind, value: c!.value, coupon: c!.id, code: c!.code }
}

export const saveCoupon = (c: Coupon) => db.transaction('rw', db.coupons, async () => {
  if ((await db.coupons.where('code').equals(c.code).toArray()).some((x) => x.id !== c.id && !x.stopped)) throw new Error('That code is taken')
  await db.coupons.put(c)
})
