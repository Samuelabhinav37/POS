import { useMemo } from 'preact/hooks'
import { db, type Order } from './db'
import { t } from './i18n'
import { rupees } from './menu'
import { dayOf, draftOf } from './orders'
import { renderRows } from './print/render'
import { billRows, rowsToText } from './print/receipts'
import { Icon, icons, Top, shareWhatsApp, useApp, useLive } from './ui'

const where = (o: Order) => (o.type === 'table' ? `${t('Table')} ${o.table ?? ''}` : t(o.type === 'parcel' ? 'Parcel' : 'Counter'))

export function OrdersTab() {
  const { setDraft, go } = useApp()
  const open = useLive(() => db.orders.where('status').equals('open').sortBy('createdAt')) ?? []
  const paid = useLive(async () => (await db.orders.where('day').equals(dayOf()).filter((o) => o.status === 'paid').sortBy('paidAt')).reverse()) ?? []
  return (
    <>
      <Top title={t('Orders')} />
      <main class="body">
        {!open.length && !paid.length && <p class="empty">{t('No orders yet')}</p>}
        {open.length > 0 && <>
          <h2 class="sec">{t('Not paid')}</h2>
          <div class="rows">
            {open.map((o) => (
              <button class="r" onClick={() => { setDraft(draftOf(o)); go({ name: 'review' }) }}>
                <span>{t('Token')} {o.token}<span class="sub">{where(o)}</span></span>
                <span class="num">{rupees(o.lines.reduce((s, l) => s + l.price * l.qty, 0))}</span>
              </button>
            ))}
          </div>
        </>}
        {paid.length > 0 && <>
          <h2 class="sec">{t('Paid')}</h2>
          <div class="rows">
            {paid.map((o) => (
              <button class="r" onClick={() => go({ name: 'bill', order: o })}>
                <span>{t('Token')} {o.token}<span class="sub">{o.payments?.map((p) => (p.method === 'upi' ? 'UPI' : t('Cash'))).join(' + ')}</span></span>
                <span class="num">{rupees(o.bill!.total)}</span>
              </button>
            ))}
          </div>
        </>}
      </main>
    </>
  )
}

export function BillView({ order }: { order: Order }) {
  const { shop, go, printJobs } = useApp()
  const rows = useMemo(() => billRows(order, shop), [order, shop])
  const img = useMemo(() => renderRows(rows, 384).toDataURL(), [rows])
  return (
    <div class="screen">
      <Top onBack={() => go({ name: 'tabs' })} title={`${t('Bill')} ${order.billNo}`} />
      <main class="body center-text"><img class="paper" src={img} alt={rowsToText(rows)} /></main>
      <div class="foot stack">
        <button class="btn wide line" onClick={() => shareWhatsApp(rowsToText(rows))}><Icon d={icons.wa} size={18} />{t('Send bill on WhatsApp')}</button>
        {shop.printer !== 'none' && <button class="btn wide" onClick={() => printJobs([rows], { name: 'bill', order }, order.billNo)}><Icon d={icons.print} size={18} />{t('Print bill')}</button>}
      </div>
    </div>
  )
}
