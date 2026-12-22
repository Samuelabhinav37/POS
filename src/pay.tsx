import { useMemo, useState } from 'preact/hooks'
import { renderSVG } from 'uqr'
import type { Order, Payment } from './db'
import { t } from './i18n'
import { money, quickCash, toCents } from './menu'
import { emptyDraft, payOrder, priceLines } from './orders'
import { connectPrinter } from './print/run'
import { billRows, kitchenRows, rowsToText } from './print/receipts'
import { Icon, icons, Keypad, Sheet, Top, share, useApp } from './ui'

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
      <div class="huge" style="text-align:center;margin-bottom:24px">{money(total)}</div>
      <div class="stack">
        {shop.qr && <button class="btn wide" onClick={() => { setPaySheet(false); go({ name: 'qr' }) }}><Icon d={icons.qr} size={18} />QR</button>}
        <button class={shop.qr ? 'btn wide soft' : 'btn wide'} onClick={() => { setPaySheet(false); go({ name: 'cash' }) }}><Icon d={icons.cash} size={18} />{t('Cash')}</button>
      </div>
    </Sheet>
  )
}

// The customer types the amount in their own app; the cashier checks it arrived
export function Qr() {
  const { shop, go } = useApp()
  const { total, pay, busy, err } = usePay()
  const svg = useMemo(() => renderSVG(shop.qr, { border: 1 }), [shop.qr])
  return (
    <div class="screen">
      <Top onBack={() => go({ name: 'review' })} />
      <main class="body center-text">
        <div class="huge" style="margin:16px 0 24px">{money(total)}</div>
        <div class="qr" role="img" aria-label={t('Show the QR to the customer')} dangerouslySetInnerHTML={{ __html: svg }} />
        <p class="quiet" style="margin-top:16px">{shop.qr.replace('https://', '')}</p>
        {err && <p class="err" role="alert">{err}</p>}
      </main>
      <div class="foot"><button class="btn wide" disabled={busy} onClick={() => pay({ method: 'qr', amount: total })}>{t('Got it')}</button></div>
    </div>
  )
}

export function Cash() {
  const { go } = useApp()
  const { total, pay, busy, err } = usePay()
  const [given, setGiven] = useState('')
  const cents = toCents(given) ?? 0
  const back = cents - total
  return (
    <div class="screen">
      <Top onBack={() => go({ name: 'review' })} />
      <main class="body">
        <div class="rows">
          <div class="r"><span class="quiet">{t('Total')}</span><span class="num">{money(total)}</span></div>
          <div class="r"><span class="quiet">{t('Given')}</span><span class="num">{given ? money(cents) : '—'}</span></div>
        </div>
        <div class="center-text" style="margin:20px 0 8px">
          <div class="huge" aria-live="polite">{back >= 0 ? money(back) : '—'}</div>
          <p class="quiet" style="margin-top:8px">{t('Change')}</p>
        </div>
        <div class="pills center">{quickCash(total).map((n) => <button class="pill" aria-pressed={!!given && cents === n} onClick={() => setGiven((n / 100).toFixed(2))}>{n === total ? t('Exact') : `$${n / 100}`}</button>)}</div>
        <Keypad value={given} onChange={setGiven} />
        {err && <p class="err" role="alert">{err}</p>}
      </main>
      <div class="foot"><button class="btn wide" disabled={busy || !given || back < 0} onClick={() => pay({ method: 'cash', amount: total, given: cents })}>{t('Done')}</button></div>
    </div>
  )
}

export function Done({ order }: { order: Order }) {
  const { shop, go } = useApp()
  const qr = order.payments?.[0]?.method === 'qr'
  return (
    <div class="screen center">
      <div class="huge">{money(order.bill!.total)}</div>
      <p class="quiet" style="margin-top:12px">{t(qr ? 'Paid by QR' : 'Paid in cash')}</p>
      <div style="margin-top:40px">{t('Order')}</div>
      <div class="token-big">{order.token}</div>
      <div class="foot stack">
        <button class="btn wide line" onClick={() => share(rowsToText(billRows(order, shop)))}><Icon d={icons.send} size={18} />{t('Send receipt')}</button>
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
      {billNo && <div class="tip"><Icon d={icons.check} size={18} /><span>{t('Receipt {no} is saved', { no: billNo })}</span></div>}
      <div class="foot stack">
        <button class="btn wide" onClick={retry}>{t('Try again')}</button>
        {billNo && <button class="btn wide line" onClick={() => share(rowsToText(jobs[0]))}><Icon d={icons.send} size={18} />{t('Send receipt')}</button>}
        <button class="notnow" onClick={() => go(then)}>{t('Skip')}</button>
      </div>
    </div>
  )
}
