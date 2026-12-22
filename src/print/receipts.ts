// Receipts as plain rows. render.ts draws them for the printer and the screen; rowsToText is for sharing.
import type { DayClose, Order, OrderLine, Shop } from '../db'
import { t } from '../i18n'
import { money } from '../menu'
import { servesFood } from '../orders'

export type Row =
  | { text: string; right?: string; center?: boolean; size?: 1 | 2 | 3; bold?: boolean }
  | { rule: true }

const time = (ms: number) => new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
const date = (ms: number) => new Date(ms).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
const plain = (cents: number) => money(cents).replace('$', '')
export const where = (o: Pick<Order, 'type' | 'table'>) => (o.type === 'table' ? `${t('Table')} ${o.table ?? ''}`.trim() : t(o.type === 'togo' ? 'To go' : 'Here'))
const picks = (l: OrderLine): Row[] => l.picks.map((p) => ({ text: `   ${t(p)}` }))

export function billRows(o: Order, shop: Shop): Row[] {
  const b = o.bill
  if (!b || !o.billNo || !o.paidAt) throw new Error('order is not paid')
  const rows: Row[] = [{ text: shop.name, center: true, bold: true, size: 2 }]
  if (shop.address) rows.push({ text: shop.address, center: true })
  rows.push(
    { rule: true },
    { text: `${t('Receipt')} ${o.billNo}`, right: `${date(o.paidAt)} ${time(o.paidAt)}` },
    { text: `${t('Order')} ${o.token}`, right: servesFood(shop) ? where(o) : '' },
    { rule: true },
  )
  o.lines.forEach((l, i) => rows.push({ text: `${l.qty} ${l.name}`, right: plain(b.lines[i].net) }, ...picks(l)))
  rows.push({ rule: true })
  if (b.rates.length) rows.push({ text: t('Subtotal'), right: plain(b.taxable) })
  b.rates.forEach((r) => rows.push({ text: `${t('Tax')} ${r.rate}%`, right: plain(r.tax) }))
  rows.push({ text: t('Total').toUpperCase(), right: money(b.total), bold: true, size: 2 })
  for (const p of o.payments ?? []) {
    if (p.method === 'qr') rows.push({ text: t('Paid by QR'), right: plain(p.amount) })
    else rows.push({ text: t('Cash'), right: plain(p.given ?? p.amount) }, { text: t('Change'), right: plain((p.given ?? p.amount) - p.amount) })
  }
  rows.push({ rule: true }, { text: t('Thank you, come again'), center: true })
  return rows
}

export function kitchenRows(o: Pick<Order, 'token' | 'type' | 'table'>, lines: OrderLine[], at = Date.now()): Row[] {
  return [
    { text: t('Kitchen').toUpperCase(), center: true, bold: true },
    { text: String(o.token), center: true, size: 3, bold: true },
    { text: `${where(o)}  ${time(at)}`, center: true },
    { rule: true },
    ...lines.flatMap((l): Row[] => [{ text: `${l.qty} x ${l.name}`, bold: true, size: 2 }, ...picks(l)]),
    { rule: true },
    { text: t(lines.reduce((s, l) => s + l.qty, 0) === 1 ? '1 item' : '{n} items', { n: lines.reduce((s, l) => s + l.qty, 0) }), center: true },
  ]
}

export type DayStats = { total: number; orders: number; qr: number; cash: number; top: [string, number][] }

export function dayStats(paid: Order[]): DayStats {
  const sum = (m: 'qr' | 'cash') => paid.flatMap((o) => o.payments ?? []).filter((p) => p.method === m).reduce((s, p) => s + p.amount, 0)
  const counts = new Map<string, number>()
  paid.forEach((o) => o.lines.forEach((l) => counts.set(l.name, (counts.get(l.name) ?? 0) + l.qty)))
  return {
    total: paid.reduce((s, o) => s + (o.bill?.total ?? 0), 0),
    orders: paid.length,
    qr: sum('qr'),
    cash: sum('cash'),
    top: [...counts].sort((a, b) => b[1] - a[1]).slice(0, 5),
  }
}

export function dayRows(shop: Shop, c: DayClose, s: DayStats): Row[] {
  const diff = c.counted - c.expected
  return [
    { text: shop.name, center: true, bold: true, size: 2 },
    { text: `${t('Day closed')} ${c.day}`, center: true },
    { rule: true },
    { text: t('Total'), right: money(s.total), bold: true, size: 2 },
    { text: t(s.orders === 1 ? '1 order' : '{n} orders', { n: s.orders }), right: '' },
    { text: 'QR', right: plain(s.qr) },
    { text: t('Cash'), right: plain(s.cash) },
    { rule: true },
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

// Day CSV for the accountant: one row per receipt
export function dayCsv(paid: Order[]): string {
  const esc = (v: string | number) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v))
  const head = ['Receipt', 'Date', 'Time', 'Order', 'Items', 'Subtotal', 'Tax', 'Total', 'Paid by']
  const rows = paid.map((o) => {
    const b = o.bill!
    const items = o.lines.map((l) => `${l.qty} ${l.name}`).join('; ')
    return [o.billNo!, o.day, time(o.paidAt!), o.token, items, b.taxable / 100, b.tax / 100, b.total / 100, (o.payments ?? []).map((p) => p.method.toUpperCase()).join('+')]
  })
  return [head, ...rows].map((r) => r.map(esc).join(',')).join('\r\n')
}
