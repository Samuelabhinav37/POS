// Pure pricing engine. Money is integer paise, quantity is integer milli-units (1 cup = 1000).
// Calculation order follows docs/research/2026-12-15-pos-engineering-breakdown.md section 3.

export type Line = {
  price: number // paise per unit, options included
  qty: number // milli-units
  rate: number // GST percent, e.g. 5 or 0.25
  discount?: number // paise off this line
}

export type Cart = {
  lines: Line[]
  billDiscount?: number // paise, spread across lines by value
  inclusive?: boolean // prices include GST (default true)
  gst?: boolean // shop charges GST (default true); off = bill of supply, no tax lines
  roundOff?: boolean // round total to the nearest rupee (default true)
}

export type PricedLine = { gross: number; net: number; taxable: number; cgst: number; sgst: number }
export type RateTotal = { rate: number; taxable: number; cgst: number; sgst: number }
export type Priced = {
  lines: PricedLine[]
  rates: RateTotal[]
  taxable: number
  tax: number
  roundOff: number
  total: number
}

// Half-up division for non-negative integers: round(a / b).
const div = (a: number, b: number) => Math.floor((2 * a + b) / (2 * b))

const isInt = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0

export function priceCart(cart: Cart): Priced {
  const { lines, billDiscount = 0, inclusive = true, gst = true, roundOff = true } = cart
  if (!isInt(billDiscount)) throw new RangeError('billDiscount must be whole paise')

  // 1. gross, then line discount
  const net0 = lines.map((l, i) => {
    if (!isInt(l.price) || !isInt(l.qty) || l.qty === 0) throw new RangeError(`line ${i}: bad price or qty`)
    if (!(l.rate >= 0) || Math.abs(l.rate * 100 - Math.round(l.rate * 100)) > 1e-9) throw new RangeError(`line ${i}: bad rate`)
    const gross = div(l.price * l.qty, 1000)
    const d = l.discount ?? 0
    if (!isInt(d) || d > gross) throw new RangeError(`line ${i}: bad discount`)
    return { gross, net: gross - d }
  })

  // 2. bill discount by largest remainder so the shares add up exactly
  const sum = net0.reduce((s, l) => s + l.net, 0)
  if (billDiscount > sum) throw new RangeError('billDiscount larger than bill')
  if (billDiscount > 0) {
    const shares = net0.map((l, i) => ({ i, q: Math.floor((billDiscount * l.net) / sum), r: (billDiscount * l.net) % sum }))
    let left = billDiscount - shares.reduce((s, x) => s + x.q, 0)
    ;[...shares].sort((a, b) => b.r - a.r || a.i - b.i).forEach((x) => { if (left > 0) { x.q++; left-- } })
    shares.forEach((x) => (net0[x.i].net -= x.q))
  }

  // 3-5. tax per line, odd paisa to CGST
  const priced = net0.map(({ gross, net }, i): PricedLine => {
    const bp = Math.round(lines[i].rate * 100)
    if (!gst || bp === 0) return { gross, net, taxable: net, cgst: 0, sgst: 0 }
    const taxable = inclusive ? div(net * 10000, 10000 + bp) : net
    const tax = inclusive ? net - taxable : div(net * bp, 10000)
    return { gross, net, taxable, cgst: Math.ceil(tax / 2), sgst: Math.floor(tax / 2) }
  })

  const byRate = new Map<number, RateTotal>()
  priced.forEach((p, i) => {
    if (!gst || lines[i].rate === 0) return
    const t = byRate.get(lines[i].rate) ?? { rate: lines[i].rate, taxable: 0, cgst: 0, sgst: 0 }
    t.taxable += p.taxable; t.cgst += p.cgst; t.sgst += p.sgst
    byRate.set(lines[i].rate, t)
  })

  const taxable = priced.reduce((s, p) => s + p.taxable, 0)
  const tax = priced.reduce((s, p) => s + p.cgst + p.sgst, 0)
  const exact = taxable + tax
  // 6. round-off line to the nearest rupee, 50 paise goes up
  const total = roundOff ? div(exact, 100) * 100 : exact
  return {
    lines: priced,
    rates: [...byRate.values()].sort((a, b) => a.rate - b.rate),
    taxable,
    tax,
    roundOff: total - exact,
    total,
  }
}
