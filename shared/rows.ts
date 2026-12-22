// The online copy of a shop: the newest version of every record, and nothing about what a record means.
export const TABLES = ['shop', 'items', 'orders', 'closes', 'refunds', 'moves', 'cash', 'bookings', 'tickets', 'customers', 'coupons', 'cards', 'cardMoves']
export type Got = [table: string, key: string, body: string] // key and body are JSON; body '' = deleted
export type Sent = [...Got, at: number] // at = when it was changed
export type ToRows = { t: 'rows'; n: number; rows: Sent[] } | { t: 'pull'; since: number }
export type FromRows =
  | { t: 'rows'; rows: Got[]; seq: number; page?: true; more?: boolean } // page = answers a pull
  | { t: 'took'; n: number; seq: number; not: Got[] } // not = changed later on another till: this is what it is now
export const MOST_ROWS = 200, MOST_TEXT = 400_000, MOST_ROW = 300_000
export type About = { name: string; orders: number; items: number; last?: number; tills: { id: string; name: string }[] }
