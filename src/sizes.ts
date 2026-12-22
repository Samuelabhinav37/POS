import { db, type Item, type Sizes } from './db'

// Colors by sizes, or just sizes: "Black, M" or "M"
export const pickName = (row: string | undefined, col: string) => (row ? `${row}, ${col}` : col)
export const picksOf = (s: Sizes) => (s.rows.length ? s.rows.flatMap((r) => s.cols.map((c) => pickName(r, c))) : s.cols.map((c) => pickName(undefined, c)))
export const listOf = (text: string) => [...new Set(text.split(',').map((x) => x.trim()).filter(Boolean))]

const child = (p: Item, pick: string, old?: Item): Item => ({
  ...p, id: old?.id ?? crypto.randomUUID(), of: p.id, pick, name: `${p.name}, ${pick}`, sizes: undefined,
  stock: old?.stock, code: old?.code, reorder: old?.reorder, soldOut: p.soldOut,
  supplier: old?.supplier ?? p.supplier, lowAt: old?.lowAt ?? 1, // three left of one size is plenty
})

// Save an item together with its sizes. A size that stays keeps its stock and barcode; one that is gone is removed.
export const saveItem = (item: Item) => db.transaction('rw', db.items, async () => {
  const old = await db.items.where('of').equals(item.id).toArray()
  const picks = item.sizes ? picksOf(item.sizes) : []
  await db.items.put(item.sizes ? { ...item, stock: undefined, code: undefined } : { ...item, stock: (await db.items.get(item.id))?.stock }) // what was sold while it was being edited stays sold
  await db.items.bulkDelete(old.filter((i) => !picks.includes(i.pick!)).map((i) => i.id))
  await db.items.bulkPut(picks.map((pick) => child(item, pick, old.find((i) => i.pick === pick))))
})

// One price for all sizes, from whichever of them it was changed
export const setPrice = (item: Item, price: number) => {
  const id = item.of ?? item.id
  return db.transaction('rw', db.items, () => db.items.filter((i) => i.id === id || i.of === id).modify({ price }))
}

// Returns the way back
export async function removeItem(item: Item) {
  const all = await db.items.filter((i) => i.id === item.id || i.of === item.id).toArray()
  await db.items.bulkDelete(all.map((i) => i.id))
  return () => db.items.bulkPut(all)
}

// Together, for the tile and the menu: undefined when no size is counted
export const stockOf = (sizes: Item[]) => (sizes.some((i) => i.stock !== undefined) ? sizes.reduce((s, i) => s + Math.max(0, i.stock ?? 0), 0) : undefined)
