import { useEffect, useRef, useState } from 'preact/hooks'
import { db, type Item } from './db'
import { fitGrid } from './grid'
import { t } from './i18n'
import { money } from './menu'
import { addLine, countOf, deleteOpen, emptyDraft, holdOrder, priceLines, sendToKitchen, servesFood, setQty } from './orders'
import { kitchenRows } from './print/receipts'
import { Icon, icons, Kbd, Sheet, Stepper, useApp, useHold, useKeys, useLive, useOnline, useToken, useWide, type OptionsFor } from './ui'

const itemsLabel = (n: number) => (n === 1 ? t('1 item') : t('{n} items', { n }))

function Tile({ item, qty, tint, onTap, onHold }: { item: Item; qty: number; tint: number; onTap: () => void; onHold: () => void }) {
  const hold = useHold(onTap, onHold)
  return (
    <button class="tile" data-tint={tint} data-on={!!qty} disabled={item.soldOut} {...hold} aria-label={`${item.name} ${item.soldOut ? t('Sold out') : money(item.price)}${qty ? `, ${qty}` : ''}`}>
      <b>{item.name}</b><span class="num">{money(item.price)}</span>
      {item.soldOut ? <i class="out">{t('Sold out')}</i> : qty ? <i class="count num">{qty}</i> : null}
    </button>
  )
}

export function Options({ item, line }: OptionsFor) {
  const { draft, setDraft, setOptions } = useApp()
  const opts = item.options ?? []
  const [picks, setPicks] = useState<string[]>(line?.picks ?? [])
  const [qty, setQ] = useState(line?.qty ?? 1)
  const close = () => setOptions(undefined)
  const toggle = (multi: boolean | undefined, names: string[], name: string) =>
    setPicks(picks.includes(name) ? picks.filter((p) => p !== name) : [...picks.filter((p) => multi || !names.includes(p)), name])
  const unit = item.price + opts.flatMap((o) => o.choices).filter((c) => picks.includes(c.name)).reduce((s, c) => s + c.price, 0)
  const save = () => {
    const rest = line ? draft.lines.filter((l) => l.key !== line.key) : draft.lines
    setDraft({ ...draft, lines: addLine(rest, item, picks, qty) })
    close()
  }
  return (
    <Sheet onClose={close} label={item.name}>
      <h2 class="h">{item.name}</h2>
      {opts.map((o) => (
        <div role="group" aria-label={t(o.name)}>
          <div class="sec">{t(o.name)}</div>
          <div class="pills wrap">
            {o.choices.map((c) => (
              <button class="pill" aria-pressed={picks.includes(c.name)} onClick={() => toggle(o.multi, o.choices.map((x) => x.name), c.name)}>
                {t(c.name)}{c.price ? <small>+{money(c.price)}</small> : null}
              </button>
            ))}
          </div>
        </div>
      ))}
      <div class="between" style="margin-top:24px">
        <Stepper qty={qty} label={item.name} onChange={(n) => setQ(Math.max(1, n))} />
        <button class="btn" onClick={save}>{t(line ? 'Save' : 'Add')} {money(unit * qty)}</button>
      </div>
    </Sheet>
  )
}

function useBox() {
  const ref = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ w: 0, h: 0 })
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(ref.current!)
    return () => ro.disconnect()
  }, [])
  return { ref, ...box }
}

