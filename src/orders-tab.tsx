import { useMemo, useState } from 'preact/hooks'
import { db, type Order, type Refund } from './db'
import { t } from './i18n'
import { money } from './menu'
import { dayOf, draftOf, holdOrder, priceLines, refundLeft, refundLines, refundOrder, refundSum, servesFood, tipLeft, undoRefund } from './orders'
import { renderRows } from './print/render'
import { billRows, rowsToText, where } from './print/receipts'
import { Icon, icons, Stepper, Switch, Top, share, useApp, useLive, useWide } from './ui'

export function OrdersTab() {
  const { shop, draft, setDraft, setTab, go } = useApp()
  const wide = useWide()
  const open = useLive(() => db.orders.where('status').equals('open').sortBy('createdAt'))
  const paid = useLive(async () => (await db.orders.where('day').equals(dayOf()).filter((o) => o.status === 'paid').sortBy('paidAt')).reverse())
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  // Any paid order ever, by receipt number, item or note
  // shortcut: reads every order, fine to tens of thousands; index the words if a shop outgrows that
  const found = useLive(async () => (q ? (await db.orders.where('status').equals('paid').filter((o) => o.billNo === q || o.lines.some((l) => l.name.toLowerCase().includes(q)) || !!o.note?.toLowerCase().includes(q)).toArray()).sort((a, b) => b.paidAt! - a.paidAt!).slice(0, 50) : undefined), [q])
  const refunded = useLive(async () => new Set((await db.refunds.toArray()).map((r) => r.orderId)))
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
  const how = (o: Order) => [
    ...(q ? [new Date(o.paidAt!).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })] : []),
    o.payments!.map((p) => (p.method === 'qr' ? 'QR' : t('Cash'))).join(' + '),
    ...(refunded?.has(o.id) ? [t('Refunded')] : []),
  ].join(', ')
  const row = (o: Order, note: string, total: number, onClick: () => void) => (
    <button class="r" onClick={onClick}>
      <b class="num">#{o.token}</b>
      <span class="grow">{o.lines.map((l) => (l.qty > 1 ? `${l.qty} ${l.name}` : l.name)).join(', ')}<small>{note}</small></span>
      <span class="num">{money(total)}</span>
    </button>
  )
  return (
    <main class="page">
      <Top title={t('Orders')} right={<label class="search"><Icon d={icons.search} size={18} /><input type="search" aria-label={t('Find a past order')} placeholder={t('Past orders')} value={query} onInput={(e) => setQuery(e.currentTarget.value)} /></label>} />
      <div class="body halves">
        <section>
          <h2 class="sec">{t('Not paid')}</h2>
          <div class="rows">
            {open.map((o) => row(o, servesFood(shop) ? where(o) : o.who ?? new Date(o.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }), priceLines(o.lines, shop, o.discount).total, () => resume(o)))}
            {!open.length && <p class="r quiet">{t('Nothing waiting')}</p>}
          </div>
        </section>
        <section>
          <h2 class="sec">{t(q ? 'Found' : 'Paid today')}</h2>
          <div class="rows">
            {list.map((o) => row(o, how(o), o.bill!.total + (o.tip ?? 0), () => go({ name: 'bill', order: o })))}
            {!list.length && <p class="r quiet">{t(q ? 'Nothing found' : 'No sales yet')}</p>}
          </div>
        </section>
      </div>
    </main>
  )
}

const useRefunds = (o: Order) => useLive(() => db.refunds.where('orderId').equals(o.id).sortBy('at'), [o.id])

