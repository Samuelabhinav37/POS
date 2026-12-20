// Starter cafe menu (round 6 screen 3). Prices in paise, GST 5% inclusive.
export type Item = { id: string; name: string; price: number; rate: number; group: string }

export const groups = ['Chai', 'Coffee', 'Snacks']

export const starterMenu: Item[] = [
  { id: 'masala-chai', name: 'Masala chai', price: 2000, rate: 5, group: 'Chai' },
  { id: 'cutting-chai', name: 'Cutting chai', price: 1200, rate: 5, group: 'Chai' },
  { id: 'filter-coffee', name: 'Filter coffee', price: 4000, rate: 5, group: 'Coffee' },
  { id: 'cold-coffee', name: 'Cold coffee', price: 11000, rate: 5, group: 'Coffee' },
  { id: 'samosa', name: 'Samosa', price: 2500, rate: 5, group: 'Snacks' },
  { id: 'vada-pav', name: 'Vada pav', price: 3000, rate: 5, group: 'Snacks' },
  { id: 'bun-maska', name: 'Bun maska', price: 3500, rate: 5, group: 'Snacks' },
]

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })
export const rupees = (paise: number) => '₹' + inr.format(paise / 100)