export function Sell() {
  const { shop, draft, setDraft, group, setGroup, go, setPaySheet, setOptions, covered } = useApp()
  const online = useOnline()
  const token = useToken(draft)
  const wide = useWide()
  const items = useLive(() => db.items.orderBy('sort').filter((i) => !i.hidden).toArray()) ?? []
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false) // phone only: the field replaces the shop name
  const [page, setPage] = useState(0)
  const search = useRef<HTMLInputElement>(null)
  const { ref, w, h } = useBox()

  const groups = [...new Set(items.map((i) => i.group))]
  const q = query.trim().toLowerCase()
  const shown = items.filter((i) => (q ? i.name.toLowerCase().includes(q) : !group || i.group === group))
  const gap = w < 500 ? 12 : 16
  const fit = fitGrid(w, h, shown.length, gap)
  const at = Math.min(page, fit.pages - 1)
  useEffect(() => setPage(0), [q, group])

  const count = countOf(draft.lines)
  const { total } = priceLines(draft.lines, shop)
  const add = (i: Item) => setDraft({ ...draft, lines: addLine(draft.lines, i) })
  const closeSearch = () => { setQuery(''); setSearching(false); search.current?.blur() }

  // On a computer: type to find, Enter adds the first match, Enter again charges
  useKeys((e) => {
    const typing = e.target === search.current
    if (covered || e.ctrlKey || e.metaKey || e.altKey || (!typing && e.target !== document.body)) return
    if (e.key === 'Escape') closeSearch()
    else if (e.key === 'Enter') {
      const first = q && shown.find((i) => !i.soldOut)
      if (first) { add(first); setQuery('') } else if (!q && count) { search.current?.blur(); setPaySheet(true) }
    } else if (!typing && /^\S$/.test(e.key)) search.current?.focus()
  })

  return (
    <>
      <main class="mid">
        <header class="top" data-searching={searching}>
          <span class="shop-name">{shop.name}</span>
          <label class="search">
            <Icon d={icons.search} size={18} />
            <input ref={search} type="search" aria-label={t('Search items')} placeholder={t('Search items')} value={query} onInput={(e) => setQuery(e.currentTarget.value)} />
            <Kbd>Type</Kbd>
          </label>
          <button class="iconbtn paper phone-only" aria-label={t(searching ? 'Close search' : 'Search items')}
            onClick={() => { if (searching) closeSearch(); else { setSearching(true); setTimeout(() => search.current?.focus()) } }}><Icon d={searching ? icons.x : icons.search} size={20} /></button>
          {token && <span class="token num phone-only">#{token}</span>}
        </header>
        {!online && <div class="banner" role="status"><Icon d={icons.off} size={18} /> {t('Offline, orders are saved')}</div>}
        {groups.length > 1 && (
          <div class="pills groups phone-only">
            {[null, ...groups].map((g) => <button class="pill" aria-pressed={group === g} onClick={() => setGroup(g)}>{t(g ?? 'All')}</button>)}
          </div>
        )}
        <div class="gridbox" ref={ref}>
          {w > 0 && <div class="grid" style={{ gridTemplateColumns: `repeat(${fit.cols},minmax(0,1fr))`, gridAutoRows: `${fit.tile}px`, gap: `${gap}px` }}>
            {shown.slice(at * fit.per, (at + 1) * fit.per).map((i) => (
              <Tile key={i.id} item={i} tint={groups.indexOf(i.group) % 4} qty={draft.lines.filter((l) => l.itemId === i.id).reduce((s, l) => s + l.qty, 0)}
                onTap={() => add(i)} onHold={() => i.options?.length && setOptions({ item: i })} />
            ))}
          </div>}
          {q && !shown.length && <p class="empty">{t('Nothing found')}</p>}
          {fit.pages > 1 && (
            <div class="pager">
              <button class="iconbtn paper" aria-label={t('Previous page')} disabled={at === 0} onClick={() => setPage(at - 1)}><Icon d={icons.back} size={20} /></button>
              <span class="num">{t('Page {a} of {b}', { a: at + 1, b: fit.pages })}</span>
              <button class="iconbtn paper" aria-label={t('Next page')} disabled={at === fit.pages - 1} onClick={() => setPage(at + 1)}><Icon d={icons.next} size={20} /></button>
            </div>
          )}
        </div>
        <div class="cartbar">
          <button class="view" disabled={!count} onClick={() => go({ name: 'review' })}><span class="num">{itemsLabel(count)}</span>{count > 0 && <u>{t('View order')}</u>}</button>
          <button class="btn" disabled={!count} onClick={() => setPaySheet(true)}>{t('Charge')} {money(total)}</button>
        </div>
      </main>
      {wide && <aside class="side-order" aria-label={t('Order')}><OrderPanel /></aside>}
    </>
  )
}