export function BillView({ order }: { order: Order }) {
  const { shop, go, printJobs } = useApp()
  const refunds = useRefunds(order)
  const rows = useMemo(() => billRows(order, shop, refunds), [order, shop, refunds])
  const left = !!refunds && (Object.values(refundLeft(order, refunds)).some((n) => n > 0) || tipLeft(order, refunds) > 0)
  const recent = useLive(async () => { const r = refunds?.at(-1); return r?.day === dayOf(new Date()) && !(await db.closes.get(r.day)) ? r : undefined }, [refunds])
  const img = useMemo(() => renderRows(rows, 384).toDataURL(), [rows])
  return (
    <div class="screen">
      <Top onBack={() => go({ name: 'tabs' })} title={`${t('Receipt')} ${order.billNo}`} />
      <main class="body center-text"><img class="receipt" src={img} alt={rowsToText(rows)} /></main>
      <div class="foot">
        {shop.printer !== 'none' && <button class="btn wide" onClick={() => printJobs([rows], { name: 'bill', order }, order.billNo)}><Icon d={icons.print} size={20} />{t('Print receipt')}</button>}
        <button class="btn wide soft" onClick={() => share(rowsToText(rows))}><Icon d={icons.send} size={20} />{t('Send receipt')}</button>
        <button class="textbtn" disabled={!left} onClick={() => go({ name: 'refund', order })}>{t(refunds && !left ? 'Refunded' : 'Refund')}</button>
        {recent && <button class="textbtn" onClick={() => undoRefund(recent.id)}>{t('Undo refund {n}', { n: money(recent.amount) })}</button>}
      </div>
    </div>
  )
}

const why = ['Wrong order', 'Not happy', 'Quality', 'Changed mind']

export function RefundView({ order }: { order: Order }) {
  const { go } = useApp()
  const done = useRefunds(order)
  const counted = useLive(async () => (await db.items.bulkGet(order.lines.map((l) => l.itemId))).some((i) => i?.stock !== undefined), [order.id])
  const [pick, setPick] = useState<Record<string, number>>({})
  const [tip, setTip] = useState(false)
  const [reason, setReason] = useState('')
  const [method, setMethod] = useState<Refund['method']>(order.payments?.[0]?.method ?? 'cash')
  const [restock, setRestock] = useState(false) // food that left the counter is not sold again
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  if (!done) return <div class="screen"><Top onBack={() => go({ name: 'bill', order })} title={t('Refund')} /></div>
  const left = refundLeft(order, done), tips = tipLeft(order, done)
  const total = refundSum(refundLines(order, done, pick), tip ? tips : 0)
  const back = () => go({ name: 'bill', order })
  const save = async () => {
    setBusy(true)
    try {
      await refundOrder(order.id, { pick, tip, method, reason, restock })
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
          {order.lines.map((l) => (
            <div class="r" key={l.key}>
              <span>{l.name}<small>{left[l.key] ? t('{n} sold', { n: left[l.key] }) : t('Refunded')}</small></span>
              {left[l.key] > 0 && <Stepper qty={pick[l.key] ?? 0} label={l.name} onChange={(n) => setPick({ ...pick, [l.key]: Math.max(0, Math.min(left[l.key], n)) })} />}
            </div>
          ))}
          {tips > 0 && <div class="r"><span>{t('Tip')} {money(tips)}</span><Switch on={tip} label={t('Tip')} onChange={setTip} /></div>}
        </div>
        <h2 class="sec">{t('Why')}</h2>
        <div class="choose">{why.map((w) => <button aria-pressed={reason === w} onClick={() => setReason(reason === w ? '' : w)}>{t(w)}</button>)}</div>
        <h2 class="sec">{t('Pay back by')}</h2>
        <div class="choose">{(['cash', 'qr'] as const).map((m) => <button aria-pressed={method === m} onClick={() => setMethod(m)}>{m === 'qr' ? 'QR' : t('Cash')}</button>)}</div>
        {counted && <div class="rows" style="margin-top:16px"><div class="r"><span>{t('Put back in stock')}</span><Switch on={restock} label={t('Put back in stock')} onChange={setRestock} /></div></div>}
        {err && <p class="err" role="alert">{err}</p>}
      </main>
      <div class="foot"><button class="btn wide" disabled={!total || busy} onClick={save}>{t('Refund')}{total > 0 && ` ${money(total)}`}</button></div>
    </div>
  )
}
