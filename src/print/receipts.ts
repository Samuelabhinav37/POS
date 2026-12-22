// Receipts as plain rows. render.ts draws them for the printer and the screen; rowsToText is for sharing.
import type { CashMove, DayClose, Order, OrderLine, Payment, Refund, Shop } from '../db'
import type { Priced } from '../../shared/money/price'
import { t } from '../i18n'
import { money } from '../menu'
import { cardName } from '../cards'
import { niceCard, tail } from '../gift-cards'
import { discounted, discountName, giftOf, paidOf, priceLines, salesBack, salesOf, servesFood } from '../orders'
import { partOf } from '../split'
import { noOf } from '../till'

export type Row =
  | { text: string; qty?: number; right?: string; center?: boolean; size?: 1 | 2 | 3; bold?: boolean }
  | { rule: true }
  | { qr: string }

const time = (ms: number) => new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
const date = (ms: number) => new Date(ms).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
const plain = (cents: number) => money(cents).replace('$', '')
export const where = (o: Pick<Order, 'type' | 'table'>) => (o.type === 'table' ? `${t('Table')} ${o.table ?? ''}`.trim() : t(o.type === 'togo' ? 'To go' : 'Here'))
const picks = (l: OrderLine): Row[] => [...l.picks.map((p) => ({ text: `   ${t(p)}` })), ...(l.card ? [{ text: `   ${t('Ends in {n}', { n: tail(l.card) })}` }] : [])]

const itemRows = (lines: OrderLine[], b: Priced) => lines.flatMap((l, i): Row[] => [
  { qty: l.qty, text: l.name, right: plain(b.lines[i].gross) }, ...picks(l), ...(l.qty > 1 ? [{ text: `   ${t('{n} each', { n: plain(l.price) })}` }] : []),
])
// Read from top to bottom, every step leads to the total: items, less discount, plus tax, plus tip
const sumRows = (o: Pick<Order, 'discount'>, b: Priced, tip = 0): Row[] => {
  const gross = b.lines.reduce((s, l) => s + l.gross, 0), off = b.lines.reduce((s, l) => s + l.gross - l.net, 0)
  return [
    ...(off || b.tax || tip ? [{ text: t('Subtotal'), right: plain(gross) }] : []),
    ...(off ? [{ text: `${discountName(o.discount)}${o.discount?.kind === '%' && !o.discount.code ? ` ${o.discount.value}%` : ''}`, right: plain(-off) }] : []),
    ...b.rates.map((r) => ({ text: `${t('Tax')} ${r.rate}%`, right: plain(r.tax) })),
    ...(tip ? [{ text: t('Tip'), right: plain(tip) }] : []),
  ]
}

const headRows = (o: Order, shop: Shop, at: number): Row[] => [
  { text: shop.name, center: true, bold: true, size: 2 },
  ...(shop.address ? [{ text: shop.address, center: true }] : []),
  { rule: true },
  { text: o.billNo ? `${t('Receipt')} ${o.billNo}` : t('Receipt'), right: `${date(at)} ${time(at)}` },
  { text: `${t('Order')} ${noOf(o)}`, right: servesFood(shop) ? where(o) : o.who ?? '' },
  { rule: true },
]
export const how = (p: Payment) => (p.method === 'card' ? cardName(p) : p.method === 'qr' ? 'QR' : p.method === 'gift' ? t('Gift card') : t('Cash'))

// The last lines of a receipt: how it was paid, and what came back
// Of a card also the name of its app and its number, as the card companies ask for
const paidRows = (p: Payment): Row[] => p.method === 'card' ? [{ text: cardName(p), right: plain(p.amount) }, ...(p.app ? [{ text: p.app }] : []), ...(p.aid ? [{ text: `AID ${p.aid}` }] : [])]
  : p.method === 'qr' ? [{ text: t('Paid by QR'), right: plain(p.amount) }]
  : p.method === 'gift' ? [{ text: `${t('Gift card')} ${tail(p.card)}`, right: plain(p.amount) }, { text: t('Left on the card'), right: plain(p.left ?? 0) }]
  : [{ text: t('Cash'), right: plain(p.given ?? p.amount) }, { text: t('Change'), right: plain((p.given ?? p.amount) - p.amount) }]

