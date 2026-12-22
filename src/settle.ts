import type { Order, OrderLine, Payment } from './db'

// An open order that was changed on two tills, one of them without internet. Nothing is dropped:
// `base` is the last version both knew, `mine` what is here, `theirs` what the server has; undefined = deleted, or put on another order.
export type Settled = { keep?: Order; extra?: Order; twice?: true } // extra = an order of its own; twice = the same things are on both

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
// What is on a and not on b
export const beyond = (a: OrderLine[] = [], b: OrderLine[] = []) => a.map((l) => ({ ...l, qty: l.qty - (b.find((x) => x.key === l.key)?.qty ?? 0) })).filter((l) => l.qty > 0)
// The order on this screen while it changed somewhere else: what was added and taken off here, on top of how it is now
export const catchUp = (seen: OrderLine[], mine: OrderLine[], now: OrderLine[]) => (same(mine, now) ? now : beyond(plus(now, beyond(mine, seen)), beyond(seen, mine)))
export const plus = (a: OrderLine[], b: OrderLine[]) => b.reduce((all, l) => (all.some((x) => x.key === l.key) ? all.map((x) => (x.key === l.key ? { ...x, qty: x.qty + l.qty } : x)) : [...all, { ...l }]), a)
const has = (list: Payment[] = [], p: Payment) => list.some((x) => same(x, p))
const news = (a: Order, base?: Order) => (a.payments ?? []).filter((p) => !has(base?.payments, p))
const sentOf = (lines: OrderLine[], n: (key: string) => number) => Object.fromEntries(lines.map((l) => [l.key, Math.max(0, Math.min(l.qty, n(l.key)))]).filter(([, q]) => q))
const FIELDS = ['type', 'table', 'discount', 'note', 'sentNote', 'who', 'customer', 'booking', 'split', 'on', 'onBy', 'billAt', 'charge'] as const

// Not paid after all: a part of the money on it belongs elsewhere
export const REOPENED = { status: 'open' as const, billNo: undefined, bill: undefined, paidAt: undefined, tip: undefined }
// Only what this one till added to it, as an order that still has to be paid
const added = (o: Order, base: Order | undefined, id: string): Order => {
  const lines = beyond(o.lines, base?.lines)
  return { ...o, id, lines, roots: [...o.roots ?? [], o.id], payments: undefined, charge: undefined, discount: undefined, split: undefined, billAt: undefined, on: undefined, onBy: undefined, sent: sentOf(lines, (k) => (o.sent[k] ?? 0) - (base?.sent[k] ?? 0)) }
}
// Money was taken for it here as well. What guests paid before is on the other one; then this one can only be open again.
const again = (o: Order, base: Order | undefined, id: string): Order => ({ ...o, id, twice: true, charge: undefined, roots: undefined, on: undefined, onBy: undefined,
  ...(base?.payments?.length && { ...REOPENED, clash: undefined, payments: news(o, base) }) })
function together(base: Order | undefined, mine: Order, theirs: Order): Order {
  const lines = beyond(plus(theirs.lines, beyond(mine.lines, base?.lines)), beyond(base?.lines, mine.lines))
  const next: Order = { ...theirs, lines, sent: sentOf(lines, (k) => (theirs.sent[k] ?? 0) + (mine.sent[k] ?? 0) - (base?.sent[k] ?? 0)) }
  for (const f of FIELDS) if (!same(mine[f], base?.[f])) Object.assign(next, { [f]: mine[f] })
  const payments = [...(theirs.payments ?? []).filter((p) => has(mine.payments, p) || !has(base?.payments, p)), ...news(mine, base).filter((p) => !has(theirs.payments, p))]
  const roots = [...new Set([...theirs.roots ?? [], ...mine.roots ?? []])]
  if (roots.length) next.roots = roots
  next.payments = payments.length ? payments : undefined
  if (payments.some((p) => p.charge && p.charge === next.charge?.id)) next.charge = undefined
  if (!same(lines, theirs.lines)) next.billAt = undefined
  return next
}

export function settle(base: Order | undefined, mine: Order | undefined, theirs: Order | undefined, id: string): Settled {
  // The same card payment, written down by the till that began it and the one that took the order over: it counts once
  const both = mine?.payments?.filter((p) => p.charge && theirs?.payments?.some((x) => x.charge === p.charge) && !has(base?.payments, p))
  if (both?.length) {
    const payments = mine!.payments!.filter((p) => !both.includes(p))
    mine = { ...mine!, ...REOPENED, payments: payments.length ? payments : undefined }
  }
  if (!mine || !theirs) {
    const left = mine ?? theirs
    if (!left || left.status === 'paid' || left.charge || news(left, base).length) return { keep: left } // money came in: it stays whole
    const rest = added(left, base, left.id)
    return { keep: rest.lines.length ? { ...rest, roots: left.roots } : undefined }
  }
  const [a, b] = mine.status === 'paid' ? [mine, theirs] : [theirs, mine]
  if (a.status === 'paid') {
    // Only our own money moves to another order: theirs may go on changing on the till that took it
    const ours = { keep: theirs, extra: again({ ...mine, clash: mine.status === 'paid' ? theirs.id : undefined }, base, id), twice: true as const }
    if (b.status === 'paid') return b.billNo === a.billNo ? { keep: { ...theirs, who: mine.who && theirs.who, customer: mine.customer && theirs.customer } } : ours
    if (news(b, base).length) return ours
    const more = added(b, base, id)
    return { keep: a, extra: more.lines.length ? more : undefined }
  }
  const more = added(mine, base, id), less = beyond(base?.lines, mine.lines)
  const clash = more.lines.length > 0 && !same(theirs.lines, base?.lines)
  // Guests who paid tie the order together, so then nobody is asked
  if (!clash || news(mine, base).length || news(theirs, base).length) return { keep: together(base, mine, theirs) }
  return { keep: together(base, { ...mine, lines: base?.lines ?? [], sent: base?.sent ?? {} }, theirs), extra: { ...more, clash: theirs.id, less: less.length ? less : undefined } }
}
