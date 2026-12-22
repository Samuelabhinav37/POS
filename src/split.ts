import type { Order, OrderLine, Payment, SplitBy } from './db'
import { paidOf, priceLines, type Draft } from './orders'
import type { Taxed } from './tax'
import { shareOut } from '../shared/money/price'

export const MAX = 9
export const startSplit: SplitBy = { mode: 'even', guests: 2, who: {} }

// Every single thing on the order, so two burgers can go to two guests
export const unitsOf = (lines: OrderLine[]) => lines.flatMap((l, i) => Array.from({ length: l.qty }, (_, k) => ({ id: `${l.key}#${k}`, line: i, name: l.name, picks: l.picks, price: l.price })))
export const whoOf = (s: SplitBy, id: string) => (s.who[id] ?? []).filter((g) => g < s.guests)
export const hasPaid = (d: Pick<Order, 'payments'>, guest: number) => !!d.payments?.some((p) => p.guest === guest)

// What each guest still owes, always adding up to what is left. A guest who was told a share keeps it while others pay;
// only when the things were shared out differently after a payment is the rest cut anew.
export function sharesOf(d: Pick<Draft, 'lines' | 'discount' | 'payments'> & Partial<Pick<Draft, 'type'>>, s: SplitBy, shop: Taxed, left: number): number[] {
  const open = Array.from({ length: s.guests }, (_, g) => !hasPaid(d, g))
  let owe = open.map(() => 1), nobody = 0
  if (s.mode === 'item') {
    const bill = priceLines(d.lines, shop, d.discount, d.type)
    owe = open.map(() => 0)
    for (const u of unitsOf(d.lines)) {
      const who = whoOf(s, u.id), b = bill.lines[u.line], each = ((b.net + b.tax) / d.lines[u.line].qty) * 1000
      if (!who.length) nobody += Math.round(each)
      for (const g of who) owe[g] += Math.round(each / who.length)
    }
  }
  const guests = (d.payments ?? []).filter((p) => p.guest !== undefined) // a gift card for the whole table only makes the bill smaller
  const all = shareOut(left + paidOf({ payments: guests }), [...owe, nobody]).slice(0, s.guests)
  if (guests.every((p) => p.amount - (p.tip ?? 0) === all[p.guest!])) return all.map((n, g) => (open[g] ? n : 0))
  return shareOut(left, [...owe.map((n, g) => (open[g] ? n : 0)), nobody]).slice(0, s.guests)
}

// The part of the order one guest paid for; undefined when it was not split by item
export function partOf(o: Order, p: Payment) {
  if (o.split?.mode !== 'item' || p.guest === undefined || !o.lines.length) return
  const out = new Map<string, { name: string; picks: string[]; qty: number; of: number; price: number; line: number }>()
  for (const u of unitsOf(o.lines)) {
    const who = whoOf(o.split, u.id)
    if (!who.includes(p.guest)) continue
    const key = `${u.line}/${who.length}`, same = out.get(key)
    if (same) same.qty++
    else out.set(key, { name: u.name, picks: u.picks, qty: 1, of: who.length, price: u.price, line: u.line })
  }
  return [...out.values()]
}
