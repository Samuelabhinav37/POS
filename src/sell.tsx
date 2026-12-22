import { useEffect, useRef, useState } from 'preact/hooks'
import { db, type Item, type Option } from './db'
import { fitGrid } from './grid'
import { t } from './i18n'
import { money } from './menu'
import { addLine, countOf, discountOf, deleteOpen, emptyDraft, holdOrder, isOut, LOW, priceLines, sendToKitchen, servesFood, setQty } from './orders'
import { paidLine } from './pay'
import { billRows, kitchenRows, rowsToText } from './print/receipts'
import { AmountSheet, DiscountSheet, NoteSheet } from './order-sheets'
import { ScanButton } from './scan'
import { dropMouseFocus, Icon, icons, Kbd, share, Sheet, Stepper, useApp, useKeys, useLive, useOnline, useToken, useWide, type OptionsFor } from './ui'

const itemsLabel = (n: number) => (n === 1 ? t('1 item') : t('{n} items', { n }))

function Tile({ item, qty, left, tint, onTap }: { item: Item; qty: number; left?: number; tint: number; onTap: () => void }) {
  const out = item.soldOut || (left !== undefined && left <= 0)
  return (
    <button class="tile" data-tint={tint} data-on={!!qty} disabled={out} onClick={(e) => { dropMouseFocus(e); onTap() }}
      aria-label={`${item.name} ${out ? t('Sold out') : money(item.price)}${qty ? `, ${qty}` : ''}${!out && left !== undefined && left <= (item.lowAt ?? LOW) ? `, ${t('{n} left', { n: left })}` : ''}`}>
      {!item.soldOut && left !== undefined && left <= (item.lowAt ?? LOW) && (qty > 0 || left > 0) && <i class="left num">{t('{n} left', { n: Math.max(0, left) })}</i>}
      <b>{item.name}</b><span class="num">{money(item.price)}</span>
      {qty ? <i class="count num">{qty}</i> : out ? <i class="out">{t('Sold out')}</i> : null}
    </button>
  )
}

export function Options({ item, line }: OptionsFor) {
  const { draft, setDraft, setOptions } = useApp()
  const opts = item.options ?? []
  const [picks, setPicks] = useState<string[]>(line?.picks ?? [])
  const [qty, setQ] = useState(line?.qty ?? 1)
  const close = () => setOptions(undefined)
  // The usual choice stands when nothing else is picked, and is never written on the order
  const isOn = (o: Option, name: string) => picks.includes(name) || (o.usual === name && !o.choices.some((c) => picks.includes(c.name)))
  const toggle = (o: Option, name: string) => {
    const rest = picks.filter((p) => (o.multi ? p !== name : !o.choices.some((c) => c.name === p)))
    setPicks(picks.includes(name) || name === o.usual ? rest : [...rest, name])
  }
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
              <button class="pill" aria-pressed={isOn(o, c.name)} onClick={() => toggle(o, c.name)}>
                {t(c.name)}{c.price ? <small>+{money(c.price)}</small> : null}
              </button>
            ))}
          </div>
        </div>
      ))}
      <div class="between" style="margin-top:24px">
        <Stepper qty={qty} label={item.name} onChange={(n) => setQ(Math.max(1, n))} />
        <button class="btn" data-focus onClick={save}>{t(line ? 'Save' : 'Add')} {money(unit * qty)}<Kbd>Enter</Kbd></button>
      </div>
    </Sheet>
  )
}

