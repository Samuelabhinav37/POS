import { db, firstCounts, nameItems, type Order, type Shop, type Ticket } from './db'
import { validQr } from './menu'

type Tables = Record<string, Record<string, unknown>[]>
export type Backup = { app: 'pos'; format: 1; version: number; at: number; tables: Tables }
const saved = () => db.tables.filter((t) => !['link', 'synced', 'outbox', 'bases'].includes(t.name)) // a device's key to the server stays on that device
const SAVED = 'backup' // when this device last saved one
const HERE = [SAVED, 'base'] // not part of the backup

export const lastBackup = async () => (await db.kv.get(SAVED))?.value as number | undefined
export const noteBackup = (at: number) => db.kv.put({ key: SAVED, value: at })

export const makeBackup = (now = Date.now()): Promise<Backup> => db.transaction('r', saved(), async () => {
  const tables: Tables = {}
  for (const t of saved()) tables[t.name] = (await t.toArray()).filter((r) => t.name !== 'kv' || !HERE.includes(r.key as string))
  return { app: 'pos', format: 1, version: db.verno, at: now, tables }
})

const shopIn = (b: Backup) => b.tables.kv.find((r) => r.key === 'shop')?.value as Shop | undefined
export const about = (b: Backup) => ({ name: shopIn(b)!.name, at: b.at, items: b.tables.items.filter((i) => !i.of).length, orders: b.tables.orders.length })

const amounts: Record<string, string[]> = { items: ['price', 'sort'], orders: ['token', 'createdAt'], refunds: ['amount', 'at'], moves: ['n', 'at'], cash: ['amount', 'at'], closes: ['total'], bookings: ['at', 'mins'], tickets: ['at'], customers: ['at'], coupons: ['value', 'at'], cards: ['amount', 'balance', 'at'], cardMoves: ['n', 'left', 'at'], voids: ['token', 'at'] }

// Every row is checked before anything on this device is touched
export function readBackup(text: string): Backup {
  let b: Backup
  try { b = JSON.parse(text) } catch { throw new Error('This is not a backup file') }
  if (b?.app !== 'pos' || b.format !== 1 || typeof b.at !== 'number' || typeof b.tables !== 'object' || !b.tables) throw new Error('This is not a backup file')
  if (b.version > db.verno) throw new Error('This backup is from a newer version, update first')
  if (b.version < 6) b.tables.tickets ??= [] // backups start at version 5; 6 only added this table
  if (b.version < 7) for (const k of b.tables.tickets ?? []) if (Array.isArray(k?.items)) nameItems(k as unknown as Ticket)
  if (b.version < 8) b.tables.customers ??= []
  if (b.version < 9) b.tables.coupons ??= []
  if (b.version < 10) { b.tables.cards ??= []; b.tables.cardMoves ??= [] }
  if (b.version < 13) b.tables.charges ??= []
  if (b.version < 14) b.tables.voids ??= []
  const bad = () => { throw new Error('This backup is damaged') }
  for (const t of saved()) {
    const rows = b.tables[t.name], key = t.schema.primKey.keyPath as string
    if (!Array.isArray(rows)) bad()
    const keys = new Set()
    for (const r of rows) {
      const k = r?.[key]
      if ((typeof k !== 'string' && typeof k !== 'number') || keys.has(k) || amounts[t.name]?.some((f) => !Number.isFinite(r[f]))) bad()
      keys.add(k)
    }
  }
  if (b.tables.orders.some((o) => !Array.isArray(o.lines) || (o.status === 'paid' && (!o.bill || !Array.isArray(o.payments))))) bad()
  if (b.tables.voids.some((v) => !Array.isArray(v.lines))) bad()
  if (b.tables.tickets.some((k) => !Array.isArray(k.items))) bad()
  const shop = shopIn(b)
  if (!shop || typeof shop.name !== 'string' || !shop.name.trim() || !['cafe', 'restaurant', 'shop', 'salon'].includes(shop.kind) || !Number.isFinite(shop.taxRate)) bad()
  if (shop!.taxes && (!Array.isArray(shop!.taxes) || shop!.taxes.some((x) => typeof x?.id !== 'string' || typeof x.name !== 'string' || !Number.isFinite(x.rate) || x.rate < 0 || x.rate >= 100))) bad()
  if (shop!.qr && !validQr(shop!.qr)) shop!.qr = ''
  return b
}

// All or nothing: when one row fails, the device keeps what it had
export const restoreBackup = (b: Backup) => db.transaction('rw', saved(), async () => {
  for (const t of saved()) {
    await t.clear()
    await t.bulkPut(t.name === 'orders' ? (b.tables.orders as Order[]).map((o) => ({ ...o, charge: undefined })) : b.tables[t.name]) // a card from back then is long over
  }
  if (b.version < 12) await firstCounts(db)
})
