import type { Choice, Item, Kind, Option } from './db'
import { fromLibrary, LIBRARY, slug } from './library'

const clothes: Option[] = [{ name: 'Size', choices: ['S', 'M', 'L', 'XL'].map((name) => ({ name, price: 0 })) }]
const hair: Option[] = [{ name: 'Length', usual: 'Short', choices: [{ name: 'Short', price: 0 }, { name: 'Medium', price: 1000 }, { name: 'Long', price: 2000 }] }]

// Sample items per kind of shop, to edit in setup. Food comes from the ready-made library; prices in cents, before tax.
type Starter = [name: string, price: number, group: string, options?: Option[]]
const food: Partial<Record<Kind, string[]>> = {
  cafe: ['Flat white', 'Cappuccino', 'Iced latte', 'Cold brew', 'Matcha latte', 'Lemonade', 'Croissant', 'Banana bread', 'Blueberry muffin', 'Plain bagel', 'Avocado toast', 'Club sandwich'],
  restaurant: ['Soup of the day', 'Garlic bread', 'Caesar salad', 'Burger', 'Steak', 'Pasta', 'Fish tacos', 'French fries', 'Cheesecake', 'Ice cream', 'Soda', 'Iced tea', 'House wine'],
}
const other: Partial<Record<Kind, Starter[]>> = {
  shop: [
    ['T-shirt', 2400, 'Clothes', clothes], ['Hoodie', 5200, 'Clothes', clothes], ['Cap', 2000, 'Clothes'],
    ['Tote bag', 1800, 'Gifts'], ['Mug', 1400, 'Gifts'], ['Candle', 2200, 'Gifts'],
    ['Greeting card', 500, 'Paper'], ['Notebook', 1200, 'Paper'],
  ],
  salon: [
    ['Haircut', 4500, 'Hair', hair], ['Wash and blow dry', 3500, 'Hair', hair], ['Color', 9000, 'Hair', hair], ['Beard trim', 2000, 'Hair'],
    ['Manicure', 3000, 'Nails'], ['Pedicure', 4500, 'Nails'],
    ['Shampoo', 1800, 'Products'], ['Hair oil', 2400, 'Products'],
  ],
}

export const starterMenu = (kind: Kind): Item[] =>
  (food[kind]?.map((name) => fromLibrary(LIBRARY.find((r) => r.name === name)!)) ?? other[kind]!.map(([name, price, group, options]) => ({ name, price, group, options })))
    .map((i, sort) => ({ ...i, id: slug(i.name), sort }))

// Choices as one editable line: "Small, Regular, Large +0.80"
export const choicesText = (o: Option) => o.choices.map((c) => c.name + (c.price ? ` +${(c.price / 100).toFixed(2)}` : '')).join(', ')
export const parseChoices = (s: string): Choice[] =>
  s.split(',').map((x) => x.trim()).filter(Boolean).map((x) => {
    const m = /^(.+?)\s*\+\s*\$?(\d{1,5}(?:\.\d{1,2})?)$/.exec(x)
    return m ? { name: m[1], price: toCents(m[2])! } : { name: x, price: 0 }
  })
// Typed stock: whole number, empty = not counted; null for anything else
export const toStock = (s: string) => (s.trim() === '' ? undefined : /^-?\d{1,6}$/.test(s.trim()) ? Number(s) : null)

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
