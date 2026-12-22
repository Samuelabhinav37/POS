import { staffOf } from './bookings'
import type { Order, Refund, Shop, Staff } from './db'
import { salesBack, salesOf } from './orders'

// Who may use the till. A PIN keeps staff out of screens, not out of the browser's own tools.
export type Person = Staff & { role: 'owner' | 'staff' }
type Team = Pick<Shop, 'staff'>

// Everyone who still works here. Until somebody is named owner, the first one is.
export function peopleOf(shop: Team): Person[] {
  const list = staffOf(shop).filter((p) => !p.gone)
  const first = list.some((p) => p.role === 'owner') ? undefined : list[0]
  return list.map((p) => ({ ...p, role: p === first ? 'owner' : p.role ?? 'staff' }))
}
export const isOwner = (p: Person) => p.role === 'owner'
// The till asks who is there once two people have a PIN and one of them is the owner
export const usesPins = (people: Person[]) => people.filter((p) => p.pin).length > 1 && people.some((p) => isOwner(p) && p.pin)
// The last owner who can get in stays one
export const canDrop = (people: Person[], p: Person) => !isOwner(p) || people.some((o) => o.id !== p.id && isOwner(o) && (o.pin || !usesPins(people)))
// Adds someone or changes them, and writes down who the owner is, so that never shifts when the list does
export const putPerson = (shop: Team, p: Partial<Staff> & { id: string }): Staff[] => {
  const roles = new Map(peopleOf(shop).map((x) => [x.id, x.role]))
  const list: Staff[] = staffOf(shop).map((x) => ({ ...x, role: roles.get(x.id) ?? x.role }))
  return list.some((x) => x.id === p.id) ? list.map((x) => (x.id === p.id ? { ...x, ...p } : x)) : [...list, { name: '', role: 'staff', ...p }]
}
export const personName = (shop: Team, id?: string) => (id ? staffOf(shop).find((p) => p.id === id)?.name : undefined)

const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
async function stretch(text: string, salt: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(text), 'PBKDF2', false, ['deriveBits'])
  return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100_000 }, key, 256)))
}
export async function scramble(text: string) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)))
  return `${salt}.${await stretch(text, salt)}`
}
export async function matches(text: string, kept?: string) {
  const [salt, hash] = kept?.split('.') ?? []
  return !!salt && !!hash && (await stretch(text, salt)) === hash
}
// Two people never share a PIN, or the wrong name would be on a sale
export async function withPin<P extends Staff>(people: P[], pin: string) {
  const hit = await Promise.all(people.map((p) => matches(pin, p.pin)))
  return people[hit.indexOf(true)] as P | undefined
}

// No 0, 1, I or O, which are misread from paper
export const LETTERS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
export const newRecovery = () => [...crypto.getRandomValues(new Uint8Array(8))].map((n) => LETTERS[n % 32]).join('')
export const cleanRecovery = (s: string) => s.toUpperCase().replace(/[^0-9A-Z]/g, '')

// Five wrong in a row, then a wait. Kept outside the page, so a reload does not start over.
export const TRIES = 5, WAIT = 30_000
type Tries = { n: number; until: number }
const read = (key: string): Tries => { try { return { n: 0, until: 0, ...JSON.parse(localStorage.getItem(`tries:${key}`) ?? '{}') } } catch { return { n: 0, until: 0 } } }
export const waitLeft = (key: string, now = Date.now()) => Math.min(WAIT, Math.max(0, read(key).until - now)) // never longer, also after the clock was set back
export function noteTry(key: string, ok: boolean, now = Date.now()) {
  const n = read(key).n + 1
  if (ok) localStorage.removeItem(`tries:${key}`)
  else localStorage.setItem(`tries:${key}`, JSON.stringify(n >= TRIES ? { n: 0, until: now + WAIT } : { n, until: 0 }))
}

// Sales by person, refunds taken off whoever made the sale, so it adds up to the day's sales. '' = before there were PINs
export function soldBy(paid: Order[], refunds: Refund[]): [string, number][] {
  const sum = new Map<string, number>()
  const add = (id: string | undefined, n: number) => sum.set(id ?? '', (sum.get(id ?? '') ?? 0) + n)
  paid.forEach((o) => add(o.by, salesOf(o)))
  refunds.forEach((r) => add(r.soldBy, -salesBack(r)))
  return [...sum].sort((a, b) => b[1] - a[1])
}
