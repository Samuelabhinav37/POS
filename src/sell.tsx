import { useEffect, useRef, useState } from 'preact/hooks'
import { undoPaid } from './cards'
import { useCardPay } from './cards-view'
import { CustomerRow } from './customers-view'
import { choicesOf, chosenOf, isOn, onSide, openOptions, SIDES } from './choices'
import { db, type Item, type Option } from './db'
import { PayCard, SellCard, useCards } from './gift-view'
import { fitGrid } from './grid'
import { t } from './i18n'
import { money } from './menu'
import { addLine, countOf, discountName, discountOf, deleteOpen, emptyDraft, giftOf, hasHome, holdOrder, isOut, leaveOrder, leftOf, LOW, paidOf, priceLines, restOf, sendToKitchen, servesFood, setQty, } from './orders'
import { paidLine } from './pay'
import { billRows, checkRows, kitchenRows, rowsToText, where } from './print/receipts'
import { LockBtn } from './people-view'
import { AmountSheet, DiscountSheet, NoteSheet } from './order-sheets'
import { ScanButton } from './scan'
import { stockOf } from './sizes'
import { SizePick } from './sizes-view'
import { noOf } from './till'
import { TillLine } from './tills-view'
import { BackBtn, dropMouseFocus, Icon, icons, Kbd, share, Sheet, Stepper, useApp, useKeys, useLive, useOnline, useToken, useWide, type OptionsFor } from './ui'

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

const HalfIcon = ({ side }: { side: string }) => (
  <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill={side ? 'none' : 'currentColor'} stroke="currentColor" stroke-width="1.6" />{side && <path d={`M12 3a9 9 0 0 ${side === 'Left' ? 0 : 1} 0 18z`} fill="currentColor" />}</svg>
)
const spots = [[20, 30], [48, 62], [14, 78], [60, 28], [30, 54], [62, 48], [34, 14]]
const colors = ['#c4302b', '#b9a58a', '#a06fa3', '#4f8a4b', '#8a4a2f', '#333', '#fff']

// What goes on which half, as it will look
function Pie({ option, picks }: { option: Option; picks: string[] }) {
  const on = (side: string) => option.choices.map((c) => c.name).filter((n) => picks.includes(n) || picks.includes(onSide(side, n)))
  return (
    <div class="pie">
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <circle cx="100" cy="100" r="96" fill="#dfb06c" /><circle cx="100" cy="100" r="82" fill="#f6d98b" />
        {SIDES.map((s) => { const l = on(s); return l.length > 0 && spots.map(([x, y], i) => <circle cx={s === 'Left' ? 92 - x * 0.95 : 108 + x * 0.95} cy={30 + y * 1.6} r="9" fill={colors[option.choices.findIndex((c) => c.name === l[i % l.length]) % colors.length]} />) })}
        <path d="M100 4v192" stroke="#111" stroke-width="2" />
      </svg>
      <div class="duo">{SIDES.map((s) => <div><b>{t(s)}</b><p>{on(s).map((n) => t(n)).join(', ') || t('Plain')}</p></div>)}</div>
    </div>
  )
}

