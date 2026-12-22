import { db, type Order, type Ticket, type TicketItem } from './db'
import { here, mine as thisTill, noOf, tillOf } from './till'

const MIN = 60_000
export const LATE = { wait: 5, late: 10 } // minutes
export const RECENT = 12 * 60 * MIN // a shop that never opens the screen must not find weeks of tickets on it
export const KEEP = 48 * 60 * MIN
export const age = (t: Pick<Ticket, 'at'>, now: number) => Math.max(0, Math.floor((now - t.at) / MIN))
export const mood = (min: number) => (min >= LATE.late ? 'late' : min >= LATE.wait ? 'wait' : 'ok')

const count = (items: TicketItem[]) => items.reduce((s, i) => s + (i.gone ? 0 : i.qty), 0)

export const idsOf = (o: Pick<Order, 'id' | 'roots'>) => [o.id, ...o.roots ?? []]
// Every order that shares a ticket with this one, however far around
export async function kinOf(o: Order) {
  const ids = new Set(idsOf(o)), kin = new Map([[o.id, o]])
  for (let n = 0; n < ids.size;) {
    n = ids.size
    for (const x of [...await db.orders.where('roots').anyOf([...ids]).toArray(), ...await db.orders.bulkGet([...ids])]) if (x && !kin.has(x.id)) { kin.set(x.id, x); idsOf(x).forEach((id) => ids.add(id)) }
  }
  return { ids: [...ids], kin: [...kin.values()] }
}

// Brings the kitchen's tickets in line with the order, inside the caller's transaction. Changes to what it already has show at once;
// new items only when they are sent. Food on a finished ticket is made: more of it is a new ticket, less of it is not the kitchen's problem.
export async function tellKitchen(o: Order, now: Date, send?: { newNote: boolean; mend?: true }) {
  // mend = nothing new, only what was sent before and got lost or left over when two tills changed the same ticket
  const sentOnly = (x: Order) => (send?.mend ? { ...x, lines: x.lines.map((l) => ({ ...l, qty: Math.min(l.qty, x.sent[l.key] ?? 0) })) } : x)
  // Orders that came from one share their tickets: what is wanted is wanted by all of them together
  const { ids, kin: family } = await kinOf(o), kin = family.map(sentOnly)
  const want = (key: string) => kin.reduce((s, x) => s + (x.lines.find((l) => l.key === key)?.qty ?? 0), 0)
  const mine = await db.tickets.where('orderId').anyOf(ids).sortBy('at')
  if (!mine.length && !send) return
  const open = mine.filter((t) => !t.doneAt).reverse(), was = open.map((t) => JSON.stringify(t))
  const all = (key: string) => mine.flatMap((t) => t.items).filter((i) => i.key === key)

  for (const key of new Set(open.flatMap((t) => t.items.map((i) => i.key)))) {
    let over = count(all(key)) - want(key)
    const rows = open.flatMap((t) => t.items.filter((i) => i.key === key && !i.gone).reverse().map((i) => ({ t, i })))
    for (const { t, i } of rows.sort((a, b) => Number(!!a.i.done) - Number(!!b.i.done))) { // what is not made yet goes first
      if (over <= 0) break
      const n = Math.min(over, i.qty), gone = { ...i, id: n < i.qty ? crypto.randomUUID() : i.id, qty: n, gone: true, done: undefined, fresh: undefined }
      over -= n
      t.items.splice(t.items.indexOf(i), 1, ...(n < i.qty ? [{ ...i, qty: i.qty - n }, gone] : [gone]))
    }
  }
  const head = { token: o.till ? noOf(o) : o.token, type: o.type, table: o.table }
  if (kin.length < 2) for (const t of open) {
    if ((t.note ?? '') !== (o.note ?? '')) { t.note = o.note; t.noteFresh = !!o.note }
    Object.assign(t, head)
  }
  if (send) {
    const items = sentOnly(o).lines.filter((l) => !l.gift).flatMap((l): TicketItem[] => {
      const had = all(l.key), qty = had.length || send.mend ? Math.min(want(l.key) - count(had), kin.length > 1 && !send.mend ? l.qty - (o.sent[l.key] ?? 0) : l.qty) : l.qty - (o.sent[l.key] ?? 0) // `sent` for what went out on paper before there were tickets
      return qty > 0 ? [{ id: crypto.randomUUID(), key: l.key, name: l.name, picks: l.picks, qty }] : []
    })
    const own = open.find((t) => tillOf(t) === here.till) // only ever added to by the till that made it, or two of them would lose each other's items
    if (own) own.items.push(...items.map((i) => ({ ...i, fresh: true })))
    else if (items.length || send.newNote) {
      await db.tickets.where('at').below(now.getTime() - KEEP).delete()
      await db.tickets.add({ id: crypto.randomUUID(), orderId: o.id, till: thisTill(), ...head, note: o.note, at: now.getTime(), items })
    }
  }
  await db.tickets.bulkPut(open.filter((t, i) => JSON.stringify(t) !== was[i])) // one that stayed as it is must not undo a change on another till
}

const change = (id: string, f: (t: Ticket) => void) => db.tickets.where('id').equals(id).modify(f)
export const tickItem = (id: string, item: string) => change(id, (t) => { const i = t.items.find((x) => x.id === item); if (i && !i.gone) i.done = !i.done })
export const finish = (id: string, now = Date.now()) => change(id, (t) => { t.doneAt = now })
export const bringBack = (id: string) => change(id, (t) => { delete t.doneAt })

// Orders whose food is all made. It fades after a while: nobody tells the till that the food was picked up.
export function readyOrders(tickets: Ticket[], now: number, orders: Pick<Order, 'id' | 'roots'>[]): Set<string> {
  const of = (o: Pick<Order, 'id' | 'roots'>) => tickets.filter((t) => idsOf(o).includes(t.orderId))
  return new Set(orders.filter((o) => of(o).some((t) => t.doneAt && now - t.doneAt < 15 * MIN && count(t.items) > 0) && of(o).every((t) => t.doneAt)).map((o) => o.id))
}
