import type { ComponentChildren } from 'preact'
import { useMemo, useRef, useState } from 'preact/hooks'
import { cardLeft, cardName, refundToCard } from './cards'
import { CustomerList } from './customers-view'
import { db, type Order, type Refund } from './db'
import { t } from './i18n'
import { readyOrders, RECENT } from './kitchen'
import { holdCard, waiting } from './link'
import { money } from './menu'
import { closeId, dayOf, draftOf, holdOrder, leftOf, refundLeft, refundLines, refundOrder, refundSum, servesFood, tipLeft, undoRefund } from './orders'
import { renderRows } from './print/render'
import { personName } from './people'
import { billRows, how as paidHow, rowsToText, where } from './print/receipts'
import { here, noOf, tillName, tillOf } from './till'
import { pairOf, TillLine, useOpen } from './tills-view'
import { Icon, icons, Stepper, Switch, Top, share, useApp, useLive, useNow, useWide } from './ui'

export function OrdersTab() {
  const { shop, draft, setDraft, setTab, go, openKitchen, tills } = useApp()
  const now = useNow(), look = useOpen()
  const tickets = useLive(() => db.tickets.where('at').above(Date.now() - RECENT).toArray())
  const link = useLive(async () => ({ me: await db.link.get('me'), synced: await db.synced.toArray() }))
  const far = waiting(link?.me, tickets ?? [], link?.synced ?? [], now)
  const wide = useWide()
  const open = useLive(() => db.orders.where('status').equals('open').sortBy('createdAt'))
  const ready = readyOrders(tickets ?? [], now, open ?? [])
  const paid = useLive(async () => (await db.orders.where('day').equals(dayOf()).filter((o) => o.status === 'paid').sortBy('paidAt')).reverse())
  const [query, setQuery] = useState('')
  const [people, setPeople] = useState(false)
  const q = query.trim().toLowerCase()
  // Any paid order ever, by receipt number, item or note
  // shortcut: reads every order, fine to tens of thousands; index the words if a shop outgrows that
  const found = useLive(async () => (q ? (await db.orders.where('status').equals('paid').filter((o) => o.billNo?.toLowerCase() === q || o.lines.some((l) => l.name.toLowerCase().includes(q)) || !!o.note?.toLowerCase().includes(q) || !!o.who?.toLowerCase().includes(q)).toArray()).sort((a, b) => b.paidAt! - a.paidAt!).slice(0, 50) : undefined), [q])
  const refunded = useLive(async () => (await db.refunds.toArray()).reduce((m, r) => m.set(r.orderId, (m.get(r.orderId) ?? 0) + r.amount), new Map<string, number>()))
  if (!open || !paid) return <main class="page" />

  const resume = async (o: Order) => {
    if (draft.id !== o.id) {
      if (draft.lines.length) await holdOrder(draft) // never lose the order that was on screen
      setDraft(draftOf(o))
    }
    setTab('Sell')
    if (!wide) go({ name: 'review' })
  }
  const list = q ? found ?? [] : paid
  const twice = new Set(list.flatMap((o) => (o.twice && o.clash ? [o.id, o.clash] : [])))
  const state = (o: Order) => pairOf(o, open) ? <b class="danger">{t('Changed on two tills')}</b>
    : twice.has(o.id) ? <b class="danger">{t('Paid on two tills')}</b>
    : tills.length && o.status === 'open' && o.on && o.on !== here.till ? <b class="ready">{t('Open on {till}', { till: tillName(shop, o.on) })}</b>
    : o.charge ? <b class="danger">{t('Checking the card')}</b>
    : far.orders.has(o.id) ? <b class="danger">{t('Not in the kitchen yet')}</b> : ready.has(o.id) ? <b class="ready">{t('Ready')}</b> : undefined
  const how = (o: Order) => [
    ...(q ? [new Date(o.paidAt!).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })] : []),
    [...new Set(o.payments!.map((p) => (p.last4 ? `${t('Card')}, ${paidHow(p)}` : paidHow(p))))].join(' + '),
    ...(personName(shop, o.by) ? [personName(shop, o.by)!] : []),
    ...(o.who ? [o.who] : []),
    ...(refunded?.has(o.id) ? [t('Refunded')] : []),
  ].join(', ')
  const row = (o: Order, note: ComponentChildren, total: number, onClick: () => void) => (
    <button class="r" onClick={onClick}>
      <b class="num">#{noOf(o)}</b>
      <span class="grow">{o.lines.map((l) => (l.qty > 1 ? `${l.qty} ${l.name}` : l.name)).join(', ')}<small>{state(o) && <>{state(o)}, </>}{note}</small></span>
      <span class="num">{money(total)}</span>
    </button>
  )
  return (
    <main class="page">
      <Top title={t('Orders')} right={<><label class="search"><Icon d={icons.search} size={18} /><input type="search" aria-label={t(people ? 'Find a customer' : 'Find a past order')} placeholder={t(people ? 'Name or phone' : 'Past orders')} value={query} onInput={(e) => setQuery(e.currentTarget.value)} /></label>{shop.kitchen && <button class="btn sm soft" aria-label={t('Kitchen screen')} onClick={openKitchen}><Icon d={icons.chef} size={20} /><span class="wide-only">{t('Kitchen screen')}</span></button>}</>} />
      <TillLine />
      {far.off && <div class="wait-line" role="status"><Icon d={icons.off} size={20} />{far.orders.size ? t(far.orders.size > 1 ? 'Kitchen screen offline, {n} orders waiting' : 'Kitchen screen offline, 1 order waiting', { n: far.orders.size }) : t('Kitchen screen offline')}</div>}
      <div class="pills groups">{([['Orders', false], ['Customers', true]] as const).map(([name, on]) => <button class="pill" aria-pressed={people === on} onClick={() => { setPeople(on); setQuery('') }}>{t(name)}</button>)}</div>
      {people ? <CustomerList query={query} /> : <div class="body halves">
        <section>
          <h2 class="sec">{t('Not paid')}</h2>
          <div class="rows">
            {open.map((o) => row(o, o.payments?.length ? t('Part paid') : servesFood(shop) ? where(o) : o.who ?? new Date(o.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }), leftOf(o, shop), () => look(o, open, resume)))}
            {!open.length && <p class="r quiet">{t('Nothing waiting')}</p>}
          </div>
        </section>
        <section>
          <h2 class="sec">{t(q ? 'Found' : 'Paid today')}</h2>
          <div class="rows">
            {list.map((o) => row(o, how(o), o.bill!.total + (o.tip ?? 0) - (refunded?.get(o.id) ?? 0), () => go({ name: 'bill', order: o })))}
            {!list.length && <p class="r quiet">{t(q ? 'Nothing found' : 'No sales yet')}</p>}
          </div>
        </section>
      </div>}
    </main>
  )
}