// The card itself, to print or send
export const cardRows = (l: OrderLine, shop: Shop): Row[] => [
  { text: shop.name, center: true, bold: true, size: 2 }, { text: t('Gift card'), center: true },
  { text: money(l.price).replace('.00', ''), center: true, bold: true, size: 3 },
  { qr: l.card! }, { text: niceCard(l.card!), center: true, bold: true, size: 2 }, { text: t('Never expires'), center: true },
]

// The receipt of one guest: their own things when the bill was split by item, else the whole bill and their part of it
export function partRows(o: Order, index: number, shop: Shop): Row[] {
  const p = o.payments![index], b = o.bill ?? priceLines(o.lines, shop, o.discount, o.type), base = p.amount - (p.tip ?? 0)
  const mine = partOf(o, p), name = p.guest === undefined ? t('Your part') : t('Guest {n}', { n: p.guest + 1 })
  const rows = headRows(o, shop, p.at ?? o.paidAt!)
  if (mine?.length) {
    const cut = (of: 'gross' | 'net' | 'tax') => mine.map((m) => (b.lines[m.line][of] / o.lines[m.line].qty) * (m.qty / m.of))
    const sum = (n: number[]) => n.reduce((s, x) => s + x, 0)
    const gross = cut('gross').map(Math.round), off = Math.round(sum(cut('gross')) - sum(cut('net')))
    // Rounding cents go to the tax, or to the biggest line where there is none, so the receipt adds up
    // A gift card for the whole table came off everyone's part
    const table = o.payments!.some((x) => x.method === 'gift' && x.guest === undefined) ? Math.max(0, Math.round(sum(cut('net')) + sum(cut('tax'))) - base) : 0
    let tax = base + table - sum(gross) + off
    if (sum(cut('tax')) < 1) { gross[gross.indexOf(Math.max(...gross))] += tax; tax = 0 }
    mine.forEach((m, i) => rows.push({ qty: m.of > 1 ? undefined : m.qty, text: m.of > 1 ? `   ${m.name}, ${m.qty}/${m.of}` : m.name, right: plain(gross[i]) }, ...m.picks.map((x) => ({ text: `   ${t(x)}` }))))
    rows.push({ rule: true })
    if (off || tax || p.tip || table) rows.push({ text: t('Subtotal'), right: plain(sum(gross)) })
    if (off) rows.push({ text: discountName(o.discount), right: plain(-off) })
    if (tax) rows.push({ text: t('Tax'), right: plain(tax) })
    if (table) rows.push({ text: t('Gift card'), right: plain(-table) })
  } else rows.push(...itemRows(o.lines, b), { rule: true }, ...sumRows(o, b), { text: t('Bill'), right: plain(b.total) }, { rule: true }, { text: o.split?.mode === 'even' ? `${name} ${t('of {n}', { n: o.split.guests })}` : name, right: plain(base) })
  if (p.tip) rows.push({ text: t('Tip'), right: plain(p.tip) })
  rows.push({ text: t('Total'), right: money(p.amount), bold: true, size: 2 }, { rule: true }, ...paidRows(p))
  rows.push({ rule: true }, { text: t('Thank you, come again'), center: true })
  return rows
}

