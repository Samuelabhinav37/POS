import type { Item, Option } from './db'

const size: Option = { name: 'Size', choices: [{ name: 'Small', price: 0 }, { name: 'Regular', price: 0 }, { name: 'Large', price: 80 }] }
const milk: Option = { name: 'Milk', choices: [{ name: 'Whole', price: 0 }, { name: 'Oat', price: 0 }, { name: 'Almond', price: 0 }, { name: 'Soy', price: 0 }] }
const extras: Option = { name: 'Extras', multi: true, choices: [{ name: 'Extra shot', price: 80 }, { name: 'Vanilla', price: 60 }] }
const coffee = [size, milk, extras] // the order a barista makes it

// Starter cafe menu (round 13). Prices in cents, before tax.
const starter: [string, string, number, string, Option[]?][] = [
  ['flat-white', 'Flat white', 450, 'Coffee', coffee],
  ['cappuccino', 'Cappuccino', 420, 'Coffee', coffee],
  ['iced-latte', 'Iced latte', 500, 'Coffee', coffee],
  ['cold-brew', 'Cold brew', 480, 'Coffee', coffee],
  ['matcha-latte', 'Matcha latte', 520, 'Tea', [size, milk]],
  ['lemonade', 'Lemonade', 390, 'Tea', [size]],
  ['croissant', 'Croissant', 380, 'Bakery'],
  ['banana-bread', 'Banana bread', 400, 'Bakery'],
  ['muffin', 'Muffin', 320, 'Bakery'],
  ['bagel', 'Bagel', 350, 'Bakery'],
  ['avocado-toast', 'Avocado toast', 950, 'Food'],
  ['club-sandwich', 'Club sandwich', 890, 'Food'],
]

export const starterMenu = (): Item[] => starter.map(([id, name, price, group, options], sort) => ({ id, name, price, group, sort, options }))

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
export const money = (cents: number) => usd.format(cents / 100)
// "12.50" -> 1250 cents; returns null for anything that is not a plain amount
export const toCents = (s: string) => (/^\d{1,7}(\.\d{0,2})?$/.test(s.trim()) ? Math.round(parseFloat(s) * 100) : null)
// "8.875" -> 8.875 percent; returns null for anything else. "0" is a real answer: some states have no sales tax.
export const toRate = (s: string) => (/^\d{1,2}(\.\d{0,4})?$/.test(s.trim()) ? parseFloat(s) : null)
// The shop's own payment link (Venmo, Cash App, PayPal)
export const validQr = (s: string) => /^https:\/\/[^\s/]+\.[^\s/]+/.test(s)
// Exact, then the next notes a customer is likely to hand over
export const quickCash = (total: number) =>
  [...new Set([total, ...[500, 1000, 2000, 5000, 10000].map((n) => Math.ceil(total / n) * n)])].sort((a, b) => a - b).slice(0, 4)
