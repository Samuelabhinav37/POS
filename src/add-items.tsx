import { useState } from 'preact/hooks'
import { db } from './db'
import { countStock } from './orders'
import { t } from './i18n'
import { fromLibrary, LIBRARY } from './library'
import { money, toCents, toStock } from './menu'
import { ScanButton } from './scan'
import { Icon, icons, useApp, useKeys, useLive, type Screen } from './ui'

const cats = [...new Set(LIBRARY.map((r) => r.cat))]

// Tap ready-made items, set price and stock on the spot, add them all at once
export function AddItems() {
  const { shop, go, toast } = useApp()
  const mine = useLive(async () => new Set((await db.items.toArray()).map((i) => i.name.toLowerCase())))
  const [cat, setCat] = useState(shop.kind === 'restaurant' ? 'Starters' : 'Muffins')
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<Record<string, { price: string; stock: string }>>({})
  const q = query.trim().toLowerCase()
  const shown = LIBRARY.filter((r) => (q ? r.name.toLowerCase().includes(q) : r.cat === cat))
  const names = Object.keys(picked)
  const ready = names.length > 0 && names.every((n) => toCents(picked[n].price) !== null && toStock(picked[n].stock) !== null)
  const back = () => go({ name: 'tabs' })
  useKeys((e) => { if (e.key === 'Escape') back() })

  const toggle = (name: string, price: number) => {
    const { [name]: was, ...rest } = picked
    setPicked(was ? rest : { ...picked, [name]: { price: (price / 100).toFixed(2), stock: '' } })
  }
  const set = (name: string, p: { price?: string; stock?: string }) => setPicked({ ...picked, [name]: { ...picked[name], ...p } })
  const save = async (then: Screen) => {
    await db.transaction('rw', db.items, db.moves, async () => {
      let sort = (await db.items.orderBy('sort').last())?.sort ?? -1
      for (const r of LIBRARY) if (picked[r.name]) {
        const id = crypto.randomUUID()
        await db.items.add({ ...fromLibrary(r), id, sort: ++sort, price: toCents(picked[r.name].price)! })
        await countStock(id, toStock(picked[r.name].stock) ?? undefined)
      }
    })
    if (names.length) toast(t(names.length === 1 ? '1 item added' : '{n} items added', { n: names.length }))
    go(then)
  }
  return (
    <div class="screen big">
      <header class="top">
        <button class="iconbtn back" aria-label={t('Back')} onClick={back}><Icon d={icons.back} size={24} /></button>
        <h1 class="h wide-only">{t('Add items')}</h1>
        <label class="search"><Icon d={icons.search} size={18} /><input type="search" aria-label={t('Search ready-made items')} placeholder={t('Search')} value={query} onInput={(e) => setQuery(e.currentTarget.value)} /></label>
        <ScanButton />
      </header>
      <div class="lib">
        <div class="cats">{cats.map((c) => <button aria-pressed={!q && cat === c} onClick={() => { setCat(c); setQuery('') }}>{t(c)}</button>)}</div>
        <main class="picks" key={q || cat}>
          {shown.map((r) => {
            const p = picked[r.name], have = mine?.has(r.name.toLowerCase())
            return (
              <div class="pk" data-on={!!p}>
                <button class="pk-top" disabled={have} aria-pressed={!!p} onClick={() => toggle(r.name, r.price)}>
                  <b>{t(r.name)}</b>
                  <small>{have ? t('On your menu') : !p && money(r.price)}</small>
                  {!have && <span class="add"><Icon d={p ? icons.minus : icons.plus} size={16} /></span>}
                </button>
                {p && <div class="duo">
                  <label>{t('Price')}<span class="cell">$<input aria-label={`${r.name} ${t('Price')}`} inputMode="decimal" value={p.price} onInput={(e) => set(r.name, { price: e.currentTarget.value })} /></span></label>
                  <label>{t('In stock')}<span class="cell"><input aria-label={`${r.name} ${t('In stock')}`} inputMode="numeric" placeholder={t('Any')} value={p.stock} onInput={(e) => set(r.name, { stock: e.currentTarget.value })} /></span></label>
                </div>}
              </div>
            )
          })}
          <div class="pk"><button class="pk-top" disabled={names.length > 0 && !ready} onClick={() => save({ name: 'item', title: query.trim() })}><b>{t('Make your own')}</b><small>{query.trim() || t('Anything not here')}</small><span class="add"><Icon d={icons.plus} size={16} /></span></button></div>
        </main>
      </div>
      <div class="foot"><button class="btn wide" disabled={!ready} onClick={() => save({ name: 'tabs' })}>{t(names.length > 1 ? 'Add {n} items' : names.length ? 'Add 1 item' : 'Add items', { n: names.length })}</button></div>
    </div>
  )
}