export function Options({ item, line }: OptionsFor) {
  const { draft, setDraft, setOptions } = useApp()
  const [picks, setPicks] = useState<string[]>(line?.picks ?? [])
  const [qty, setQ] = useState(line?.qty ?? 1)
  const close = () => setOptions(undefined)
  const opts = openOptions(item, picks)
  const halves = opts.find((o) => o.halves)
  const toggle = (o: Option, name: string) => {
    const rest = picks.filter((p) => (o.multi ? p !== name : !o.choices.some((c) => c.name === p)))
    setPicks(picks.includes(name) || name === o.usual ? rest : [...rest, name])
  }
  const put = (name: string, side: string) => { // left, right or whole, never two of them
    const pick = side ? onSide(side, name) : name
    const rest = picks.filter((p) => p !== name && !SIDES.some((s) => p === onSide(s, name)))
    setPicks(picks.includes(pick) ? rest : [...rest, pick])
  }
  const unit = item.price + chosenOf(item, picks).reduce((s, c) => s + c.price, 0)
  const save = () => {
    const rest = line ? draft.lines.filter((l) => l.key !== line.key) : draft.lines
    setDraft({ ...draft, lines: addLine(rest, item, picks, qty) })
    close()
  }
  return (
    <Sheet onClose={close} label={item.name} big={!!halves}>
      <h2 class="h">{item.name}</h2>
      <div class={halves ? 'pz' : ''}>{halves && <Pie option={halves} picks={picks} />}<div>
      {opts.map((o) => (
        <div role="group" aria-label={t(o.name)} key={o.name}>
          <div class="sec">{t(o.name)}</div>
          {o.halves ? <div class="rows on-page">{o.choices.map((c) => {
            const half = SIDES.some((s) => picks.includes(onSide(s, c.name))), price = half ? choicesOf(o).find((x) => x.name === onSide('Left', c.name))!.price : c.price
            return (
              <div class="r"><span>{t(c.name)}{price > 0 && <small class="num">+{money(price)}</small>}</span>
                <span class="hv">{['Left', '', 'Right'].map((s) => <button aria-label={`${c.name}, ${t(s || 'Whole')}`} aria-pressed={picks.includes(s ? onSide(s, c.name) : c.name)} onClick={() => put(c.name, s)}><HalfIcon side={s} /></button>)}</span></div>
            )
          })}</div> : <div class="pills wrap">
            {o.choices.map((c) => (
              <button class="pill" aria-pressed={isOn(o, picks, c.name)} onClick={() => toggle(o, c.name)}>
                {t(c.name)}{c.price ? <small>+{money(c.price)}</small> : null}
              </button>
            ))}
          </div>}
        </div>
      ))}
      </div></div>
      <div class="between sheet-foot">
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
      <p class="quiet">{t('Order')} #{noOf(last!)}</p>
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
  const { tills, shop, draft, setDraft, group, setGroup, go, setOptions, setSheet, covered, scanned, last } = useApp()
  const online = useOnline()
  const token = useToken(draft)
  const wide = useWide()
  const all = useLive(() => db.items.orderBy('sort').filter((i) => !i.hidden).toArray()) ?? []
  const items = all.filter((i) => !i.of)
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
  const total = leftOf(draft, shop), rest = restOf(draft, shop), part = !!draft.payments?.length && !rest
  const card = useCardPay(part ? 0 : total, rest)
  // A saved order already took its stock
  const saved = useLive(async () => (draft.id && (await db.orders.get(draft.id))?.lines) || [], [draft.id]) ?? []
  const qtyOf = (lines: typeof draft.lines, i: Item) => lines.reduce((s, l) => s + (l.itemId === i.id ? l.qty : 0), 0)
  const taken = (i: Item) => qtyOf(draft.lines, i) - qtyOf(saved, i)
  const sizes = (i: Item) => all.filter((x) => x.of === i.id)
  const left = (i: Item): number | undefined => {
    if (!i.sizes) return i.stock === undefined ? undefined : i.stock - taken(i)
    const kids = sizes(i)
    return kids.some((k) => k.stock === undefined) ? undefined : (stockOf(kids) ?? 0) - kids.reduce((s, k) => s + taken(k), 0)
  }
  const count1 = (i: Item) => (i.sizes ? sizes(i).reduce((s, k) => s + qtyOf(draft.lines, k), 0) : qtyOf(draft.lines, i))
  const add = (i: Item) => i.sizes ? setSheet(<SizePick item={i} sizes={sizes(i)} left={left} />) : i.options?.length ? setOptions({ item: i }) : setDraft({ ...draft, lines: addLine(draft.lines, i) })
  const closeSearch = () => { setQuery(''); setSearching(false); search.current?.blur() }

  // On a computer: type to find, Enter adds the first match, Enter again charges
  useKeys((e) => {
    const typing = e.target === search.current
    if (covered || e.ctrlKey || e.metaKey || e.altKey || (!typing && e.target !== document.body)) return
    if (e.key === 'Escape') closeSearch()
    else if (e.key === 'Enter') {
      const first = q && shown.find((i) => !isOut(i, taken(i)) && !((left(i) ?? 1) <= 0))
      if (/^\d{8,14}$/.test(q)) { scanned(q); closeSearch() }
      // preventDefault, or the same Enter would press Add on the sheet that opens
      else if (first) { e.preventDefault(); add(first); setQuery('') } else if (!q && count && !e.repeat) { search.current?.blur(); if (card && !part && !e.shiftKey) return void card.start(); go({ ...(part ? { name: 'split' } : { name: e.shiftKey && shop.qr ? 'qr' : 'cash', part: rest }) }) }
    } else if (!typing && /^\S$/.test(e.key)) search.current?.focus()
  })

  return (
    <>
      <main class="mid">
        <header class="top" data-searching={searching}>
          {hasHome(shop) && <button class="iconbtn back" aria-label={t('Back')} onClick={async () => { await leaveOrder(draft); setDraft(emptyDraft()) }}><Icon d={icons.back} size={24} /></button>}
          <span class="shop-name">{hasHome(shop) && draft.type !== 'here' ? where(draft) : shop.name}</span>
          <label class="search">
            <Icon d={icons.search} size={18} />
            <input ref={search} type="search" aria-label={t('Search items')} placeholder={t('Search or scan')} value={query} onInput={(e) => setQuery(e.currentTarget.value)} />
            <Kbd>Type</Kbd>
          </label>
          <button class="iconbtn paper phone-only" aria-label={t(searching ? 'Close search' : 'Search items')}
            onClick={() => { if (searching) closeSearch(); else { setSearching(true); setTimeout(() => search.current?.focus()) } }}><Icon d={searching ? icons.x : icons.search} size={20} /></button>
          <ScanButton />
          <LockBtn />
          {token && <span class="token num phone-only">#{token}</span>}
        </header>
        {tills.length || card ? <TillLine /> : !online && <div class="banner" role="status"><Icon d={icons.off} size={18} /> {t('Offline, orders are saved')}</div>}
        {groups.length > 1 && (
          <div class="pills groups phone-only">
            {[null, ...groups].map((g) => <button class="pill" aria-pressed={group === g} onClick={() => setGroup(g)}>{t(g ?? 'All')}</button>)}
          </div>
        )}
        <div class="gridbox" ref={ref}>
          {w > 0 && <div class="grid" style={{ gridTemplateColumns: `repeat(${fit.cols},minmax(0,1fr))`, gridAutoRows: `${fit.tile}px`, gap: `${gap}px` }}>
            {shown.slice(at * fit.per, (at + 1) * fit.per).map((i) => (
              <Tile key={i.id} item={i} tint={groups.indexOf(i.group) % 4} qty={count1(i)} left={left(i)} onTap={() => add(i)} />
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
            <button class="view num" onClick={() => go({ name: 'review' })}><span role="status">{paidLine(last).label} <b>{money(paidLine(last).amount)}</b></span></button>
            <button class="btn" onClick={() => go({ name: 'bill', order: last })}>{t('Receipt')}</button>
          </> : <>
            <button class="view" aria-label={`${t('View order')}, ${itemsLabel(count)}, ${money(total)}`} onClick={() => go({ name: 'review' })}><u class="num"><b>{money(total)}</b></u><span class="num">{itemsLabel(count)}</span></button>
            {part ? <button class="btn" onClick={() => go({ name: 'split' })}>{t('Next payment')}</button> : <>
              {shop.qr && !card && <button class="btn" disabled={!count} onClick={() => go({ name: 'qr', part: rest })}>QR</button>}
              <button class="btn" disabled={!count} onClick={() => go({ name: 'cash', part: rest })}>{t('Cash')}</button>
              {card && <button class="btn" disabled={!count || card.off} onClick={card.start}>{t('Card')}</button>}</>}
          </>}
        </div>
      </main>
      {wide && <aside class="side-order" aria-label={t('Order')}><OrderPanel /></aside>}
    </>
  )
}

// The order itself: always open on a computer, opened from the Charge bar on a phone or upright tablet
export function OrderPanel({ onBack }: { onBack?: () => void }) {
  const { shop, draft, setDraft, go, setSheet, setOptions, printJobs, last, setMoving, approve } = useApp()
  const token = useToken(draft)
  const withOptions = useLive(() => db.items.filter((i) => !!i.options?.length).toArray()) ?? []
  const sent = useLive(async () => (draft.id && (await db.orders.get(draft.id))?.sent) || {}, [draft.id]) ?? {} // taking off what the kitchen already has needs an owner
  const [more, setMore] = useState(false)
  const { lines: priced, tax, total } = priceLines(draft.lines, shop, draft.discount, draft.type)
  const off = discountOf(draft.lines, draft.discount)
  const none = !draft.lines.length, paid = paidOf(draft), rest = restOf(draft, shop)
  const gifts = giftOf(draft.lines), cards = useCards() && !gifts // a gift card never buys a gift card
  const food = servesFood(shop), seated = shop.kind === 'restaurant' // the tables screen already asked where
  useKeys((e) => { if (more && e.key === 'Escape') setMore(false) })

  const card = useCardPay(paid && !rest ? 0 : total - paid, rest)
  const undoCard = async () => { try { const { payments } = await undoPaid(draft.id!, draft.payments!.length - 1); setDraft((d) => ({ ...d, payments, split: undefined })) } catch { go({ name: 'split' }) } } // Split says why it cannot
  const fresh = () => { setMore(false); setDraft(emptyDraft()); onBack?.() }
  const remove = async () => {
    const go = async (ok?: string) => { if (draft.id) await deleteOpen(draft.id, undefined, (key) => ok ?? draft.okOff?.[key]); fresh() }
    const was = draft.id && (await db.orders.get(draft.id))?.sent
    setMore(false)
    if (was && Object.keys(was).length) approve(t('Owner PIN to delete the order'), go); else go()
  }
  const hold = async () => { await holdOrder(draft); fresh() }
  const pickTable = async () => { const o = await holdOrder(draft); fresh(); setMoving(o) }
  const bill = async () => {
    const o = await holdOrder(draft)
    await db.orders.update(o.id, { billAt: Date.now() })
    setDraft(emptyDraft())
    await printJobs([checkRows(o, shop)], { name: 'tabs' })
  }
  const kitchen = async () => {
    const { order, delta, newNote } = await sendToKitchen(draft)
    setDraft(emptyDraft())
    await printJobs(shop.kitchen && (delta.length || newNote) ? [kitchenRows(order, delta)] : [], { name: 'tabs' })
  }
  const sellCard = !paid && <button onClick={() => setSheet(<SellCard />)}>{t('Sell gift card')}</button> // with the items on a phone, where a second row of links would push the buttons off
  return (
    <section class="order">
      <header class="top">
        {onBack && <BackBtn onClick={onBack} />}
        <h2 class="h">{seated && draft.type !== 'here' ? where(draft) : t('Order')}</h2>
        {token && <span class="token num">#{token}</span>}
        <button class="iconbtn" aria-label={t('More')} aria-expanded={more} disabled={none && !draft.id} onClick={() => setMore(!more)}><Icon d={icons.more} size={24} /></button>
      </header>
      {more && <>
        <div class="away" onClick={() => setMore(false)} />
        <div class="pop">
          {!none && <button onClick={hold}>{t('Save for later')}</button>}
          {!paid && <button class="danger" onClick={remove}>{t(draft.id ? 'Delete order' : 'Clear order')}</button>}
        </div>
      </>}
      <CustomerRow />
      {food && !seated && (
        <div class="pills types">
          {([['here', 'Here'], ['togo', 'To go'], ['table', 'Table']] as const).map(([k, name]) => (
            <button class="pill" aria-pressed={draft.type === k} disabled={paid > 0} onClick={() => setDraft({ ...draft, type: k })}>{t(name)}</button>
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
              {l.gift && !paid ? <button class="iconbtn quiet" aria-label={`${t('Remove')} ${l.name} ${money(l.price)}`} onClick={() => setDraft((d) => ({ ...d, lines: setQty(d.lines, l.key, 0) }))}><Icon d={icons.x} size={18} /></button> : paid ? <span class="num">{l.qty}</span> : <Stepper qty={l.qty} label={l.name} onChange={(n) => {
                const set = (ok?: string) => setDraft((d) => {
                  const lines = setQty(d.lines, l.key, n), okOff = ok ? { ...d.okOff, [l.key]: ok } : d.okOff
                  return lines.length ? { ...d, lines, okOff } : { ...emptyDraft(), id: d.id, type: d.type, table: d.table, started: true, who: d.who, customer: d.customer, booking: d.booking, okOff } // a discount must not wait for the next customer
                })
                if (n < l.qty && n < (sent[l.key] ?? 0)) approve(t('Owner PIN to take off {name}', { name: l.name }), set); else set()
              }} />}
              <span class="num">{money(l.price * l.qty)}</span>
            </div>
          )
        })}
        {onBack && <div class="links">{sellCard}</div>}
      </div>
      {draft.note && !none && <button class="note" onClick={() => setSheet(<NoteSheet />)}>{draft.note}</button>}
      <div class="totals num">
        <div class="links">
          <button disabled={paid > 0 || draft.lines.every((l) => l.gift)} onClick={() => setSheet(<DiscountSheet />)}>{t('Discount')}</button>
          <button disabled={none} onClick={() => setSheet(<NoteSheet />)}>{t('Note')}</button>
          {!rest && <button disabled={paid > 0} onClick={() => setSheet(<AmountSheet />)}>{t('Custom amount')}</button>}
          <button disabled={!total} onClick={() => go({ name: 'split' })}>{t('Split')}</button>
          {!onBack && sellCard}
          {rest && <button onClick={() => approve(t('Owner PIN to undo the payment'), undoCard)}>{t('Undo gift card')}</button>}
          {seated && <button disabled={none} onClick={pickTable}>{t(draft.type === 'table' ? 'Move table' : 'Pick a table')}</button>}
          {seated && draft.type === 'table' && <button disabled={none} onClick={bill}>{t(shop.printer === 'none' ? 'Bill given' : 'Print bill')}</button>}
        </div>
        {(off > 0 || tax > 0 || (gifts > 0 && total > gifts)) && <div class="between quiet"><span>{t('Subtotal')}</span><span>{money(priced.reduce((s, l) => s + l.gross, -gifts))}</span></div>}
        {off > 0 && <div class="between"><span>{discountName(draft.discount)}</span><span>{money(-off)}</span></div>}
        {tax > 0 && <div class="between quiet"><span>{t('Tax')}</span><span>{money(tax)}</span></div>}
        {gifts > 0 && total > gifts && <div class="between"><span>{t('Gift cards')}</span><span>{money(gifts)}</span></div>}
        {paid > 0 && <div class="between"><span>{t(rest ? 'Paid by gift card' : 'Paid')}</span><span>{money(-paid)}</span></div>}
        <div class="between total"><span>{t(paid ? 'Left' : 'Total')}</span><span>{money(total - paid)}</span></div>
      </div>
      <div class="foot">
        {seated && shop.kitchen && <button class="btn wide soft" disabled={none} onClick={kitchen}><Icon d={icons.chef} size={20} />{t('Send to kitchen')}</button>}
        {card && !(paid && !rest) && <button class="btn wide" disabled={none || card.off} onClick={card.start}><Icon d={icons.card} size={20} />{t('Card')}{!onBack && <Kbd>Enter</Kbd>}</button>}
        <div class="ways">
          {paid && !rest ? <button class="btn" onClick={() => go({ name: 'split' })}>{t('Next payment')}{!onBack && <Kbd>Enter</Kbd>}</button> : <>
            {shop.qr && <button class="btn soft" disabled={none} onClick={() => go({ name: 'qr', part: rest })}>{!cards && !card && <Icon d={icons.qr} size={20} />}QR</button>}
            {cards && <button class="btn soft" onClick={() => setSheet(<PayCard />)}>{t('Gift card')}</button>}
            <button class={card ? 'btn soft' : 'btn'} disabled={none} onClick={() => go({ name: 'cash', part: rest })}>{!card && <Icon d={icons.cash} size={20} />}{t('Cash')}{!onBack && !cards && !card && <Kbd>Enter</Kbd>}</button></>}
        </div>
        {seated && shop.kitchen ? null : shop.kitchen
          ? <button class="textbtn" disabled={none} onClick={kitchen}><Icon d={icons.chef} size={20} />{t('Kitchen first, pay later')}</button>
          : <button class="textbtn" disabled={none} onClick={hold}><Icon d={icons.saved} size={20} />{t('Pay later')}</button>}
      </div>
    </section>
  )
}
