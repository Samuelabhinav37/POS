import type { FromRows, ToRows } from './rows'

// What travels between the till and a kitchen screen, and how the two halves of a ticket fit together.
// The till owns what is on it (Body), the kitchen what has been made (Mark): neither ever writes the other's half.
export type BodyItem = { id: string; name: string; picks: string[]; qty: number; fresh?: boolean; gone?: boolean }
export type Body = { token: number | string; type: string; table?: string; note?: string; noteFresh?: boolean; at: number; items: BodyItem[] }
// Only what the kitchen needs: no prices, no payments, no customers
export const bodyOf = (k: Body) => JSON.stringify({
  token: k.token, type: k.type, table: k.table, note: k.note, noteFresh: k.noteFresh, at: k.at,
  items: k.items.map((i) => ({ id: i.id, name: i.name, picks: i.picks, qty: i.qty, fresh: i.fresh, gone: i.gone })),
} satisfies Body)
export type End = { at: number; seen: string[]; note?: string } // Done was pressed, looking at these items and this note
export type Mark = { done: Record<string, boolean>; end?: End }
export type Patch = { done?: Record<string, boolean>; end?: End | null } // null = brought back

export const mend = (m: Mark, p: Patch): Mark => {
  const done = { ...m.done, ...p.done }
  if (p.end === undefined) return { ...m, done }
  if (!p.end) return { done }
  for (const id of p.end.seen) if (done[id] === false) delete done[id] // all of it was made, ticked or not
  return { done, end: p.end }
}

type Marked = { items: { id: string; done?: boolean; gone?: boolean }[]; note?: string; doneAt?: number }
// Done only counts for what was seen: something the till added meanwhile opens the ticket again, with the rest ticked off
export function apply<T extends Marked>(k: T, m: Mark): T {
  const saw = (id: string) => !!m.end?.seen.includes(id)
  const over = !!m.end && k.items.every((i) => i.gone || saw(i.id)) && (k.note ?? '') === (m.end.note ?? '')
  const items = k.items.map((i) => ({ ...i, done: (!i.gone && (m.done[i.id] ?? (!over && saw(i.id)))) || undefined }))
  return { ...k, items, doneAt: over ? m.end!.at : undefined }
}

// What this device changed since the mark it knows of
export function diff(k: Marked, m: Mark): Patch | undefined {
  const was = apply(k, m), live = k.items.filter((i) => !i.gone)
  const done = live.filter((i) => !!i.done !== !!was.items.find((w) => w.id === i.id)!.done).map((i) => [i.id, !!i.done] as const)
  const turned = !!k.doneAt !== !!was.doneAt
  if (!done.length && !turned) return
  return { ...(done.length && { done: Object.fromEntries(done) }), ...(turned && { end: k.doneAt ? { at: k.doneAt, seen: live.map((i) => i.id), note: k.note } : null }) }
}

export type Device = { id: string; role: 'till' | 'kitchen'; on: boolean; have: number; name?: string } // have = the last change it has stored; name = the letter of a signed-in till
export type Row = { t: 'row'; id: string; seq: number; b: number; body: string; mark: Mark; n?: number } // b = seq of the last change to the body; n = answers this message of yours
export type FromRoom = Row | { t: 'gone'; id: string; seq?: number } | { t: 'devices'; list: Device[] } | { t: 'ready' } | FromRows
export type ToRoom = { t: 'put'; id: string; body: string } | { t: 'drop'; id: string } | { t: 'mark'; id: string; n: number; patch: Patch } | { t: 'have'; seq: number } | { t: 'check' } | ToRows
export const REMOVED = 4001 // the socket is closed with this when the device is not, or no longer, part of the shop
export const PING = 20_000