export function billRows(o: Order, shop: Shop, refunds: Refund[] = []): Row[] {
  const b = o.bill
  if (!b || !o.billNo || !o.paidAt) throw new Error('order is not paid')
  const rows = headRows(o, shop, o.paidAt)
  rows.push(...itemRows(o.lines, b), { rule: true })
  const total = b.total + (o.tip ?? 0)
  rows.push(...sumRows(o, b, o.tip), { text: t('Total'), right: money(total), bold: true, size: 2 }, { rule: true })
  const split = (o.payments?.length ?? 0) > 1
  for (const p of o.payments ?? []) {
    if (split && p.guest === undefined && p.method !== 'qr') rows.push(...paidRows(p))
    else if (split) rows.push({ text: `${p.guest === undefined ? '' : `${t('Guest {n}', { n: p.guest + 1 })}, `}${how(p)}`, right: plain(p.amount) })
    else rows.push(...paidRows(p))
  }
  for (const r of refunds) {
    const tax = r.lines.reduce((s, l) => s + l.tax, 0)
    rows.push({ rule: true }, { text: `${t('Refund')} ${new Date(r.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`, bold: true })
    rows.push(...r.lines.map((l): Row => ({ qty: l.qty, text: l.name, right: plain(-l.net) })))
    if (tax) rows.push({ text: t('Tax'), right: plain(-tax) })
    if (r.tip) rows.push({ text: t('Tip'), right: plain(-r.tip) })
    rows.push({ text: r.charge ? t('Back on {card}', { card: cardName(o.payments!.find((p) => p.charge === r.charge) ?? {}) }) : t(r.method === 'qr' ? 'Paid back by QR' : r.method === 'gift' ? 'Back on the gift card' : 'Paid back in cash'), right: plain(-r.amount), bold: true })
  }
  if (refunds.length) rows.push({ text: t('You paid'), right: money(refunds.reduce((s, r) => s - r.amount, total)), bold: true, size: 2 })
  rows.push({ rule: true }, { text: t('Thank you, come again'), center: true })
  return rows
}

// What a table is asked to pay, before it has
export function checkRows(o: Order, shop: Shop): Row[] {
  const b = priceLines(o.lines, shop, o.discount, o.type)
  return [
    { text: shop.name, center: true, bold: true, size: 2 },
    { text: `${where(o)}, ${t('order')} ${noOf(o)}`, center: true },
    { rule: true },
    ...itemRows(o.lines, b),
    { rule: true },
    ...sumRows(o, b),
    ...(paidOf(o) ? [{ text: t('Paid'), right: plain(-paidOf(o)) }] : []),
    { text: t('To pay'), right: money(b.total - paidOf(o)), bold: true, size: 2 },
  ]
}

