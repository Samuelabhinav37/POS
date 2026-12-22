// Receipts as plain rows. render.ts draws them for the printer and the screen; rowsToText is for sharing.
import type { CashMove, DayClose, Order, OrderLine, Refund, Shop } from '../db'
import { t } from '../i18n'
import { money } from '../menu'
import { discountOf, priceLines, servesFood } from '../orders'

export type Row =
  | { text: string; right?: string; center?: boolean; size?: 1 | 2 | 3; bold?: boolean }
  | { rule: true }

const time = (ms: number) => new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
const date = (ms: number) => new Date(ms).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
const plain = (cents: number) => money(cents).replace('$', '')
export const where = (o: Pick<Order, 'type' | 'table'>) => (o.type === 'table' ? `${t('Table')} ${o.table ?? ''}`.trim() : t(o.type === 'togo' ? 'To go' : 'Here'))
const picks = (l: OrderLine): Row[] => l.picks.map((p) => ({ text: `   ${t(p)}` }))

export function billRows(o: Order, shop: Shop, refunds: Refund[] = []): Row[] {
  const b = o.bill
  if (!b || !o.billNo || !o.paidAt) throw new Error('order is not paid')
  const rows: Row[] = [{ text: shop.name, center: true, bold: true, size: 2 }]
  if (shop.address) rows.push({ text: shop.address, center: true })
  rows.push(
    { rule: true },
    { text: `${t('Receipt')} ${o.billNo}`, right: `${date(o.paidAt)} ${time(o.paidAt)}` },
    { text: `${t('Order')} ${o.token}`, right: servesFood(shop) ? where(o) : o.who ?? '' },
    { rule: true },
  )
  o.lines.forEach((l, i) => rows.push({ text: `${l.qty} ${l.name}`, right: plain(b.lines[i].gross) }, ...picks(l)))
  rows.push({ rule: true })
  if (discounted(o)) rows.push({ text: `${t('Discount')}${o.discount?.kind === '%' ? ` ${o.discount.value}%` : ''}`, right: plain(-discounted(o)) })
  if (b.rates.length) rows.push({ text: t('Subtotal'), right: plain(b.taxable) })
  b.rates.forEach((r) => rows.push({ text: `${t('Tax')} ${r.rate}%`, right: plain(r.tax) }))
  rows.push({ text: t('Total').toUpperCase(), right: money(b.total), bold: true, size: 2 })
  if (o.tip) rows.push({ text: t('Tip'), right: plain(o.tip) }, { text: t('With tip'), right: money(b.total + o.tip), bold: true })
  for (const p of o.payments ?? []) {
    if (p.method === 'qr') rows.push({ text: t('Paid by QR'), right: plain(p.amount) })
    else rows.push({ text: t('Cash'), right: plain(p.given ?? p.amount) }, { text: t('Change'), right: plain((p.given ?? p.amount) - p.amount) })
  }
  for (const r of refunds) rows.push({ text: `${t('Refund')} ${new Date(r.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`, right: plain(-r.amount), bold: true })
  rows.push({ rule: true }, { text: t('Thank you, come again'), center: true })
  return rows
}

// What a table is asked to pay, before it has
export function checkRows(o: Order, shop: Shop): Row[] {
  const b = priceLines(o.lines, shop, o.discount), off = discountOf(o.lines, o.discount)
  return [
    { text: shop.name, center: true, bold: true, size: 2 },
    { text: `${where(o)}, ${t('order')} ${o.token}`, center: true },
    { rule: true },
    ...o.lines.flatMap((l, i): Row[] => [{ text: `${l.qty} ${l.name}`, right: plain(b.lines[i].gross) }, ...picks(l)]),
    { rule: true },
    ...(off ? [{ text: t('Discount'), right: plain(-off) }] : []),
    ...(b.tax ? [{ text: t('Subtotal'), right: plain(b.taxable) }, { text: t('Tax'), right: plain(b.tax) }] : []),
    { text: t('To pay').toUpperCase(), right: money(b.total), bold: true, size: 2 },
  ]
}

export function kitchenRows(o: Pick<Order, 'token' | 'type' | 'table' | 'note'>, lines: OrderLine[], at = Date.now()): Row[] {
  return [
    { text: t('Kitchen').toUpperCase(), center: true, bold: true },
    { text: String(o.token), center: true, size: 3, bold: true },
    { text: `${where(o)}  ${time(at)}`, center: true },
    { rule: true },
    ...lines.flatMap((l): Row[] => [{ text: `${l.qty} x ${l.name}`, bold: true, size: 2 }, ...picks(l)]),
    ...(o.note ? [{ rule: true }, { text: o.note, bold: true, size: 2 }] as Row[] : []),
    { rule: true },
    { text: t(lines.reduce((s, l) => s + l.qty, 0) === 1 ? '1 item' : '{n} items', { n: lines.reduce((s, l) => s + l.qty, 0) }), center: true },
  ]
}

export type DayStats = {
  total: number // what was sold, tax in, refunds off
  orders: number; qr: number; cash: number // money that came in, tips in, refunds off
  tips: number; discounts: number; refunds: number
  profit?: number; allCosted: boolean // on the items that have a cost; missing when none has
  top: [string, number][]
}
export const discounted = (o: Order) => o.bill!.lines.reduce((s, l) => s + l.gross - l.net, 0)

