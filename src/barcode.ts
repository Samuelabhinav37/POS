import type { Item } from './db'

const check = (body: string) => String((10 - ([...body].reverse().reduce((s, d, i) => s + Number(d) * (i % 2 ? 1 : 3), 0) % 10)) % 10)
const valid = (s: string) => check(s.slice(0, -1)) === s.slice(-1)

// Small cans carry a squeezed 8-digit UPC-E; the full number is the one every list knows
function expandUpcE(s: string) {
  const [n, a, b, c, d, e, f, k] = s
  const body = f <= '2' ? `${a}${b}${f}0000${c}${d}${e}` : f === '3' ? `${a}${b}${c}00000${d}${e}` : f === '4' ? `${a}${b}${c}${d}00000${e}` : `${a}${b}${c}${d}${e}0000${f}`
  return n + body + k
}

// Any UPC or EAN as one spelling: 13 digits, or 8 for EAN-8. Null when a digit was misread.
export function cleanCode(raw: string): string | null {
  const s = raw.trim()
  if (!/^\d{8}$|^\d{12,14}$/.test(s)) return null
  if (s.length === 8) {
    const full = expandUpcE(s)
    return /^[01]/.test(s) && valid(full) ? full.padStart(13, '0') : valid(s) ? s : null
  }
  return valid(s) ? s.replace(/^0(?=\d{13}$)/, '').padStart(13, '0') : null
}

export type Product = Pick<Item, 'name' | 'cal' | 'ingredients' | 'allergens' | 'group'> & { size?: string; image?: string }
const allergens: Record<string, string> = {
  'en:milk': 'Milk', 'en:eggs': 'Eggs', 'en:gluten': 'Wheat', 'en:wheat': 'Wheat', 'en:soybeans': 'Soy', 'en:peanuts': 'Peanuts', 'en:nuts': 'Tree nuts',
  'en:sesame-seeds': 'Sesame', 'en:fish': 'Fish', 'en:crustaceans': 'Shellfish',
}
const text = (v: unknown) => (typeof v === 'string' ? v.replace(/_/g, '').replace(/\s+/g, ' ').trim() : '')

// Anyone can edit this list, so take only what has the right shape
export function toProduct(p: Record<string, any>): Product | null {
  const brand = text(p.brands).split(',')[0].trim()
  const title = text(p.product_name_en) || text(p.product_name)
  if (!brand && !title) return null
  let name = !brand || title.toLowerCase().includes(brand.toLowerCase()) ? title : `${brand} ${title}`.trim()
  if (name === name.toUpperCase()) name = name[0] + name.slice(1).toLowerCase()
  const cal = p.nutriments?.['energy-kcal_serving']
  const image = String(p.image_front_small_url ?? '')
  return {
    name: name.slice(0, 80),
    size: text(p.quantity).slice(0, 40) || undefined,
    cal: typeof cal === 'number' && cal >= 0 && cal < 5000 ? Math.round(cal) : undefined,
    ingredients: (text(p.ingredients_text_en) || text(p.ingredients_text)).slice(0, 2000) || undefined,
    allergens: [...new Set((Array.isArray(p.allergens_tags) ? p.allergens_tags : []).map((a: string) => allergens[a]).filter(Boolean))] as string[],
    group: Array.isArray(p.categories_tags) && p.categories_tags.includes('en:beverages') ? 'Cold drinks' : 'Snacks',
    image: image.startsWith('https://images.openfoodfacts.org/') ? image : undefined,
  }
}

// Open Food Facts, a free public product list. Sends the barcode and nothing else. Null = not in the list; throws when it cannot be reached.
export async function lookup(code: string): Promise<Product | null> {
  const fields = 'product_name,product_name_en,brands,quantity,nutriments,ingredients_text,ingredients_text_en,allergens_tags,categories_tags,image_front_small_url'
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${fields}`, { signal: AbortSignal.timeout(8000), credentials: 'omit', referrerPolicy: 'no-referrer' })
  if (r.status === 404) return null
  if (!r.ok) throw new Error(`lookup ${r.status}`)
  const j = await r.json()
  return j.product ? toProduct(j.product) : null
}