export function kitchenRows(o: Pick<Order, 'token' | 'till' | 'type' | 'table' | 'note'>, lines: OrderLine[], at = Date.now()): Row[] {
  return [
    { text: t('Kitchen').toUpperCase(), center: true, bold: true },
    { text: noOf(o), center: true, size: 3, bold: true },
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
  orders: number; qr: number; cash: number; gift: number; card: number // money that came in, tips in, refunds off
  cardTips: number // the part of the tips that is with Stripe, not in the drawer
  tips: number; discounts: number; refunds: number
  giftSold: number // paid for cards that are still to be spent
  profit?: number; allCosted: boolean // on the items that have a cost; missing when none has
  top: [string, number][]
}

// `taken` = the money that came in on these days, also from tables that have paid only a part
export function dayStats(paid: Order[], refunds: Refund[] = [], taken = paid.flatMap((o) => o.payments ?? [])): DayStats {
  const sum = (m: Payment['method']) => taken.filter((p) => p.method === m).reduce((s, p) => s + p.amount, 0)
    - refunds.filter((r) => r.method === m).reduce((s, r) => s + r.amount, 0)
  const counts = new Map<string, number>()
  paid.forEach((o) => o.lines.filter((l) => !l.gift).forEach((l) => counts.set(l.name, (counts.get(l.name) ?? 0) + l.qty)))
  const sold = paid.flatMap((o) => o.lines.map((l, i) => ({ cost: l.cost, qty: l.qty, net: o.bill!.lines[i].net, gift: l.gift }))).filter((l) => !l.gift)
  const costed = sold.filter((l) => l.cost !== undefined)
  const back = refunds.flatMap((r) => r.lines.filter((l) => l.cost !== undefined).map((l) => l.net - (r.restocked ? l.cost! * l.qty : 0)))
  return {
    total: paid.reduce((s, o) => s + salesOf(o), 0) - refunds.reduce((s, r) => s + salesBack(r), 0),
    orders: paid.length,
    qr: sum('qr'),
    cash: sum('cash'),
    gift: sum('gift'),
    card: sum('card'),
    cardTips: taken.reduce((s, p) => s + (p.method === 'card' ? p.tip ?? 0 : 0), 0) - refunds.reduce((s, r) => s + (r.method === 'card' ? r.tip : 0), 0),
    giftSold: paid.reduce((s, o) => s + giftOf(o.lines), 0) - refunds.reduce((s, r) => s + r.amount - r.tip - salesBack(r), 0),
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
    ...some('Card', s.card),
    { text: t('Cash'), right: plain(s.cash) },
    { text: 'QR', right: plain(s.qr) },
    ...some('Gift cards used', s.gift), ...some('Gift cards sold', s.giftSold),
    ...(s.tips !== s.cardTips ? some('Tips', s.tips) : []), ...some('Tips on cards', s.cardTips), ...some('Discounts', s.discounts), ...some('Refunds', s.refunds),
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
  rows.flatMap((r) => ('qr' in r ? [] : 'rule' in r ? '----------------' : `${r.qty === undefined ? '' : `${r.qty} `}${r.text}${r.right === undefined ? '' : `  ${r.right}`}`)).join('\n')

// CSV for the accountant: one row per receipt, and one with minus amounts per refund
// `name` finds people; their columns are only there when somebody has a PIN
export function dayCsv(paid: Order[], refunds: Refund[] = [], name: (id?: string) => string | undefined = () => undefined): string {
  // a leading = + - or @ in typed text would run as a formula in Excel
  const esc = (v: string | number) => { const s = typeof v === 'string' && /^[=+\-@]/.test(v) ? `'${v}` : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
  const head = ['Receipt', 'Date', 'Time', 'Order', 'Items', 'Discount', 'Subtotal', 'Tax', 'Total', 'Tip', 'Paid by']
  const team = paid.some((o) => o.by) || refunds.some((r) => r.by)
  const who = (by?: string, ok?: string) => (team ? [name(by) ?? '', name(ok) ?? ''] : [])
  if (team) head.push('Person', 'Approved by')
  const gifts = paid.some((o) => giftOf(o.lines)) // sold cards are not sales, so they stand apart
  if (gifts) head.push('Gift cards sold')
  const by = (m: Payment['method']) => (m === 'gift' ? 'GIFT CARD' : m.toUpperCase())
  const items = (lines: { qty: number; name: string }[]) => lines.map((l) => `${l.qty} ${l.name}`).join('; ')
  const rows = paid.map((o) => {
    const b = o.bill!
    return [o.billNo!, o.day, time(o.paidAt!), o.till ? noOf(o) : o.token, items(o.lines), discounted(o) / 100, (b.taxable - giftOf(o.lines)) / 100, b.tax / 100, salesOf(o) / 100, (o.tip ?? 0) / 100, [...new Set(o.payments?.map((p) => by(p.method)))].join('+'), ...who(o.by, o.discount?.ok), ...(gifts ? [giftOf(o.lines) / 100] : [])]
  })
  const back = refunds.map((r) => {
    const card = r.lines.reduce((s, l) => s + (l.gift ? l.net : 0), 0), net = r.lines.reduce((s, l) => s + l.net, -card), tax = r.lines.reduce((s, l) => s + l.tax, 0)
    return [`${r.billNo} refund`, r.day, time(r.at), '', items(r.lines), 0, -net / 100, -tax / 100, -(net + tax) / 100, -r.tip / 100, by(r.method), ...who(r.by, r.ok), ...(gifts ? [-card / 100] : [])]
  })
  return [head, ...rows, ...back].map((r) => r.map(esc).join(',')).join('\r\n')
}