const useRefunds = (o: Order) => useLive(() => db.refunds.where('orderId').equals(o.id).sortBy('at'), [o.id])

export function BillView({ order }: { order: Order }) {
  const { shop, go, printJobs, approve } = useApp()
  const refunds = useRefunds(order)
  const rows = useMemo(() => billRows(order, shop, refunds), [order, shop, refunds])
  const left = !!refunds && (Object.values(refundLeft(order, refunds)).some((n) => n > 0) || tipLeft(order, refunds) > 0)
  const recent = useLive(async () => { const r = refunds?.at(-1); return r?.day === dayOf(new Date()) && tillOf(r) === here.till && !r.charge && !(await db.closes.get(closeId(r.day))) ? r : undefined }, [refunds])
  const body = useRef<HTMLElement>(null)
  const [err, setErr] = useState('')
  const img = useMemo(() => renderRows(rows, 384).toDataURL(), [rows])
  return (
    <div class="screen">
      <Top onBack={() => go({ name: 'tabs' })} title={`${t('Receipt')} ${order.billNo}`} />
      <main class="body center-text" ref={body}><img class="receipt" src={img} alt={rowsToText(rows)} onLoad={() => { if (refunds?.length) body.current!.scrollTop = body.current!.scrollHeight }} />
        {err && <p class="err" role="alert">{err}</p>}
        {refunds?.map((r) => { const by = personName(shop, r.by), ok = personName(shop, r.ok); return by && <p class="quiet">{t(ok ? 'Refund by {by}, approved by {ok}' : 'Refund by {by}', { by, ok: ok ?? '' })}</p> })}
      </main>
      <div class="foot">
        <div class="ways">
          {shop.printer !== 'none' && <button class="btn soft" onClick={() => printJobs([rows], { name: 'bill', order }, order.billNo)}><Icon d={icons.print} size={20} />{t('Print')}</button>}
          <button class="btn soft" onClick={() => share(rowsToText(rows))}><Icon d={icons.send} size={20} />{t('Send')}</button>
        </div>
        {order.payments!.filter((p) => p.method !== 'gift' || p.guest !== undefined).length > 1 && <button class="textbtn" onClick={() => go({ name: 'split', order })}>{t('Receipt for each guest')}</button>}
        {order.lines.some((l) => l.card) && <button class="textbtn" onClick={() => approve(t('Owner PIN to show the gift card'), () => go({ name: 'gift', order, then: { name: 'bill', order } }))}>{t('Gift card')}</button>}
        {left && <button class="textbtn" onClick={() => go({ name: 'refund', order })}>{t('Refund')}</button>}
        {recent && <button class="textbtn" onClick={() => approve(t('Owner PIN to undo the refund'), () => (recent.card ? holdCard(recent.card, recent.amount) : Promise.resolve()).then(() => undoRefund(recent.id)).catch((e) => setErr(t(e.message))))}>{t('Undo refund {n}', { n: money(recent.amount) })}</button>}
      </div>
    </div>
  )
}

const why = ['Wrong order', 'Not happy', 'Quality', 'Changed mind']