// The order itself: always open on a computer, opened from the Charge bar on a phone or upright tablet
export function OrderPanel({ onBack }: { onBack?: () => void }) {
  const { shop, draft, setDraft, go, setPaySheet, setOptions, printJobs } = useApp()
  const token = useToken(draft)
  const withOptions = useLive(() => db.items.filter((i) => !!i.options?.length).toArray()) ?? []
  const [more, setMore] = useState(false)
  const { taxable, tax, total } = priceLines(draft.lines, shop)
  const none = !draft.lines.length
  const food = servesFood(shop)
  useKeys((e) => { if (more && e.key === 'Escape') setMore(false) })

  const fresh = () => { setMore(false); setDraft(emptyDraft()); onBack?.() }
  const hold = async () => { await holdOrder(draft); fresh() }
  const kitchen = async () => {
    const { order, delta } = await sendToKitchen(draft)
    setDraft(emptyDraft())
    await printJobs(shop.kitchen && delta.length ? [kitchenRows(order, delta)] : [], { name: 'tabs' })
  }
  return (
    <section class="order">
      <header class="top">
        {onBack && <button class="iconbtn back" aria-label={t('Back')} onClick={onBack}><Icon d={icons.back} size={24} /></button>}
        <h2 class="h">{t('Order')}</h2>
        {token && <span class="token num">#{token}</span>}
        <button class="iconbtn" aria-label={t('More')} aria-expanded={more} disabled={none && !draft.id} onClick={() => setMore(!more)}><Icon d={icons.more} size={24} /></button>
      </header>
      {more && <>
        <div class="away" onClick={() => setMore(false)} />
        <div class="pop">
          {!none && <button onClick={hold}>{t('Save for later')}</button>}
          <button class="danger" onClick={async () => { if (draft.id) await deleteOpen(draft.id); fresh() }}>{t(draft.id ? 'Delete order' : 'Clear order')}</button>
        </div>
      </>}
      {food && (
        <div class="pills types">
          {([['here', 'Here'], ['togo', 'To go'], ['table', 'Table']] as const).map(([k, name]) => (
            <button class="pill" aria-pressed={draft.type === k} onClick={() => setDraft({ ...draft, type: k })}>{t(name)}</button>
          ))}
          {draft.type === 'table' && <input class="table-no" aria-label={t('Table number')} placeholder={t('No.')} inputMode="numeric" maxLength={4} value={draft.table ?? ''} onInput={(e) => setDraft({ ...draft, table: e.currentTarget.value })} />}
        </div>
      )}
      <div class="lines">
        {none && <p class="empty">{t('Tap an item to start')}</p>}
        {draft.lines.map((l) => {
          const item = !draft.id && withOptions.find((i) => i.id === l.itemId) // a saved order may already be with the kitchen
          const name = <>{l.name}{l.picks.length > 0 && <small>{l.picks.map((p) => t(p)).join(', ')}</small>}</>
          return (
            <div class="line" key={l.key}>
              {item ? <button class="name" aria-label={`${t('Options for')} ${l.name}`} onClick={() => setOptions({ item, line: l })}>{name}</button> : <span class="name">{name}</span>}
              <Stepper qty={l.qty} label={l.name} onChange={(n) => setDraft({ ...draft, lines: setQty(draft.lines, l.key, n) })} />
              <span class="num">{money(l.price * l.qty)}</span>
            </div>
          )
        })}
      </div>
      <div class="totals num">
        {tax > 0 && <>
          <div class="between quiet"><span>{t('Subtotal')}</span><span>{money(taxable)}</span></div>
          <div class="between quiet"><span>{t('Tax')}</span><span>{money(tax)}</span></div>
        </>}
        <div class="between total"><span>{t('Total')}</span><span>{money(total)}</span></div>
      </div>
      <div class="foot">
        <button class="btn wide" disabled={none} onClick={() => setPaySheet(true)}>{t('Charge')} {money(total)}{!onBack && <Kbd>Enter</Kbd>}</button>
        {shop.kitchen
          ? <button class="textbtn" disabled={none} onClick={kitchen}><Icon d={icons.chef} size={20} />{t('Kitchen first, pay later')}</button>
          : <button class="textbtn" disabled={none} onClick={hold}><Icon d={icons.saved} size={20} />{t('Pay later')}</button>}
      </div>
    </section>
  )
}
