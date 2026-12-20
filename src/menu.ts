import type { Item, Option } from './db'

const sugar: Option = { name: 'Sugar', choices: [{ name: 'None', price: 0 }, { name: 'Less', price: 0 }, { name: 'Normal', price: 0 }] }
const addOns: Option = { name: 'Add', multi: true, choices: [{ name: 'Ice cream', price: 3000 }, { name: 'Extra shot', price: 2000 }] }

// Starter cafe menu (round 6 screen 3). Prices in paise, GST 5% (restaurant service, inclusive).
const starter: [string, string, string, number, string, Option[]?][] = [
  ['masala-chai', 'Masala chai', 'मसाला चाय', 2000, 'Chai', [sugar]],
  ['cutting-chai', 'Cutting chai', 'कटिंग चाय', 1200, 'Chai', [sugar]],
  ['filter-coffee', 'Filter coffee', 'फ़िल्टर कॉफ़ी', 4000, 'Coffee', [sugar]],
  ['cold-coffee', 'Cold coffee', 'कोल्ड कॉफ़ी', 11000, 'Coffee', [sugar, addOns]],
  ['samosa', 'Samosa', 'समोसा', 2500, 'Snacks'],
  ['vada-pav', 'Vada pav', 'वड़ा पाव', 3000, 'Snacks'],
  ['bun-maska', 'Bun maska', 'बन मस्का', 3500, 'Snacks'],
]

export const starterMenu = (lang: 'en' | 'hi'): Item[] =>
  starter.map(([id, en, hi, price, group, options], sort) => ({ id, name: lang === 'hi' ? hi : en, price, rate: 5, group, sort, options }))

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })
export const rupees = (paise: number) => (paise < 0 ? '-₹' : '₹') + inr.format(Math.abs(paise) / 100)
// "12.50" -> 1250 paise; returns null for anything that is not a plain amount
export const toPaise = (s: string) => (/^\d{1,7}(\.\d{1,2})?$/.test(s.trim()) ? Math.round(parseFloat(s) * 100) : null)