export function RefundView({ order }: { order: Order }) {
  const { go, me, approve } = useApp()
  const done = useRefunds(order)
  const counted = useLive(async () => (await db.items.bulkGet(order.lines.map((l) => l.itemId))).some((i) => i?.stock !== undefined), [order.id])
  const cards = useLive(async () => (await db.cards.bulkGet(order.lines.flatMap((l) => l.card ?? []))).flatMap((c) => c ?? []), [order.id])
  const [pick, setPick] = useState<Record<string, number>>({})
  const [tip, setTip] = useState(false)
  const [reason, setReason] = useState('')
  const paidBy = order.payments?.[0]
  const [way, setWay] = useState<string>(paidBy?.charge ?? paidBy?.method ?? 'cash') // a card is picked by its payment
  const [restock, setRestock] = useState(false) // food that left the counter is not sold again
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  if (!done || !cards) return <div class="screen"><Top onBack={() => go({ name: 'bill', order })} title={t('Refund')} /></div>
  // A gift card comes back only while nothing on it is spent
  const spent = (l: Order['lines'][number]) => !!l.card && cards.find((c) => c.id === l.card)?.balance !== l.price
  const open = refundLeft(order, done), tips = tipLeft(order, done)
  const left = Object.fromEntries(order.lines.map((l) => [l.key, spent(l) ? 0 : open[l.key]]))
  const byCard = order.payments!.filter((p) => p.charge), onCard = byCard.find((p) => p.charge === way)
  const ways: [string, string][] = [...byCard.map((p): [string, string] => [p.charge!, cardName(p)]), ['cash', t('Cash')], ['qr', 'QR'], ...(order.payments!.some((p) => p.method === 'gift') ? [['gift', t('Gift card')] as [string, string]] : [])]
  const lines = refundLines(order, done, pick), total = refundSum(lines, tip ? tips : 0)
  const most = onCard ? cardLeft(order, done, way) : total
  const back = () => go({ name: 'bill', order })
  const save = async (ok?: string) => {
    setBusy(true)
    try {
      for (const l of lines) if (l.gift) await holdCard(l.gift, l.net) // nobody can spend it meanwhile
      const r = { pick, tip, reason, restock, by: me?.id, ok }
      if (onCard) await refundToCard(order, way, total, r); else await refundOrder(order.id, { ...r, method: way as Refund['method'] })
      back()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
      setBusy(false)
    }
  }
  const all = order.lines.every((l) => (pick[l.key] ?? 0) === left[l.key]) && (tip || !tips)
  return (
    <div class="screen">
      <Top onBack={back} title={t('Refund')} right={<button class="btn sm soft" onClick={() => { setPick(all ? {} : left); setTip(!all && tips > 0) }}>{t(all ? 'None' : 'All')}</button>} />
      <main class="body">
        <div class="rows">
          {order.lines.map((l, i) => (
            <div class="r" key={l.key}>
              <span>{l.name}<small>{!open[l.key] ? t('Refunded') : !left[l.key] ? t('Spent already') : l.qty > 1 ? t('{n} each', { n: money(Math.round(order.bill!.lines[i].net / l.qty)) }) : money(order.bill!.lines[i].net)}</small></span>
              {left[l.key] > 0 && <Stepper qty={pick[l.key] ?? 0} of={left[l.key]} label={l.name} onChange={(n) => setPick({ ...pick, [l.key]: Math.max(0, Math.min(left[l.key], n)) })} />}
            </div>
          ))}
          {tips > 0 && <div class="r"><span>{t('Tip')}<small>{money(tips)}</small></span><Switch on={tip} label={t('Tip')} onChange={setTip} /></div>}
        </div>
        <h2 class="sec">{t('Pay back by')}</h2>
        <div class={ways.length === 3 ? 'choose three' : 'choose'}>{ways.map(([k, name]) => <button aria-pressed={way === k} onClick={() => { setWay(k); setErr('') }}>{name}</button>)}</div>
        <h2 class="sec">{t('Why')}</h2>
        <div class="choose">{why.map((w) => <button aria-pressed={reason === w} onClick={() => setReason(reason === w ? '' : w)}>{t(w)}</button>)}</div>
        {counted && <div class="rows" style="margin-top:16px"><div class="r"><span>{t('Put back in stock')}</span><Switch on={restock} label={t('Put back in stock')} onChange={setRestock} /></div></div>}
        <div class="rows num" style="margin-top:16px">
          <div class="r"><span>{t('Items')}</span><span>{money(lines.reduce((s, l) => s + l.net, 0))}</span></div>
          {order.bill!.tax > 0 && <div class="r"><span>{t('Tax')}</span><span>{money(lines.reduce((s, l) => s + l.tax, 0))}</span></div>}
          {tip && <div class="r"><span>{t('Tip')}</span><span>{money(tips)}</span></div>}
          <div class="r give"><span>{t('Give back')}</span><span>{money(total)}</span></div>
        </div>
        {(err || total > most) && <p class="err" role="alert">{err || t('Only {n} can go back to {card}', { n: money(most), card: cardName(onCard!) })}</p>}
      </main>
      <div class="foot"><button class="btn wide" disabled={!total || busy || total > most} onClick={() => approve(t('Owner PIN to refund {n}', { n: money(total) }), save)}>{t('Refund')}{total > 0 && ` ${money(total)}`}</button></div>
    </div>
  )
}
