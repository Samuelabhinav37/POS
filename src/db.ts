import { Dexie, type EntityTable, type Table as Rows } from 'dexie'
import type { Priced } from '../shared/money/price'
import type { CardsInfo, CardState } from '../shared/cards'
import type { Device, Mark, Patch } from '../shared/ticket'
import { fromLibrary, LIBRARY, slug } from './library'
import { newId, outbox, type Out } from './outbox'

export type Choice = { name: string; price: number } // price in cents, added to the item
export type Option = { name: string; choices: Choice[]; multi?: boolean; usual?: string // usual = what you get without asking; not printed
  halves?: boolean // each choice can go on the left or right half, for half its price
  when?: string // only asked once this choice of another option is picked
}
export type Sizes = { rows: string[]; cols: string[] } // rows = colors, may be empty; cols = sizes
export type Item = { id: string; name: string; price: number; taxFree?: boolean; tax?: string; group: string; sort: number; options?: Option[]; hidden?: boolean; soldOut?: boolean
  stock?: number // missing = not counted
  code?: string // barcode, 13 digits (8 for EAN-8)
  cal?: number; ingredients?: string; allergens?: string[]
  cost?: number; supplier?: string // what the shop pays for one, in cents, and to whom
  lowAt?: number; reorder?: number // warn at this many left; how many to buy
  sizes?: Sizes // sold by size: every size is an item of its own, with its own stock and barcode
  of?: string; pick?: string // such a size: the item it belongs to, and which one, "Black, M"
  mins?: number // how long a service takes
  typical?: boolean // the food facts are typical values nobody has checked yet
}

export type OrderLine = { key: string; itemId: string; name: string; price: number; qty: number; taxFree?: boolean; tax?: string; picks: string[]; cost?: number
  gift?: true; card?: string // a gift card being sold, and its code: scanned from a printed one, else made when it is paid
} // itemId '' = an amount typed in at the till, or a gift card
export type Discount = { kind: '%' | '$'; value: number; ok?: string; coupon?: string; code?: string } // percent, or cents off the order; ok = the owner who allowed it; or the coupon it came from
// amount = everything handed over for the bill, tip in. Split bills also keep who paid, when, and the tip of each.
export type Method = 'qr' | 'cash' | 'gift' | 'card'
// card = the code of a gift card. charge and what follows = a bank card: our number of the payment at Stripe, and what a receipt has to say about it
export type Payment = { method: Method; charge?: string; brand?: string; last4?: string; app?: string; aid?: string; card?: string; left?: number; amount: number; given?: number; tip?: number; guest?: number; at?: number; till?: string }
// A card payment on its way. On the order, for every till to see; and by itself on the till that looks after it, with how it stands.
export type Charge = { id: string; orderId: string; amount: number; tip: number; reader: string; name: string; part?: { guest?: number; rest?: true }; by?: string; at: number // tip = the amount the reader counts a tip on, 0 = it does not ask
  want?: 'charge' | 'cancel'; state?: CardState['state']; since?: number; lostAt?: number } // want = what the server still has to be told; lostAt = since when it does not answer
