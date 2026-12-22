import { db, type Customer, type Item, type Order, type OrderLine } from './db'
import { addLine, isOut, salesBack, salesOf } from './orders'

const digits = (s = '') => { const d = s.replace(/\D/g, ''); return d.length > 3 && d[0] === '1' ? d.slice(1) : d } // US area codes never start with 1
export const nicePhone = (s: string) => { const d = digits(s); return d.length === 10 && !/^\+(?!1)/.test(s.trim()) ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : s.trim() }
const isPhone = (s: string) => /^[\d\s()+.-]+$/.test(s) && digits(s).length >= 3

// By name, phone or email, whoever came last first
export function find(list: Customer[], text: string): Customer[] {
  const q = text.trim().toLowerCase(), d = isPhone(q) ? digits(q) : ''
  return list.filter((c) => !q || c.name.toLowerCase().includes(q) || (d && digits(c.phone).includes(d)) || c.email?.toLowerCase().startsWith(q)).sort((a, b) => (b.seen ?? b.at) - (a.seen ?? a.at))
}
// What was typed to find someone is the start of adding them
export const startOf = (text: string) => (isPhone(text.trim()) ? { name: '', phone: nicePhone(text) } : { name: text.trim(), phone: '' })

// What is wrong with a customer, or nothing. Two people never share a number, or the wrong one would be found
export function problem(list: Customer[], c: Pick<Customer, 'name' | 'phone' | 'email'> & { id?: string }): '' | 'Enter a name' | 'That phone number is not complete' | 'Someone else has that number' | 'That email is not complete' {
  if (!c.name.trim()) return 'Enter a name'
  const d = digits(c.phone)
  if (c.phone?.trim() && d.length < 7) return 'That phone number is not complete'
  if (d && list.some((x) => x.id !== c.id && digits(x.phone) === d)) return 'Someone else has that number'
  if (c.email?.trim() && !/^\S+@\S+\.\S+$/.test(c.email.trim())) return 'That email is not complete'
  return ''
}

export const addCustomer = (name: string, phone: string, now = Date.now()) => db.transaction('rw', db.customers, async () => {
  const c: Customer = { id: crypto.randomUUID(), name: name.trim(), phone: nicePhone(phone) || undefined, at: now }
  const wrong = problem(await db.customers.toArray(), c)
  if (wrong) throw new Error(wrong)
  await db.customers.add(c)
  return c
})

export async function historyOf(id: string) {
  const orders = (await db.orders.where('customer').equals(id).filter((o) => o.status === 'paid').toArray()).sort((a, b) => b.paidAt! - a.paidAt!)
  const back = await db.refunds.where('orderId').anyOf(orders.map((o) => o.id)).toArray()
  return { orders, visits: orders.length, last: orders[0]?.paidAt, spent: orders.reduce((s, o) => s + salesOf(o), 0) - back.reduce((s, r) => s + salesBack(r), 0) }
}

// Their last order at today's prices, without what is sold out or gone from the menu
export function again(lines: OrderLine[], items: Item[]): OrderLine[] {
  return lines.reduce<OrderLine[]>((out, l) => {
    const i = items.find((x) => x.id === l.itemId)
    const taken = out.reduce((s, x) => s + (x.itemId === l.itemId ? x.qty : 0), 0)
    return !i || i.hidden || isOut(i, taken + l.qty - 1) ? out : addLine(out, i, l.picks, l.qty)
  }, [])
}

// The sales stay, for the books; the name goes from them, and from bookings that are over
export const forget = (id: string, today: string) => db.transaction('rw', db.customers, db.orders, db.bookings, async () => {
  await db.customers.delete(id)
  await db.orders.where('customer').equals(id).modify((o: Order) => { delete o.customer; delete o.who })
  await db.bookings.filter((b) => b.customer === id).modify((b) => { delete b.customer; if (b.day < today || b.status === 'paid' || b.status === 'noshow') b.name = 'Walk-in' })
})
