import type { Item, Kind, Option } from './db'

const pick = (name: string, ...choices: [string, number?][]): Option => ({ name, choices: choices.map(([n, price = 0]) => ({ name: n, price })) })
const size = pick('Size', ['Small'], ['Regular'], ['Large', 80])
const milk = pick('Milk', ['Whole'], ['Oat'], ['Almond'], ['Soy'])
const extras: Option = { ...pick('Extras', ['Extra shot', 80], ['Vanilla', 60]), multi: true }
const coffee = [size, milk, extras] // the order a barista makes it
const cooked = pick('Cooked', ['Rare'], ['Medium'], ['Well done'])
const side = pick('Side', ['Fries'], ['Salad'], ['Sweet potato fries', 150])
const clothes = pick('Size', ['S'], ['M'], ['L'], ['XL'])
const hair = pick('Length', ['Short'], ['Medium', 1000], ['Long', 2000])

// Sample items per kind of shop, to edit in setup. Prices in cents, before tax.
type Starter = [name: string, price: number, group: string, options?: Option[]]
const starters: Record<Kind, Starter[]> = {
  cafe: [
    ['Flat white', 450, 'Coffee', coffee], ['Cappuccino', 420, 'Coffee', coffee], ['Iced latte', 500, 'Coffee', coffee], ['Cold brew', 480, 'Coffee', coffee],
    ['Matcha latte', 520, 'Tea', [size, milk]], ['Lemonade', 390, 'Tea', [size]],
    ['Croissant', 380, 'Bakery'], ['Banana bread', 400, 'Bakery'], ['Muffin', 320, 'Bakery'], ['Bagel', 350, 'Bakery'],
    ['Avocado toast', 950, 'Food'], ['Club sandwich', 890, 'Food'],
  ],
  restaurant: [
    ['Soup of the day', 650, 'Starters'], ['Garlic bread', 500, 'Starters'], ['Caesar salad', 900, 'Starters'],
    ['Burger', 1450, 'Mains', [cooked, side]], ['Steak', 2600, 'Mains', [cooked, side]], ['Pasta', 1500, 'Mains'], ['Fish tacos', 1400, 'Mains'],
    ['Cheesecake', 750, 'Desserts'], ['Ice cream', 500, 'Desserts'],
    ['Soda', 300, 'Drinks'], ['Iced tea', 300, 'Drinks'], ['House wine', 900, 'Drinks'],
  ],
  shop: [
    ['T-shirt', 2400, 'Clothes', [clothes]], ['Hoodie', 5200, 'Clothes', [clothes]], ['Cap', 2000, 'Clothes'],
    ['Tote bag', 1800, 'Gifts'], ['Mug', 1400, 'Gifts'], ['Candle', 2200, 'Gifts'],
    ['Greeting card', 500, 'Paper'], ['Notebook', 1200, 'Paper'],
  ],
  salon: [
    ['Haircut', 4500, 'Hair', [hair]], ['Wash and blow dry', 3500, 'Hair', [hair]], ['Color', 9000, 'Hair', [hair]], ['Beard trim', 2000, 'Hair'],
    ['Manicure', 3000, 'Nails'], ['Pedicure', 4500, 'Nails'],
    ['Shampoo', 1800, 'Products'], ['Hair oil', 2400, 'Products'],
  ],
}

export const starterMenu = (kind: Kind): Item[] =>
  starters[kind].map(([name, price, group, options], sort) => ({ id: name.toLowerCase().replace(/ /g, '-'), name, price, group, sort, options }))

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
