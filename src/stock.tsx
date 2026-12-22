import { useState } from 'preact/hooks'
import { db, type Item, type Move } from './db'
import { t } from './i18n'
import { money, toCents, toStock } from './menu'
import { countStock, history, isLow, LOW, receiveStock, wasteStock } from './orders'
import { EditCell, Icon, icons, share, Sheet, Top, useApp, useLive } from './ui'

const USUAL = 10 // how many to buy until the shop has said otherwise
const kinds: Record<Move['kind'], string> = { sale: 'Sold', refund: 'Refunded', delivery: 'Delivery', waste: 'Thrown away', count: 'Counted' }
const reasons = ['Spoiled', 'Damaged', 'Lost or stolen', 'Given away']
const signed = (n: number) => (n > 0 ? `+${n}` : String(n))

// Stock where it stands: a stepper once counted, one tap to start counting
export function StockCell({ item }: { item: Item }) {
  const [counting, setCounting] = useState(false)
  const label = `${item.name} ${t('In stock')}`
  const save = (v: string) => { const n = toStock(v); return n !== null && countStock(item.id, n) }
  const step = (by: number) => countStock(item.id, item.stock! + by)
  if (item.stock === undefined) return counting
    ? <EditCell value="" label={label} save={save} inputMode="numeric" autoFocus onDone={() => setCounting(false)} />
    : <button class="count-it" aria-label={`${t('Count')} ${item.name}`} onClick={() => setCounting(true)}>{t('Not counted')}</button>
  return (
    <div class="st" data-zero={isLow(item)}>
      <button aria-label={`${t('One less')} ${item.name}`} disabled={item.stock <= 0} onClick={() => step(-1)}><Icon d={icons.minus} size={18} /></button>
      <EditCell value={String(item.stock)} label={label} save={save} inputMode="numeric" />
      <button aria-label={`${t('One more')} ${item.name}`} onClick={() => step(1)}><Icon d={icons.plus} size={18} /></button>
    </div>
  )
}