export type SplitBy = { mode: 'even' | 'item' | 'amount'; guests: number; who: Record<string, number[]> } // who = guests of each thing on the order
export type OrderType = 'here' | 'togo' | 'table'
export type Order = {
  id: string
  day: string // shop day, YYYY-MM-DD local
  token: number
  till?: string // the letter of the till it was made on; missing = the first, everywhere
  on?: string; onBy?: string // on the screen of this till now, and of whom
  clash?: string; less?: OrderLine[] // made because this other order was changed on two tills, see settle.ts; less = what was taken off there
  added?: { till: string; lines: OrderLine[] } // and what that other till added to it
  twice?: true // money was taken for the same things on another till too
  roots?: string[] // orders it was joined with or split from: their kitchen tickets are its tickets
  type: OrderType
  table?: string
  lines: OrderLine[]
  discount?: Discount
  note?: string
  sentNote?: string // note already on a kitchen ticket
  tip?: number
  sent: Record<string, number> // qty already on a kitchen ticket, by line key
  status: 'open' | 'paid'
  who?: string // the customer's name
  customer?: string // when they are on the list of customers
  booking?: string
  billAt?: number // the table has its bill
  createdAt: number
  paidAt?: number
  billNo?: string
  payments?: Payment[] // on an open order: the guests who have paid so far
  split?: SplitBy
  charge?: Charge // a card is being asked: until that is over nothing on it changes
  by?: string // who took the payment, once staff have PINs
  bill?: Priced // frozen at payment; paid orders never change
}
// What the kitchen screen shows. An order gets another ticket when more is sent after the first was finished.
export type TicketItem = { id: string; key: string; name: string; picks: string[]; qty: number; done?: boolean; fresh?: boolean; gone?: boolean } // fresh = added later, gone = taken off the order
export type Ticket = { id: string; orderId: string; token: number | string; till?: string; type: OrderType; table?: string; note?: string; noteFresh?: boolean; at: number; doneAt?: number; items: TicketItem[] }
// Paid orders never change: a refund is a record of its own that points at the order
export type RefundLine = { key: string; itemId: string; name: string; qty: number; net: number; tax: number; cost?: number; gift?: string } // gift = the card that was given back
export type Refund = { id: string; orderId: string; billNo: string; day: string; at: number; lines: RefundLine[]; tip: number; amount: number; method: Method; card?: string; charge?: string; reason: string; restocked: boolean; by?: string; ok?: string; soldBy?: string; till?: string } // who did it, the owner who allowed it, and whose sale it was
// Every change of a counted item: n is the change, stock what was left after it
export type Move = { id: string | number; itemId: string; name: string; day: string; at: number; kind: 'sale' | 'refund' | 'delivery' | 'waste' | 'count'; n: number; stock: number; why?: string; cost?: number }
// Cash put in or taken out by hand. start = what the drawer opens with, from that day on until changed
export type CashMove = { id: string; day: string; at: number; amount: number; what: string; start?: boolean; by?: string; ok?: string; till?: string }
export type DayClose = { day: string; till?: string; // day has the till behind it, but for the first: "2026-12-22 B"
  expected: number; counted: number; total: number; orders: number; closedAt: number; by?: string }
