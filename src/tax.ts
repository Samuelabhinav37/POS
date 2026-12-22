import { db, type Order, type OrderLine, type OrderType, type Refund, type Shop, type Tax } from './db'
import { giftOf } from './orders'

// What pricing needs to know. The usual tax is the shop's own rate, the others are named; an item without one has the usual.
export type Taxed = Pick<Shop, 'taxRate' | 'taxHere' | 'taxes'>
export const rateOf = (l: Pick<OrderLine, 'tax' | 'taxFree'>, shop: Taxed, type?: OrderType) => {
  if (l.taxFree) return 0
  const tax = shop.taxes?.find((x) => x.id === l.tax) ?? { rate: shop.taxRate, here: shop.taxHere }
  return type === 'togo' && tax.here ? 0 : tax.rate
}

// Put items on a tax: its id, undefined for the usual one, false for none. Sizes go along.
export const putOn = (ids: string[], tax: string | undefined | false) =>
  db.items.filter((i) => ids.includes(i.of ?? i.id)).modify({ tax: tax || undefined, taxFree: tax === false })

export type TaxRow = { rate: number; on: number; tax: number }
// For the tax return: what was sold at each rate and the tax on it, refunds off. Gift cards are not sales yet.
// `from` = the orders the refunds belong to. Empty when no tax was charged at all.
export function taxByRate(paid: Order[], refunds: Refund[] = [], from: Order[] = paid): TaxRow[] {
  const rows = new Map<number, TaxRow>()
  const add = (rate: number, on: number, tax: number) => { const r = rows.get(rate) ?? { rate, on: 0, tax: 0 }; rows.set(rate, { rate, on: r.on + on, tax: r.tax + tax }) }
  for (const o of paid) {
    const b = o.bill!
    b.rates.forEach((r) => add(r.rate, r.taxable, r.tax))
    add(0, b.taxable - giftOf(o.lines) - b.rates.reduce((s, r) => s + r.taxable, 0), 0)
  }
  for (const r of refunds) {
    const o = from.find((x) => x.id === r.orderId)
    for (const l of o ? r.lines : []) if (!l.gift) {
      const i = o!.lines.findIndex((x) => x.key === l.key), b = o!.bill!
      add(b.lines[i].rate ?? (o!.lines[i].taxFree ? 0 : b.rates[0]?.rate ?? 0), -l.net, -l.tax) // bills from before there were several taxes have one rate
    }
  }
  const all = [...rows.values()].filter((r) => r.on || r.tax).sort((a, b) => (a.rate ? b.rate ? a.rate - b.rate : -1 : 1))
  return all.some((r) => r.rate) ? all : []
}