export function dayStats(paid: Order[], refunds: Refund[] = []): DayStats {
  const sum = (m: 'qr' | 'cash') => paid.flatMap((o) => o.payments ?? []).filter((p) => p.method === m).reduce((s, p) => s + p.amount, 0)
    - refunds.filter((r) => r.method === m).reduce((s, r) => s + r.amount, 0)
  const counts = new Map<string, number>()
  paid.forEach((o) => o.lines.forEach((l) => counts.set(l.name, (counts.get(l.name) ?? 0) + l.qty)))
  const sold = paid.flatMap((o) => o.lines.map((l, i) => ({ cost: l.cost, qty: l.qty, net: o.bill!.lines[i].net })))
  const costed = sold.filter((l) => l.cost !== undefined)
  const back = refunds.flatMap((r) => r.lines.filter((l) => l.cost !== undefined).map((l) => l.net - (r.restocked ? l.cost! * l.qty : 0)))
  return {
    total: paid.reduce((s, o) => s + o.bill!.total, 0) - refunds.reduce((s, r) => s + r.amount - r.tip, 0),
    orders: paid.length,
    qr: sum('qr'),
    cash: sum('cash'),
    tips: paid.reduce((s, o) => s + (o.tip ?? 0), 0) - refunds.reduce((s, r) => s + r.tip, 0),
    discounts: paid.reduce((s, o) => s + discounted(o), 0),
    refunds: refunds.reduce((s, r) => s + r.amount, 0),
    profit: costed.length ? costed.reduce((s, l) => s + l.net - l.cost! * l.qty, 0) - back.reduce((s, n) => s + n, 0) : undefined,
    allCosted: costed.length === sold.length,
    top: [...counts].sort((a, b) => b[1] - a[1]).slice(0, 5),
  }
}

export function dayRows(shop: Shop, c: DayClose, s: DayStats, d: { start: number; moves: CashMove[] }): Row[] {
  const diff = c.counted - c.expected
  const some = (text: string, n: number): Row[] => (n ? [{ text: t(text), right: plain(n) }] : [])
  return [
    { text: shop.name, center: true, bold: true, size: 2 },
    { text: `${t('Day closed')} ${c.day}`, center: true },
    { rule: true },
    { text: t('Total'), right: money(s.total), bold: true, size: 2 },
    { text: t(s.orders === 1 ? '1 order' : '{n} orders', { n: s.orders }), right: '' },
    { text: 'QR', right: plain(s.qr) },
    { text: t('Cash'), right: plain(s.cash) },
    ...some('Tips', s.tips), ...some('Discounts', s.discounts), ...some('Refunds', s.refunds),
    { rule: true },
    ...some('Started with', d.start),
    ...d.moves.map((m): Row => ({ text: m.what || t(m.amount < 0 ? 'Cash out' : 'Cash in'), right: plain(m.amount) })),
    { text: t('Should be'), right: plain(c.expected) },
    { text: t('In drawer'), right: plain(c.counted) },
    ...(diff ? [{ text: t(diff < 0 ? 'Short' : 'Extra'), right: plain(Math.abs(diff)), bold: true } as Row] : []),
    { rule: true },
    ...s.top.map(([name, n]): Row => ({ text: name, right: String(n) })),
  ]
}

// Plain text for sharing
export const rowsToText = (rows: Row[]) =>
  rows.map((r) => ('rule' in r ? '----------------' : r.right !== undefined ? `${r.text}  ${r.right}` : r.text)).join('\n')

// CSV for the accountant: one row per receipt, and one with minus amounts per refund
export function dayCsv(paid: Order[], refunds: Refund[] = []): string {
  // a leading = + - or @ in typed text would run as a formula in Excel
  const esc = (v: string | number) => { const s = typeof v === 'string' && /^[=+\-@]/.test(v) ? `'${v}` : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
  const head = ['Receipt', 'Date', 'Time', 'Order', 'Items', 'Discount', 'Subtotal', 'Tax', 'Total', 'Tip', 'Paid by']
  const items = (lines: { qty: number; name: string }[]) => lines.map((l) => `${l.qty} ${l.name}`).join('; ')
  const rows = paid.map((o) => {
    const b = o.bill!
    return [o.billNo!, o.day, time(o.paidAt!), o.token, items(o.lines), discounted(o) / 100, b.taxable / 100, b.tax / 100, b.total / 100, (o.tip ?? 0) / 100, (o.payments ?? []).map((p) => p.method.toUpperCase()).join('+')]
  })
  const back = refunds.map((r) => {
    const net = r.lines.reduce((s, l) => s + l.net, 0), tax = r.lines.reduce((s, l) => s + l.tax, 0)
    return [`${r.billNo} refund`, r.day, time(r.at), '', items(r.lines), 0, -net / 100, -tax / 100, -(net + tax) / 100, -r.tip / 100, r.method.toUpperCase()]
  })
  return [head, ...rows, ...back].map((r) => r.map(esc).join(',')).join('\r\n')
}
