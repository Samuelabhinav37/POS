import { Dexie, type DBCore, type DBCoreTable, type DBCoreTransaction, type Middleware } from 'dexie'
import { TABLES } from '../shared/rows'

// Which records changed since the online copy last had them. Written in the same step as the record itself,
// so a crash or a closed tab can never leave one out. Kept without an owner signed in too: it is only a list of names.
export type Out = { t: string; k: string | number; n: number } // n = when, in thousandths of a millisecond; only ever goes up
let last = 0
export const tick = () => (last = Math.max(last + 1, Date.now() * 1000))
// Ids that no two tills can both make, in the order they were made
export const newId = () => `${tick().toString(36)}-${crypto.getRandomValues(new Uint32Array(1))[0].toString(36)}`

// Added up from the history on every till, so a sale does not count as a change of the item, and never undoes a new price
const SUMS: Record<string, string> = { items: 'stock', cards: 'balance', customers: 'seen' }
const shared = (name: string) => name === 'kv' || TABLES.includes(name)
type Quiet = DBCoreTransaction & { quiet?: boolean; mode?: string }
// What comes from the online copy does not go back to it
export const quiet = (on = true) => { (Dexie.currentTransaction as unknown as { idbtrans: Quiet }).idbtrans.quiet = on }

export const outbox: Middleware<DBCore> = {
  stack: 'dbcore', name: 'outbox',
  create: (down) => ({
    ...down,
    transaction: (stores, mode, options) => down.transaction(mode === 'readwrite' && stores.some(shared) && !stores.includes('outbox') ? [...stores, 'outbox'] : stores, mode, options),
    table: (name) => (shared(name) ? noted(down, down.table(name)) : down.table(name)),
  }),
}

// Chained with then, not await: Dexie loses track of its transaction across an await in here
const noted = (down: DBCore, table: DBCoreTable): DBCoreTable => ({
  ...table,
  mutate: (req) => {
    const trans = req.trans as Quiet
    if (trans.quiet || trans.mode === 'versionchange') return table.mutate(req)
    if (req.type === 'put' && req.changeSpec && Object.keys(req.changeSpec).join() === SUMS[table.name]) return table.mutate(req)
    const run = (keys: readonly (string | number)[]) => table.mutate(req).then((res) => {
      const values: Out[] = keys.filter((k) => table.name !== 'kv' || k === 'shop').map((k) => ({ t: table.name === 'kv' ? 'shop' : table.name, k, n: tick() }))
      return values.length ? down.table('outbox').mutate({ type: 'put', trans, values }).then(() => res) : res
    })
    if (req.type === 'delete') return run(req.keys)
    if (req.type !== 'deleteRange') return run(req.values.map((v) => table.schema.primaryKey.extractKey!(v)))
    return table.query({ trans, values: false, query: { index: table.schema.primaryKey, range: req.range } }).then((r) => run(r.result))
  },
})
