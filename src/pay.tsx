import { useMemo, useState } from 'preact/hooks'
import { renderSVG } from 'uqr'
import type { Order, Payment } from './db'
import { t } from './i18n'
import { rupees } from './menu'
import { emptyDraft, payOrder, priceLines } from './orders'
import { connectPrinter } from './print/run'
import { billRows, kitchenRows, rowsToText } from './print/receipts'
import { Icon, icons, Keypad, Sheet, Top, shareWhatsApp, useApp } from './ui'
import { upiLink } from './upi'

function usePay() {
  const { shop, draft, setDraft, setPaySheet, printJobs } = useApp()
  const total = priceLines(draft.lines, shop).total
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const pay = async (p: Payment) => {
    if (busy) return
    setBusy(true)
    try {
      const { order, delta } = await payOrder(draft, p, shop)
      setDraft(emptyDraft())
      setPaySheet(false)
      const jobs = [billRows(order, shop)]
      if (shop.kitchen && delta.length) jobs.push(kitchenRows(order, delta))
      await printJobs(jobs, { name: 'done', order }, order.billNo)
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e)) // the order stays as it was; nothing is half saved
    } finally {
      setBusy(false)
    }
  }
  return { total, pay, busy, err }
}

export function PaySheet() {
  const { shop, setPaySheet, go } = useApp()
  const { total } = usePay()
  return (
    <Sheet onClose={() => setPaySheet(false)} label={t('Charge')}>
      <div class="huge" style="text-align:center;margin-bottom:24px">{rupees(total)}</div>
      <div class="stack">
        {shop.upi && <button class="btn wide" onClick={() => { setPaySheet(false); go({ name: 'upi' }) }}><Icon d={icons.qr} size={18} />UPI</button>}
        <button class={shop.upi ? 'btn wide soft' : 'btn wide'} onClick={() => { setPaySheet(false); go({ name: 'cash' }) }}><Icon d={icons.cash} size={18} />{t('Cash')}</button>
      </div>
    </Sheet>
  )
}

export function Upi() {
  const { shop, go } = useApp()
  const { total, pay, busy, err } = usePay()
  const svg = useMemo(() => renderSVG(upiLink({ upi: shop.upi, name: shop.name, amount: total, note: shop.name }), { border: 1 }), [total, shop.upi, shop.name])
  return (
    <div class="screen">
      <Top onBack={() => go({ name: 'review' })} />
      <main class="body center-text">
        <div class="huge" style="margin:16px 0 24px">{rupees(total)}</div>
        <div class="qr" role="img" aria-label={t('Show the QR to the customer')} dangerouslySetInnerHTML={{ __html: svg }} />
        <p class="quiet" style="margin-top:16px">{shop.upi}</p>
        {err && <p class="err" role="alert">{err}</p>}
      </main>
      <div class="foot"><button class="btn wide" disabled={busy} onClick={() => pay({ method: 'upi', amount: total })}>{t('Got it')}</button></div>
    </div>
  )
}

// Notes a customer is likely to hand over for this total
const notes = (total: number) => [...new Set([total, ...[5000, 10000, 20000, 50000, 200000].filter((n) => n > total)])].slice(0, 3)

export function Cash() {
  const { go } = useApp()
  const { total, pay, busy, err } = usePay()
  const [given, setGiven] = useState('')
  const paise = given ? parseInt(given, 10) * 100 : 0
  const back = paise - total
  return (
    <div class="screen">
      <Top onBack={() => go({ name: 'review' })} />
      <main class="body">
        <div class="rows">
          <div class="r"><span class="quiet">{t('Total')}</span><span class="num">{rupees(total)}</span></div>
          <div class="r"><span class="quiet">{t('Given')}</span><span class="num">{given ? rupees(paise) : '—'}</span></div>
        </div>
        <div class="center-text" style="margin:20px 0 8px">
          <div class="huge" aria-live="polite">{back >= 0 ? rupees(back) : '—'}</div>
          <p class="quiet" style="margin-top:8px">{t('Give back')}</p>
        </div>
        <div class="pills center">{notes(total).map((n) => <button class="pill" aria-pressed={paise === n} onClick={() => setGiven(String(Math.ceil(n / 100)))}>{rupees(n)}</button>)}</div>
        <Keypad value={given} onChange={setGiven} max={6} />
        {err && <p class="err" role="alert">{err}</p>}
      </main>
      <div class="foot"><button class="btn wide" disabled={busy || back < 0} onClick={() => pay({ method: 'cash', amount: total, given: paise })}>{t('Done')}</button></div>
    </div>
  )
}

export function Done({ order }: { order: Order }) {
  const { shop, go } = useApp()
  const upi = order.payments?.[0]?.method === 'upi'
  return (
    <div class="screen center">
      <div class="huge">{rupees(order.bill!.total)}</div>
      <p class="quiet" style="margin-top:12px">{t(upi ? 'Paid by UPI' : 'Paid in cash')}</p>
      <div style="margin-top:40px">{t('Token')}</div>
      <div class="token-big">{order.token}</div>
      <div class="foot stack">
        <button class="btn wide line" onClick={() => shareWhatsApp(rowsToText(billRows(order, shop)))}><Icon d={icons.wa} size={18} />{t('Send bill on WhatsApp')}</button>
        <button class="btn wide" autofocus onClick={() => go({ name: 'tabs' })}>{t('New order')}</button>
      </div>
    </div>
  )
}

export function PrintFail({ jobs, then, billNo }: { jobs: import('./print/receipts').Row[][]; then: import('./ui').Screen; billNo?: string }) {
  const { go, printJobs } = useApp()
  const retry = async () => {
    try { await connectPrinter() } catch { /* chooser closed; printJobs shows this screen again */ }
    await printJobs(jobs, then, billNo)
  }
  return (
    <div class="screen center">
      <Icon d={icons.print} size={40} />
      <h1 class="title" style="font-size:20px;margin-top:16px">{t('Printer not found')}</h1>
      <div class="tip" style="margin-top:24px"><Icon d={icons.bt} size={18} /><span>{t('Turn the printer off and on')}</span></div>
      {billNo && <div class="tip"><Icon d={icons.check} size={18} /><span>{t('Bill {no} is saved', { no: billNo })}</span></div>}
      <div class="foot stack">
        <button class="btn wide" onClick={retry}>{t('Try again')}</button>
        {billNo && <button class="btn wide line" onClick={() => shareWhatsApp(rowsToText(jobs[0]))}><Icon d={icons.wa} size={18} />{t('Send bill on WhatsApp')}</button>}
        <button class="notnow" onClick={() => go(then)}>{t('Skip')}</button>
      </div>
    </div>
  )
}
