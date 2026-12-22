import { useMemo } from 'preact/hooks'
import { db, type Order } from './db'
import { t } from './i18n'
import { money } from './menu'
import { dayOf, draftOf, priceLines } from './orders'
import { renderRows } from './print/render'
import { billRows, rowsToText, where } from './print/receipts'
import { Icon, icons, Top, share, useApp, useLive } from './ui'

export function OrdersTab() {
  const { shop, setDraft, go } = useApp()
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
                <span>{t('Order')} {o.token}<span class="sub">{where(o)}</span></span>
                <span class="num">{money(priceLines(o.lines, shop).total)}</span>
              </button>
            ))}
          </div>
        </>}
        {paid.length > 0 && <>
          <h2 class="sec">{t('Paid')}</h2>
          <div class="rows">
            {paid.map((o) => (
              <button class="r" onClick={() => go({ name: 'bill', order: o })}>
                <span>{t('Order')} {o.token}<span class="sub">{o.payments?.map((p) => (p.method === 'qr' ? 'QR' : t('Cash'))).join(' + ')}</span></span>
                <span class="num">{money(o.bill!.total)}</span>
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
      <Top onBack={() => go({ name: 'tabs' })} title={`${t('Receipt')} ${order.billNo}`} />
      <main class="body center-text"><img class="paper" src={img} alt={rowsToText(rows)} /></main>
      <div class="foot stack">
        <button class="btn wide line" onClick={() => share(rowsToText(rows))}><Icon d={icons.send} size={18} />{t('Send receipt')}</button>
        {shop.printer !== 'none' && <button class="btn wide" onClick={() => printJobs([rows], { name: 'bill', order }, order.billNo)}><Icon d={icons.print} size={18} />{t('Print receipt')}</button>}
      </div>
    </div>
  )
}