export function StockSheet({ id }: { id: string }) {
  const { setSheet, toast } = useApp()
  const item = useLive(() => db.items.get(id), [id])
  const moves = useLive(async () => (await db.moves.where('itemId').equals(id).reverse().sortBy('at')).slice(0, 200), [id]) ?? []
  const suppliers = useLive(async () => [...new Set((await db.items.toArray()).flatMap((i) => i.supplier ?? []))]) ?? []
  const [mode, setMode] = useState<'Delivery' | 'Waste' | 'Count'>('Delivery')
  const [typed, setTyped] = useState<string>()
  const [why, setWhy] = useState(reasons[0])
  if (!item) return null
  const stock = item.stock ?? 0
  const text = typed ?? String(mode === 'Delivery' ? item.reorder ?? USUAL : mode === 'Waste' ? 1 : stock)
  const n = /^\d{1,6}$/.test(text) ? Number(text) : null
  const after = n === null ? stock : mode === 'Delivery' ? stock + n : mode === 'Waste' ? stock - Math.min(n, Math.max(0, stock)) : n
  const close = () => setSheet(undefined)
  const save = async () => {
    if (n === null) return
    if (mode === 'Delivery') {
      const undo = await receiveStock([{ id, n }])
      toast(t('{name}, {n} left', { name: item.name, n: after }), undo)
    } else {
      await (mode === 'Waste' ? wasteStock(id, n, why) : countStock(id, n))
      toast(t('{name}, {n} left', { name: item.name, n: after }))
    }
    close()
  }
  const set = (p: Partial<Item>) => db.items.update(id, p)
  return (
    <Sheet onClose={close} label={`${item.name} ${t('Stock')}`}>
      <h2 class="h">{item.name}</h2>
      <p class={isLow(item) ? 'danger' : 'quiet'}>{t('{n} left', { n: stock })}</p>
      <div class="choose three" style="margin-top:16px">{(['Delivery', 'Waste', 'Count'] as const).map((m) => <button aria-pressed={mode === m} onClick={() => { setMode(m); setTyped(undefined) }}>{t(m)}</button>)}</div>
      <form onSubmit={(e) => { e.preventDefault(); save() }}>
        <div class="big-n">
          <button type="button" aria-label={t('Less')} disabled={!n} onClick={() => setTyped(String(n! - 1))}><Icon d={icons.minus} /></button>
          <input class="huge" aria-label={t('How many')} inputMode="numeric" value={text} onFocus={(e) => e.currentTarget.select()} onInput={(e) => setTyped(e.currentTarget.value)} />
          <button type="button" aria-label={t('More')} onClick={() => setTyped(String((n ?? 0) + 1))}><Icon d={icons.plus} /></button>
        </div>
        {mode === 'Waste' && <div class="choose" style="margin-bottom:16px">{reasons.map((r) => <button type="button" aria-pressed={why === r} onClick={() => setWhy(r)}>{t(r)}</button>)}</div>}
        <button class="btn wide" disabled={n === null || (mode !== 'Count' && !n)}>{t('Save, {n} left', { n: after })}</button>
      </form>
      <div class="rows on-page" style="margin-top:20px">
        <div class="r"><span>{t('Warn me at')}</span><EditCell label={t('Warn me at')} value={String(item.lowAt ?? LOW)} inputMode="numeric" save={(v) => { const x = toStock(v); return x != null && x >= 0 && set({ lowAt: x }) }} /></div>
        <div class="r"><span>{t('Supplier')}</span><EditCell label={t('Supplier')} value={item.supplier ?? ''} placeholder={t('Name')} inputMode="text" options={suppliers} save={(v) => set({ supplier: v.trim() || undefined })} /></div>
        <div class="r"><span>{t('Costs you')}</span><EditCell label={t('Costs you')} before="$" placeholder="0.00" value={item.cost === undefined ? '' : (item.cost / 100).toFixed(2)} inputMode="decimal" save={(v) => { const c = v.trim() ? toCents(v) : undefined; return c !== null && set({ cost: c }) }} /></div>
        {item.cost !== undefined && <div class="r"><span>{t('You keep')}</span><span class="num">{money(item.price - item.cost)}</span></div>}
      </div>
      {moves.length > 0 && <>
        <h3 class="sec">{t('History')}</h3>
        <div class="rows on-page">{history(moves).slice(0, 20).map((m) => (
          <div class="r"><span class="grow">{t(kinds[m.kind])}{m.why ? `, ${t(m.why).toLowerCase()}` : ''}<small>{new Date(m.at).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</small></span><span class="num">{m.kind === 'count' ? m.stock : signed(m.n)}</span></div>
        ))}</div>
      </>}
    </Sheet>
  )
}

// Everything running low, by supplier, ready to send to them and to tick in when it comes
export function ShoppingList() {
  const { shop, go, toast } = useApp()
  const low = useLive(async () => (await db.items.orderBy('sort').toArray()).filter((i) => !i.hidden && isLow(i)))
  if (!low) return null
  const n = (i: Item) => i.reorder ?? USUAL
  const buy = low.filter((i) => n(i) > 0)
  const from = [...new Set(low.map((i) => i.supplier ?? ''))].sort((a, b) => (a ? 0 : 1) - (b ? 0 : 1) || a.localeCompare(b))
  const cost = buy.reduce((s, i) => s + (i.cost ?? 0) * n(i), 0)
  const set = (i: Item, v: number) => db.items.update(i.id, { reorder: v })
  const text = [shop.name, ...from.flatMap((s) => { const l = buy.filter((i) => (i.supplier ?? '') === s); return l.length ? ['', ...(s ? [s] : []), ...l.map((i) => `${n(i)} x ${i.name}`)] : [] })].join('\n')
  const arrived = async () => {
    const undo = await receiveStock(buy.map((i) => ({ id: i.id, n: n(i) })))
    toast(t('Stock updated'), undo)
    go({ name: 'tabs' })
  }
  return (
    <div class="screen">
      <Top title={t('Shopping list')} onBack={() => go({ name: 'tabs' })} />
      <main class="body">
        {from.map((s) => <>
          {(s || from.length > 1) && <h2 class="sec">{s || t('No supplier')}</h2>}
          <div class="rows">{low.filter((i) => (i.supplier ?? '') === s).map((i) => (
            <div class="ol" key={i.id}>
              <span>{i.name}<small class={i.stock! <= 0 ? 'danger' : ''}>{t('{n} left', { n: i.stock! })}</small></span>
              <div class="st">
                <button aria-label={`${t('Less')} ${i.name}`} disabled={!n(i)} onClick={() => set(i, n(i) - 1)}><Icon d={icons.minus} size={18} /></button>
                <EditCell label={`${i.name} ${t('to buy')}`} value={String(n(i))} inputMode="numeric" save={(v) => { const x = toStock(v); return x != null && x >= 0 && set(i, x) }} />
                <button aria-label={`${t('More')} ${i.name}`} onClick={() => set(i, n(i) + 1)}><Icon d={icons.plus} size={18} /></button>
              </div>
            </div>
          ))}</div>
        </>)}
        {!low.length && <p class="empty">{t('Nothing is running low')}</p>}
        {cost > 0 && <div class="between" style="padding:20px 4px 0"><span class="quiet">{t(buy.every((i) => i.cost !== undefined) ? 'Cost' : 'Cost of the items with a price')}</span><b class="num">{money(cost)}</b></div>}
      </main>
      <div class="foot">
        <button class="btn wide" disabled={!buy.length} onClick={() => share(text, t('Shopping list'))}><Icon d={icons.send} size={20} />{t('Send list')}</button>
        <button class="textbtn" disabled={!buy.length} onClick={arrived}>{t('It all arrived')}</button>
      </div>
    </div>
  )
}