// at = minutes after midnight
export type Booking = { id: string; day: string; at: number; mins: number; staff: string; itemId: string; service: string; name: string; customer?: string; status: 'booked' | 'here' | 'paid' | 'noshow'; orderId?: string }
// okAt = when they said yes to messages from the shop; missing = never. seen = their last sale
export type Customer = { id: string; name: string; phone?: string; email?: string; note?: string; okAt?: number; at: number; seen?: number }
// until = last day it works; once = once for each customer; max = how often in all. How often it was used is counted from the orders.
export type Coupon = { id: string; code: string; kind: '%' | '$'; value: number; until?: string; once?: boolean; max?: number; stopped?: number; at: number }
// The id is the code on the card. A balance is money the shop owes: a sale when it is spent, not when the card is sold.
export type GiftCard = { id: string; amount: number; balance: number; at: number }
// Every change of a balance: n is the change, left what was on it after. cash = paid out, void = the card itself was refunded
export type CardMove = { id: string | number; card: string; day: string; at: number; kind: 'sold' | 'used' | 'refund' | 'cash' | 'void'; n: number; left: number; orderId?: string; by?: string; ok?: string }
// What came off an order after it was saved, without being paid: some of it, or all of it when the order was deleted. ok = the owner who allowed it
export type VoidLine = { name: string; picks: string[]; qty: number; price: number; ok?: string }
export type Void = { id: string; orderId: string; token: number; till?: string; day: string; at: number; lines: VoidLine[]; all?: true; by?: string }
export type Staff = { id: string; name: string; gone?: boolean; role?: 'owner' | 'staff'; pin?: string } // gone = no new bookings, old ones keep their column; pin = scrambled, see people.ts
export type Table = { name: string; x: number; y: number; w: number; h: number; round?: boolean; kind?: 'bar' | 'wall' } // on a floor of 14 by 10; the name is the only one like it in the shop
export type Floor = { name: string; tables: Table[] }
export type Tax = { id: string; name: string; rate: number; here?: true } // here = not charged on to go orders
export type Kind = 'cafe' | 'restaurant' | 'shop' | 'salon'
export type Shop = {
  kind: Kind
  name: string
  address: string
  qr: string // the shop's own payment link, shown as a QR; empty = no QR
  taxRate: number // sales tax percent, up to 4 decimals
  taxHere?: true // not charged on to go orders
  taxes?: Tax[] // the others; an item with an id that is not here has the usual one
  paper: 58 | 80
  kitchen: boolean
  printer: 'bluetooth' | 'system' | 'none'
  floors?: Floor[] // missing = one floor, with `tables`
  tables?: Table[] // from before there were floors; missing = the starting layout
  staff?: Staff[]
  recovery?: string // scrambled code for an owner who forgot their PIN
  hours?: [number, number] // open and close, minutes after midnight
  autoBackup?: boolean // missing = on
  tills?: Record<string, string> // names of the tills, by letter
  cards?: CardsInfo // as Stripe last had it, so a till knows its reader
  tips?: boolean // missing = asked everywhere but in a shop
}
// This device's place among the shop's devices, once there is a kitchen screen
export type Link = { id: 'me'; role: Device['role']; shop: string; key: string; seq: number; devices: Device[]; on: boolean; offAt?: number // see link.ts
  until?: number // a code is waiting to be typed in
  removed?: boolean
  email?: string // the owner is signed in: this till keeps the online copy
  data?: number; sale?: number // how far it has the online copy; when the last sale in it was paid
  till?: string // the letter of this one
  lostAt?: number // since when the server cannot be reached
  filling?: number // a new device still fetching the shop, with this many orders
}
export type Synced = { id: string; body: string; mark: Mark; b: number; got: number; out: { n: number; patch: Patch }[] } // a ticket as the server has it; out = marks not confirmed yet
// An order as the server has it: what a change here was made from. past = the versions that are in it; tries = sent, and not answered yet
export type Base = { id: string; seq: number; past?: string[]; body?: Order; tries?: { v: string; body?: Order }[] }
type Kv = { key: string; value: unknown }

export const db = new Dexie('pos') as Dexie & {
  items: EntityTable<Item, 'id'>
  orders: EntityTable<Order, 'id'>
  closes: EntityTable<DayClose, 'day'>
  kv: EntityTable<Kv, 'key'>
  refunds: EntityTable<Refund, 'id'>
  moves: EntityTable<Move, 'id'>
  cash: EntityTable<CashMove, 'id'>
  bookings: EntityTable<Booking, 'id'>
  tickets: EntityTable<Ticket, 'id'>
  customers: EntityTable<Customer, 'id'>
  coupons: EntityTable<Coupon, 'id'>
  cards: EntityTable<GiftCard, 'id'>
  cardMoves: EntityTable<CardMove, 'id'>
  voids: EntityTable<Void, 'id'>
  link: EntityTable<Link, 'id'>
  synced: EntityTable<Synced, 'id'>
  outbox: Rows<Out, [string, string | number]>
  bases: EntityTable<Base, 'id'>
  charges: EntityTable<Charge, 'id'>
}

db.version(1).stores({
  items: 'id, sort',
  orders: 'id, day, status, billNo',
  closes: 'day',
  kv: 'key',
})
// Version 1 held rupee test data that would read as dollars. No shop ever used it, so start clean.
db.version(2).stores({}).upgrade((tx) => Promise.all(['items', 'orders', 'closes', 'kv'].map((n) => tx.table(n).clear())))

