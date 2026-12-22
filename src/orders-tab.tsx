import { useMemo } from 'preact/hooks'
import { db, type Order } from './db'
import { t } from './i18n'
import { money } from './menu'
import { dayOf, draftOf, holdOrder, priceLines, servesFood } from './orders'
import { renderRows } from './print/render'
import { billRows, rowsToText, where } from './print/receipts'
import { Icon, icons, Top, share, useApp, useLive, useWide } from './ui'

export function OrdersTab() {
  const { shop, draft, setDraft, setTab, go } = useApp()
  const wide = useWide()
  const open = useLive(() => db.orders.where('status').equals('open').sortBy('createdAt'))
  const paid = useLive(async () => (await db.orders.where('day').equals(dayOf()).filter((o) => o.status === 'paid').sortBy('paidAt')).reverse())
  if (!open || !paid) return <main class="page" />

  const resume = async (o: Order) => {
    if (draft.id !== o.id) {
      if (draft.lines.length) await holdOrder(draft) // never lose the order that was on screen
      setDraft(draftOf(o))
    }
    setTab('Sell')
    if (!wide) go({ name: 'review' })
  }
  const row = (o: Order, note: string, total: number, onClick: () => void) => (
    <button class="r" onClick={onClick}>
      <b class="num">#{o.token}</b>
      <span class="grow">{o.lines.map((l) => (l.qty > 1 ? `${l.qty} ${l.name}` : l.name)).join(', ')}<small>{note}</small></span>
      <span class="num">{money(total)}</span>
    </button>
  )
  return (
    <main class="page">
      <Top title={t('Orders')} />
      <div class="body halves">
        <section>
          <h2 class="sec">{t('Not paid')}</h2>
          <div class="rows">
            {open.map((o) => row(o, servesFood(shop) ? where(o) : new Date(o.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }), priceLines(o.lines, shop).total, () => resume(o)))}
            {!open.length && <p class="r quiet">{t('Nothing waiting')}</p>}
          </div>
        </section>
        <section>
          <h2 class="sec">{t('Paid today')}</h2>
          <div class="rows">
            {paid.map((o) => row(o, o.payments!.map((p) => (p.method === 'qr' ? 'QR' : t('Cash'))).join(' + '), o.bill!.total, () => go({ name: 'bill', order: o })))}
            {!paid.length && <p class="r quiet">{t('No sales yet')}</p>}
          </div>
        </section>
      </div>
    </main>
  )
}

export function BillView({ order }: { order: Order }) {
  const { shop, go, printJobs } = useApp()
  const rows = useMemo(() => billRows(order, shop), [order, shop])
  const img = useMemo(() => renderRows(rows, 384).toDataURL(), [rows])
  return (
    <div class="screen">
      <Top onBack={() => go({ name: 'tabs' })} title={`${t('Receipt')} ${order.billNo}`} />
      <main class="body center-text"><img class="receipt" src={img} alt={rowsToText(rows)} /></main>
      <div class="foot">
        {shop.printer !== 'none' && <button class="btn wide" onClick={() => printJobs([rows], { name: 'bill', order }, order.billNo)}><Icon d={icons.print} size={20} />{t('Print receipt')}</button>}
        <button class="btn wide soft" onClick={() => share(rowsToText(rows))}><Icon d={icons.send} size={20} />{t('Send receipt')}</button>
      </div>
    </div>
  )
}