// The sale just made: change to hand over, and the receipt
function Paid() {
  const { shop, last } = useApp()
  const { label, amount } = paidLine(last!)
  return (
    <div class="paid" role="status">
      <p class="quiet">{t('Order')} #{last!.token}</p>
      <div class="huge">{money(amount)}</div>
      <p class="quiet">{label}</p>
      <button class="btn sm soft" onClick={() => share(rowsToText(billRows(last!, shop)))}><Icon d={icons.send} size={20} />{t('Send receipt')}</button>
    </div>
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
  const { shop, draft, setDraft, group, setGroup, go, setOptions, covered, scanned, last } = useApp()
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
  const { total } = priceLines(draft.lines, shop, draft.discount)
  // A saved order already took its stock
  const saved = useLive(async () => (draft.id && (await db.orders.get(draft.id))?.lines) || [], [draft.id]) ?? []
  const qtyOf = (lines: typeof draft.lines, i: Item) => lines.reduce((s, l) => s + (l.itemId === i.id ? l.qty : 0), 0)
  const taken = (i: Item) => qtyOf(draft.lines, i) - qtyOf(saved, i)
  const add = (i: Item) => i.options?.length ? setOptions({ item: i }) : setDraft({ ...draft, lines: addLine(draft.lines, i) })
  const closeSearch = () => { setQuery(''); setSearching(false); search.current?.blur() }

  // On a computer: type to find, Enter adds the first match, Enter again charges
  useKeys((e) => {
    const typing = e.target === search.current
    if (covered || e.ctrlKey || e.metaKey || e.altKey || (!typing && e.target !== document.body)) return
    if (e.key === 'Escape') closeSearch()
    else if (e.key === 'Enter') {
      const first = q && shown.find((i) => !isOut(i, taken(i)))
      if (/^\d{8,14}$/.test(q)) { scanned(q); closeSearch() }
      // preventDefault, or the same Enter would press Add on the sheet that opens
      else if (first) { e.preventDefault(); add(first); setQuery('') } else if (!q && count && !e.repeat) { search.current?.blur(); go({ name: e.shiftKey && shop.qr ? 'qr' : 'cash' }) }
    } else if (!typing && /^\S$/.test(e.key)) search.current?.focus()
  })

  return (
    <>
      <main class="mid">
        <header class="top" data-searching={searching}>
          <span class="shop-name">{shop.name}</span>
          <label class="search">
            <Icon d={icons.search} size={18} />
            <input ref={search} type="search" aria-label={t('Search items')} placeholder={t('Search or scan')} value={query} onInput={(e) => setQuery(e.currentTarget.value)} />
            <Kbd>Type</Kbd>
          </label>
          <button class="iconbtn paper phone-only" aria-label={t(searching ? 'Close search' : 'Search items')}
            onClick={() => { if (searching) closeSearch(); else { setSearching(true); setTimeout(() => search.current?.focus()) } }}><Icon d={searching ? icons.x : icons.search} size={20} /></button>
          <ScanButton />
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
              <Tile key={i.id} item={i} tint={groups.indexOf(i.group) % 4} qty={qtyOf(draft.lines, i)}
                left={i.stock === undefined ? undefined : i.stock - taken(i)} onTap={() => add(i)} />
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
          {!count && last ? <>
            <span class="view num" role="status">{paidLine(last).label} <b>{money(paidLine(last).amount)}</b></span>
            <button class="btn" onClick={() => go({ name: 'bill', order: last })}>{t('Receipt')}</button>
          </> : <>
            <button class="view" aria-label={`${t('View order')}, ${itemsLabel(count)}, ${money(total)}`} disabled={!count} onClick={() => go({ name: 'review' })}><u class="num"><b>{money(total)}</b></u><span class="num">{itemsLabel(count)}</span></button>
            {shop.qr && <button class="btn" disabled={!count} onClick={() => go({ name: 'qr' })}>QR</button>}
            <button class="btn" disabled={!count} onClick={() => go({ name: 'cash' })}>{t('Cash')}</button>
          </>}
        </div>
      </main>
      {wide && <aside class="side-order" aria-label={t('Order')}><OrderPanel /></aside>}
    </>
  )
}

// The order itself: always open on a computer, opened from the Charge bar on a phone or upright tablet
export function OrderPanel({ onBack }: { onBack?: () => void }) {
  const { shop, draft, setDraft, go, setSheet, setOptions, printJobs, last } = useApp()
  const token = useToken(draft)
  const withOptions = useLive(() => db.items.filter((i) => !!i.options?.length).toArray()) ?? []
  const [more, setMore] = useState(false)
  const { taxable, tax, total } = priceLines(draft.lines, shop, draft.discount)
  const off = discountOf(draft.lines, draft.discount)
  const none = !draft.lines.length
  const food = servesFood(shop)
  useKeys((e) => { if (more && e.key === 'Escape') setMore(false) })

  const fresh = () => { setMore(false); setDraft(emptyDraft()); onBack?.() }
  const hold = async () => { await holdOrder(draft); fresh() }
  const kitchen = async () => {
    const { order, delta, newNote } = await sendToKitchen(draft)
    setDraft(emptyDraft())
    await printJobs(shop.kitchen && (delta.length || newNote) ? [kitchenRows(order, delta)] : [], { name: 'tabs' })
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
        {none && (last ? <Paid /> : <p class="empty">{t('Tap an item to start')}</p>)}
        {draft.lines.map((l) => {
          const item = !draft.id && withOptions.find((i) => i.id === l.itemId) // a saved order may already be with the kitchen
          const name = <>{l.name}{l.picks.length > 0 && <small>{l.picks.map((p) => t(p)).join(', ')}</small>}</>
          return (
            <div class="line" key={l.key}>
              {item ? <button class="name" aria-label={`${t('Options for')} ${l.name}`} onClick={() => setOptions({ item, line: l })}>{name}</button> : <span class="name">{name}</span>}
              <Stepper qty={l.qty} label={l.name} onChange={(n) => {
                const lines = setQty(draft.lines, l.key, n)
                setDraft(lines.length ? { ...draft, lines } : { ...emptyDraft(), id: draft.id, type: draft.type, table: draft.table }) // a discount must not wait for the next customer
              }} />
              <span class="num">{money(l.price * l.qty)}</span>
            </div>
          )
        })}
      </div>
      {draft.note && !none && <button class="note" onClick={() => setSheet(<NoteSheet />)}>{draft.note}</button>}
      <div class="totals num">
        <div class="links">
          <button disabled={none} onClick={() => setSheet(<DiscountSheet />)}>{t('Discount')}</button>
          <button disabled={none} onClick={() => setSheet(<NoteSheet />)}>{t('Note')}</button>
          <button onClick={() => setSheet(<AmountSheet />)}>{t('Custom amount')}</button>
        </div>
        {off > 0 && <div class="between"><span>{t('Discount')}</span><span>{money(-off)}</span></div>}
        {tax > 0 && <>
          <div class="between quiet"><span>{t('Subtotal')}</span><span>{money(taxable)}</span></div>
          <div class="between quiet"><span>{t('Tax')}</span><span>{money(tax)}</span></div>
        </>}
        <div class="between total"><span>{t('Total')}</span><span>{money(total)}</span></div>
      </div>
      <div class="foot">
        <div class="ways">
          {shop.qr && <button class="btn soft" disabled={none} onClick={() => go({ name: 'qr' })}><Icon d={icons.qr} size={20} />QR</button>}
          <button class="btn" disabled={none} onClick={() => go({ name: 'cash' })}><Icon d={icons.cash} size={20} />{t('Cash')}{!onBack && <Kbd>Enter</Kbd>}</button>
        </div>
        {shop.kitchen
          ? <button class="textbtn" disabled={none} onClick={kitchen}><Icon d={icons.chef} size={20} />{t('Kitchen first, pay later')}</button>
          : <button class="textbtn" disabled={none} onClick={hold}><Icon d={icons.saved} size={20} />{t('Pay later')}</button>}
      </div>
    </section>
  )
}
