import { Dexie, type EntityTable } from 'dexie'
import type { Priced } from '../shared/money/price'

export type Choice = { name: string; price: number } // price in paise, added to the item
export type Option = { name: string; choices: Choice[]; multi?: boolean }
export type Item = { id: string; name: string; price: number; rate: number; group: string; sort: number; options?: Option[]; hidden?: boolean }

export type OrderLine = { key: string; itemId: string; name: string; price: number; qty: number; rate: number; picks: string[] }
export type Payment = { method: 'upi' | 'cash'; amount: number; given?: number }
export type OrderType = 'counter' | 'table' | 'parcel'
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
export type Shop = {
  name: string
  address: string
  upi: string
  gstin: string
  gst: boolean
  lang: 'en' | 'hi'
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

export const getShop = async () => (await db.kv.get('shop'))?.value as Shop | undefined
export const saveShop = (shop: Shop) => db.kv.put({ key: 'shop', value: shop })
