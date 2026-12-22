import { db, type Booking, type Shop, type Staff } from './db'

export const HOURS: [number, number] = [9 * 60, 18 * 60]
export const staffOf = (shop: Pick<Shop, 'staff'>): Staff[] => shop.staff ?? [{ id: 'me', name: 'Me' }]
export const clock = (at: number) => `${Math.floor(at / 60) % 12 || 12}:${String(at % 60).padStart(2, '0')}`
export const toTime = (at: number) => `${String(Math.floor(at / 60)).padStart(2, '0')}:${String(at % 60).padStart(2, '0')}`
export const fromTime = (s: string) => { const m = /^(\d\d):(\d\d)/.exec(s); return m ? Number(m[1]) * 60 + Number(m[2]) : null }
export const minutesNow = (d = new Date()) => d.getHours() * 60 + d.getMinutes()

type Slot = Pick<Booking, 'staff' | 'at' | 'mins'> & { id?: string }
export const isFree = (list: Booking[], s: Slot) =>
  !list.some((b) => b.id !== s.id && b.status !== 'noshow' && b.staff === s.staff && s.at < b.at + b.mins && b.at < s.at + s.mins)

// Who can take someone soonest, in quarter hours; the first person named wins a tie
export function firstFree(list: Booking[], staff: Staff[], from: number, mins: number, until: number) {
  for (let at = Math.ceil(from / 15) * 15; at + mins <= until; at += 15) for (const p of staff) if (isFree(list, { staff: p.id, at, mins })) return { staff: p.id, at }
}

// Checked again inside the transaction, so two taps can never book the same time twice
export const saveBooking = (b: Booking) => db.transaction('rw', db.bookings, async () => {
  if (!Number.isInteger(b.at) || b.at < 0 || b.mins < 5 || b.at + b.mins > 24 * 60) throw new Error('Pick a time that day')
  if (!isFree(await db.bookings.where('day').equals(b.day).toArray(), b)) throw new Error('busy')
  await db.bookings.put(b)
})