// Barcodes, stock and food facts. Items from the old sample menu get the library's facts and choices, which nobody could edit before.
db.version(3).stores({ items: 'id, sort, code' }).upgrade((tx) => tx.table<Item>('items').toCollection().modify((i) => {
  const r = LIBRARY.find((x) => slug(x.name) === i.id)
  if (r) Object.assign(i, { ...fromLibrary(r), name: i.name, price: i.price, group: i.group })
}))

db.version(4).stores({ refunds: 'id, orderId, day', moves: '++id, itemId, day', cash: 'id, day' })
db.version(5).stores({ items: 'id, sort, code, of', bookings: 'id, day, staff' })
db.version(6).stores({ tickets: 'id, orderId, at' })
export const nameItems = (k: { items: Partial<TicketItem>[] }) => k.items.forEach((i) => { i.id ??= crypto.randomUUID() })
db.version(7).stores({ link: 'id', synced: 'id' }).upgrade((tx) => tx.table('tickets').toCollection().modify(nameItems))
db.version(8).stores({ customers: 'id', orders: 'id, day, status, billNo, customer' })
db.version(9).stores({ coupons: 'id, code', orders: 'id, day, status, billNo, customer, discount.coupon' })
db.version(10).stores({ cards: 'id', cardMoves: '++id, card, day' })
db.version(11).stores({ outbox: '[t+k], n' })
// Stock is the sum of its history from here on. Items counted from the day they were made had no first entry.
export async function firstCounts(of: { table: (name: string) => Rows }) {
  const items = of.table('items') as Rows<Item, string>, moves = of.table('moves') as Rows<Move, string | number>
  const sums = new Map<string, number>(), now = new Date()
  await moves.each((m) => { sums.set(m.itemId, (sums.get(m.itemId) ?? 0) + m.n) })
  const first = (await items.toArray()).flatMap((i): Move[] => { const n = (i.stock ?? 0) - (sums.get(i.id) ?? 0); return i.stock === undefined || !n ? [] : [{ id: newId(), itemId: i.id, name: i.name, day: now.toLocaleDateString('en-CA'), at: now.getTime(), kind: 'count', n, stock: i.stock, cost: i.cost }] })
  await moves.bulkAdd(first)
}
db.version(12).stores({ bases: 'id', orders: 'id, day, status, billNo, customer, discount.coupon, *roots' }).upgrade((tx) => firstCounts(tx))
db.version(13).stores({ charges: 'id' })
db.version(14).stores({ voids: 'id, day' })
db.use(outbox)

export const blankShop: Shop = { kind: 'cafe', name: '', address: '', qr: '', taxRate: 0, paper: 80, kitchen: true, printer: 'none' }
// A shop saved by the first versions has no kind, tax rate or payment link. What is missing is filled in and saved, so a backup has it too.
export async function getShop(): Promise<Shop | undefined> {
  const old = (await db.kv.get('shop'))?.value as Partial<Shop> | undefined
  if (!old) return
  const known = Object.fromEntries(Object.entries(old).filter(([, v]) => v !== undefined && v !== null))
  const shop: Shop = { ...blankShop, ...known }
  if (!['cafe', 'restaurant', 'shop', 'salon'].includes(shop.kind)) shop.kind = blankShop.kind
  if (!['bluetooth', 'system', 'none'].includes(shop.printer)) shop.printer = blankShop.printer
  if (!Number.isFinite(shop.taxRate)) shop.taxRate = blankShop.taxRate
  if ((Object.keys(blankShop) as (keyof Shop)[]).some((k) => shop[k] !== old[k])) await saveShop(shop)
  return shop
}
// Only what changes, on top of what another till may have changed meanwhile
export const changeShop = (p: Partial<Shop>) => db.transaction('rw', db.kv, async () => { await db.kv.put({ key: 'shop', value: { ...((await db.kv.get('shop'))?.value as Shop), ...p } }) })
export const saveShop = (shop: Shop) => db.kv.put({ key: 'shop', value: shop })
