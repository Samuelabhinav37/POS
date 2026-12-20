// Receipts as plain rows. One renderer (render.ts) draws them for the printer, the screen and WhatsApp text.
import type { DayClose, Order, OrderLine, Shop } from '../db'
import { t } from '../i18n'
import { rupees } from '../menu'

export type Row =
  | { text: string; right?: string; center?: boolean; size?: 1 | 2 | 3; bold?: boolean }
  | { rule: true }

const time = (ms: number) => new Date(ms).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
const date = (ms: number) => new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
const money = (p: number) => rupees(p).replace('₹', '')
const where = (o: Pick<Order, 'type' | 'table'>) => (o.type === 'table' ? `${t('Table')} ${o.table ?? ''}`.trim() : t(o.type === 'parcel' ? 'Parcel' : 'Counter'))
const picks = (l: OrderLine): Row[] => l.picks.map((p) => ({ text: `   ${t(p)}` }))

export function billRows(o: Order, shop: Shop): Row[] {
  const b = o.bill
  if (!b || !o.billNo || !o.paidAt) throw new Error('order is not paid')
  const rows: Row[] = [{ text: shop.name, center: true, bold: true, size: 2 }]
  if (shop.address) rows.push({ text: shop.address, center: true })
  if (shop.gst && shop.gstin) rows.push({ text: `GSTIN ${shop.gstin}`, center: true })
  // Rule 46 tax invoice when charging GST; rule 49 bill of supply for a registered shop that does not
  if (shop.gst) rows.push({ text: 'TAX INVOICE', center: true })
  else if (shop.gstin) rows.push({ text: 'BILL OF SUPPLY', center: true })
  rows.push(
    { rule: true },
    { text: `${t('Bill')} ${o.billNo}`, right: `${date(o.paidAt)} ${time(o.paidAt)}` },
    { text: `${t('Token')} ${o.token}`, right: where(o) },
    { rule: true },
  )
  o.lines.forEach((l, i) => rows.push({ text: `${l.qty} ${l.name}`, right: money(b.lines[i].net) }, ...picks(l)))
  rows.push({ rule: true })
  if (shop.gst) {
    rows.push({ text: 'Taxable', right: money(b.taxable) })
    b.rates.forEach((r) => rows.push({ text: `CGST ${r.rate / 2}%`, right: money(r.parts[0]) }, { text: `SGST ${r.rate / 2}%`, right: money(r.parts[1]) }))
  }
  if (b.rounding) rows.push({ text: 'Round off', right: money(b.rounding) })
  rows.push({ text: t('Total').toUpperCase(), right: rupees(b.total), bold: true, size: 2 })
  for (const p of o.payments ?? []) {
    if (p.method === 'upi') rows.push({ text: `${t('Paid')} UPI`, right: money(p.amount) })
    else rows.push({ text: `${t('Cash')} ${t('Given')}`, right: money(p.given ?? p.amount) }, { text: t('Give back'), right: money((p.given ?? p.amount) - p.amount) })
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

export type DayStats = { total: number; orders: number; upi: number; cash: number; top: [string, number][] }

export function dayStats(paid: Order[]): DayStats {
  const sum = (m: 'upi' | 'cash') => paid.flatMap((o) => o.payments ?? []).filter((p) => p.method === m).reduce((s, p) => s + p.amount, 0)
  const counts = new Map<string, number>()
  paid.forEach((o) => o.lines.forEach((l) => counts.set(l.name, (counts.get(l.name) ?? 0) + l.qty)))
  return {
    total: paid.reduce((s, o) => s + (o.bill?.total ?? 0), 0),
    orders: paid.length,
    upi: sum('upi'),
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
    { text: t('Total'), right: rupees(s.total), bold: true, size: 2 },
    { text: t('{n} orders', { n: s.orders }), right: '' },
    { text: 'UPI', right: money(s.upi) },
    { text: t('Cash'), right: money(s.cash) },
    { rule: true },
    { text: t('Should be'), right: money(c.expected) },
    { text: t('In drawer'), right: money(c.counted) },
    ...(diff ? [{ text: t(diff < 0 ? 'Short' : 'Extra'), right: money(Math.abs(diff)), bold: true } as Row] : []),
    { rule: true },
    ...s.top.map(([name, n]): Row => ({ text: name, right: String(n) })),
  ]
}

// Plain text for WhatsApp; monospace block keeps the columns
export const rowsToText = (rows: Row[]) =>
  rows.map((r) => ('rule' in r ? '----------------' : r.right !== undefined ? `${r.text}  ${r.right}` : r.text)).join('\n')

// Day CSV for the CA: one row per bill
export function dayCsv(paid: Order[]): string {
  const esc = (v: string | number) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v))
  const head = ['Bill', 'Date', 'Time', 'Token', 'Items', 'Taxable', 'CGST', 'SGST', 'Round off', 'Total', 'Paid by']
  const rows = paid.map((o) => {
    const b = o.bill!
    const cgst = b.rates.reduce((s, r) => s + r.parts[0], 0)
    const sgst = b.rates.reduce((s, r) => s + r.parts[1], 0)
    const items = o.lines.map((l) => `${l.qty} ${l.name}`).join('; ')
    return [o.billNo!, o.day, time(o.paidAt!), o.token, items, b.taxable / 100, cgst / 100, sgst / 100, b.rounding / 100, b.total / 100, (o.payments ?? []).map((p) => p.method.toUpperCase()).join('+')]
  })
  return [head, ...rows].map((r) => r.map(esc).join(',')).join('\r\n')
}
