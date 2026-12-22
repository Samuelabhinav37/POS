// Pure pricing engine. Money is integer minor units (cents, paise), quantity is integer milli-units (1 cup = 1000).
// Tax rules come from a TaxPolicy so a new country is data, not code. Checked against golden.py (exact fractions).

export type TaxPolicy = {
  inclusive: boolean // menu prices already include tax (India) or tax is added on top (US)
  perLine: boolean // round tax on each line (India) or once per rate on the whole bill (US)
  parts?: string[] // split each line's tax into equal named parts, odd units to the first (India CGST, SGST)
  cashStep?: number // round the total to this many minor units (India 100); 0 or missing = no rounding
}

export const US: TaxPolicy = { inclusive: false, perLine: false }
export const IN: TaxPolicy = { inclusive: true, perLine: true, parts: ['CGST', 'SGST'], cashStep: 100 }

export type Line = {
  price: number // minor units per unit, options included
  qty: number // milli-units
  rate: number // tax percent, up to 4 decimals, e.g. 8.875
  discount?: number // minor units off this line
}

export type Cart = {
  lines: Line[]
  policy: TaxPolicy
  billDiscount?: number // minor units, spread across lines by value
  taxOff?: boolean // shop does not charge tax (India bill of supply)
}

export type PricedLine = { gross: number; net: number; taxable: number; tax: number; rate?: number } // rate = kept on the bills of the shop
export type RateTotal = { rate: number; taxable: number; tax: number; parts: number[] }
export type Priced = {
  lines: PricedLine[]
  rates: RateTotal[]
  taxable: number
  tax: number
  rounding: number // cash rounding added to reach the total
  total: number
}

// Half-up division for non-negative integers: round(a / b).
const div = (a: number, b: number) => Math.floor((2 * a + b) / (2 * b))

const isInt = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0

// Rate as integer millionths of the base: 8.875% -> 88750 of 1,000,000.
const RATE_BASE = 1_000_000
const rateUnits = (rate: number) => Math.round(rate * 10_000)

// Split `total` across weights so the shares add up exactly (largest remainder, ties to the earlier one).
export function shareOut(total: number, weights: number[]): number[] {
  const sum = weights.reduce((s, w) => s + w, 0)
  if (sum === 0) return weights.map(() => 0)
  const shares = weights.map((w, i) => ({ i, q: Math.floor((total * w) / sum), r: (total * w) % sum }))
  let left = total - shares.reduce((s, x) => s + x.q, 0)
  ;[...shares].sort((a, b) => b.r - a.r || a.i - b.i).forEach((x) => { if (left > 0) { x.q++; left-- } })
  return shares.map((x) => x.q)
}

export function priceCart(cart: Cart): Priced {
  const { lines, policy, billDiscount = 0, taxOff = false } = cart
  const { inclusive, perLine, parts = [], cashStep = 0 } = policy
  if (!isInt(billDiscount)) throw new RangeError('billDiscount must be whole minor units')
  if (!isInt(cashStep)) throw new RangeError('cashStep must be whole minor units')

  // 1. gross, then line discount
  const net = lines.map((l, i) => {
    if (!isInt(l.price) || !isInt(l.qty) || l.qty === 0) throw new RangeError(`line ${i}: bad price or qty`)
    if (!(l.rate >= 0) || Math.abs(l.rate * 10_000 - rateUnits(l.rate)) > 1e-6) throw new RangeError(`line ${i}: bad rate`)
    const gross = div(l.price * l.qty, 1000)
    const d = l.discount ?? 0
    if (!isInt(d) || d > gross) throw new RangeError(`line ${i}: bad discount`)
    return { gross, net: gross - d }
  })

  // 2. bill discount shared by value
  const sum = net.reduce((s, l) => s + l.net, 0)
  if (billDiscount > sum) throw new RangeError('billDiscount larger than bill')
  if (billDiscount > 0) shareOut(billDiscount, net.map((l) => l.net)).forEach((s, i) => (net[i].net -= s))

  // 3. tax: (taxable, tax) of n minor units at u rate units
  const split = (u: number, n: number) => {
    if (inclusive) { const t = div(n * RATE_BASE, RATE_BASE + u); return n - t }
    return div(n * u, RATE_BASE)
  }
  const units = lines.map((l) => (taxOff ? 0 : rateUnits(l.rate)))
  const tax = net.map(() => 0)
  if (perLine) {
    units.forEach((u, i) => { if (u) tax[i] = split(u, net[i].net) })
  } else {
    for (const u of new Set(units.filter((u) => u > 0))) {
      const idx = units.flatMap((v, i) => (v === u ? [i] : []))
      const group = idx.reduce((s, i) => s + net[i].net, 0)
      shareOut(split(u, group), idx.map((i) => net[i].net)).forEach((t, k) => (tax[idx[k]] = t))
    }
  }

  const priced = net.map(({ gross, net: n }, i): PricedLine => ({ gross, net: n, taxable: inclusive ? n - tax[i] : n, tax: tax[i] }))

  // each line's tax split into equal parts, odd units to the first parts, then summed per rate
  const byRate = new Map<number, RateTotal>()
  priced.forEach((p, i) => {
    if (!units[i]) return
    const t = byRate.get(units[i]) ?? { rate: lines[i].rate, taxable: 0, tax: 0, parts: parts.map(() => 0) }
    const base = Math.floor(p.tax / (parts.length || 1)), extra = p.tax - base * parts.length
    t.taxable += p.taxable; t.tax += p.tax
    t.parts = t.parts.map((v, j) => v + base + (j < extra ? 1 : 0))
    byRate.set(units[i], t)
  })
  const rates = [...byRate.entries()].sort((a, b) => a[0] - b[0]).map(([, t]) => t)

  const taxable = priced.reduce((s, p) => s + p.taxable, 0)
  const taxTotal = priced.reduce((s, p) => s + p.tax, 0)
  const exact = taxable + taxTotal
  // 4. cash rounding to the step, half goes up
  const total = cashStep ? div(exact, cashStep) * cashStep : exact
  return { lines: priced, rates, taxable, tax: taxTotal, rounding: total - exact, total }
}
