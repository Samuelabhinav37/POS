import { Dexie, type EntityTable } from 'dexie'
import type { Priced } from '../shared/money/price'

export type Choice = { name: string; price: number } // price in cents, added to the item
export type Option = { name: string; choices: Choice[]; multi?: boolean }
export type Item = { id: string; name: string; price: number; taxFree?: boolean; group: string; sort: number; options?: Option[]; hidden?: boolean; soldOut?: boolean }

export type OrderLine = { key: string; itemId: string; name: string; price: number; qty: number; taxFree?: boolean; picks: string[] }
export type Payment = { method: 'qr' | 'cash'; amount: number; given?: number }
export type OrderType = 'here' | 'togo' | 'table'
export type Order = {
  id: string
  day: string // shop day, YYYY-MM-DD local
  token: number
  type: OrderType
  table?: string
  lines: OrderLine[]
  sent: Record<string, number> // qty already on a kitchen ticket, by line key
  status: 'open' | 'paid'
  createdAt: number
  paidAt?: number
  billNo?: string
  payments?: Payment[]
  bill?: Priced // frozen at payment; paid orders never change
}
export type DayClose = { day: string; expected: number; counted: number; total: number; orders: number; closedAt: number }
export type Kind = 'cafe' | 'restaurant' | 'shop' | 'salon'
export type Shop = {
  kind: Kind
  name: string
  address: string
  qr: string // the shop's own payment link, shown as a QR; empty = no QR
  taxRate: number // sales tax percent, up to 4 decimals
  paper: 58 | 80
  kitchen: boolean
  printer: 'bluetooth' | 'system' | 'none'
}
type Kv = { key: string; value: unknown }

export const db = new Dexie('pos') as Dexie & {
  items: EntityTable<Item, 'id'>
  orders: EntityTable<Order, 'id'>
  closes: EntityTable<DayClose, 'day'>
  kv: EntityTable<Kv, 'key'>
}

db.version(1).stores({
  items: 'id, sort',
  orders: 'id, day, status, billNo',
  closes: 'day',
  kv: 'key',
})
// Version 1 held rupee test data that would read as dollars. No shop ever used it, so start clean.
db.version(2).stores({}).upgrade((tx) => Promise.all(['items', 'orders', 'closes', 'kv'].map((n) => tx.table(n).clear())))

export const getShop = async () => (await db.kv.get('shop'))?.value as Shop | undefined
export const saveShop = (shop: Shop) => db.kv.put({ key: 'shop', value: shop })
