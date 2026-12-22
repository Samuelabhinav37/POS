// The online copy of a shop: the newest version of every record, and nothing about what a record means.
export const TABLES = ['shop', 'items', 'orders', 'closes', 'refunds', 'moves', 'cash', 'bookings', 'tickets', 'customers', 'coupons', 'cards', 'cardMoves', 'voids']
export type Got = [table: string, key: string, body: string, seq?: number] // key and body are JSON; body '' = deleted
export type Sent = [table: string, key: string, body: string, at: number, was?: number] // at = when it was changed; was = the seq of the version it was made from
export type ToRows = { t: 'rows'; n: number; rows: Sent[] } | { t: 'pull'; since: number }
export type FromRows =
  | { t: 'rows'; rows: Got[]; seq: number; page?: true; more?: boolean } // page = answers a pull
  | { t: 'took'; n: number; seq: number; not: Got[]; ok: [key: string, seq: number][] } // not = changed on another till: this is what it is now; ok = the orders that went in
export const MOST_ROWS = 200, MOST_TEXT = 400_000, MOST_ROW = 300_000
export type About = { name: string; orders: number; items: number; last?: number; tills: { id: string; name: string; label?: string }[] }

// The last change wins, by the time it was made: one from yesterday that arrives today does not undo today's.
// An order only when it was made from the version that is here now: two tills must not write over each other's items.
export const wins = (now: { at: number; device: string; seq: number } | undefined, [t, , , at, was]: Sent, device: string) =>
  !now || now.device === device || (t === 'orders' && was !== undefined ? was === now.seq : now.at <= at)
