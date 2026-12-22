import { useMemo, useState } from 'preact/hooks'
import { renderSVG } from 'uqr'
import type { Order, Payment } from './db'
import { t } from './i18n'
import { money, quickCash, toCents } from './menu'
import { emptyDraft, payOrder, priceLines } from './orders'
import { connectPrinter } from './print/run'
import { billRows, kitchenRows, rowsToText, type Row } from './print/receipts'
import { Icon, icons, Kbd, Keypad, Sheet, Top, share, useApp, useKeys, useToken, type Screen } from './ui'

function usePay() {
  const { shop, draft, setDraft, printJobs, go, setPaySheet } = useApp()
  const total = priceLines(draft.lines, shop).total
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const pay = async (p: Payment) => {
    if (busy) return
    setBusy(true)
    try {
      const { order, delta } = await payOrder(draft, p, shop)
      setDraft(emptyDraft())
      const jobs = [billRows(order, shop)]
      if (shop.kitchen && delta.length) jobs.push(kitchenRows(order, delta))
      await printJobs(jobs, { name: 'done', order }, order.billNo)
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e)) // the order stays as it was; nothing is half saved
    } finally {
      setBusy(false)
    }
  }
  const back = () => { go({ name: 'tabs' }); setPaySheet(true) }
  return { total, pay, busy, err, back }
}

export function PaySheet() {
  const { shop, draft, setPaySheet, go } = useApp()
  const token = useToken(draft)
  const total = priceLines(draft.lines, shop).total
  const ways = [...(shop.qr ? [['qr', 'QR', icons.qr] as const] : []), ['cash', 'Cash', icons.cash] as const]
  const open = (name: 'qr' | 'cash') => { setPaySheet(false); go({ name }) }
  useKeys((e) => { const w = ways[Number(e.key) - 1]; if (w) open(w[0]) })
  return (
    <Sheet onClose={() => setPaySheet(false)} label={t('Charge')}>
      <div class="amount"><p class="quiet">{t('Order')} #{token}</p><div class="huge">{money(total)}</div></div>
      <div class="stack">
        {ways.map(([name, label, d], i) => (
          <button class={i ? 'btn wide soft' : 'btn wide'} onClick={() => open(name)}><Icon d={d} size={20} />{t(label)}<Kbd>{String(i + 1)}</Kbd></button>
        ))}
      </div>
    </Sheet>
  )
}

// The customer types the amount in their own app; the cashier checks it arrived
export function Qr() {
  const { shop } = useApp()
  const { total, pay, busy, err, back } = usePay()
  const svg = useMemo(() => renderSVG(shop.qr, { border: 1 }), [shop.qr])
  return (
    <div class="screen">
      <Top onBack={back} title="QR" />
      <main class="body center-text">
        <div class="huge" style="margin:8px 0 24px">{money(total)}</div>
        <div class="qr" role="img" aria-label={t('Show the QR to the customer')} dangerouslySetInnerHTML={{ __html: svg }} />
        <p class="quiet wrap-any" style="margin-top:16px">{shop.qr.replace('https://', '')}</p>
        {err && <p class="err" role="alert">{err}</p>}
      </main>
      <div class="foot"><button class="btn wide" data-focus disabled={busy} onClick={() => pay({ method: 'qr', amount: total })}>{t('Got it')}<Kbd>Enter</Kbd></button></div>
    </div>
  )
}

export function Cash() {
  const { total, pay, busy, err, back } = usePay()
  const [given, setGiven] = useState('')
  const cents = toCents(given) ?? 0
  const change = cents - total
  const ready = !busy && !!given && change >= 0
  const done = () => { if (ready) pay({ method: 'cash', amount: total, given: cents }) }
  return (
    <div class="screen two">
      <Top onBack={back} title={t('Cash')} />
      <main class="body">
        <div>
          <div class="rows">
            <div class="r"><span class="quiet">{t('Total')}</span><span class="num">{money(total)}</span></div>
            <div class="r"><span class="quiet">{t('Given')}</span><span class="num">{given ? money(cents) : '—'}</span></div>
          </div>
          <div class="amount" aria-live="polite">
            <div class={given && change < 0 ? 'huge danger' : 'huge'}>{money(Math.abs(change))}</div>
            <p class="quiet">{t(change >= 0 ? 'Change' : 'Still to pay')}</p>
          </div>
          <div class="pills wrap center">{quickCash(total).map((n) => <button class="pill num" aria-pressed={!!given && cents === n} onClick={() => setGiven((n / 100).toFixed(2))}>{n === total ? t('Exact') : `$${n / 100}`}</button>)}</div>
          {err && <p class="err" role="alert">{err}</p>}
        </div>
        <Keypad value={given} onChange={setGiven} onEnter={done} />
      </main>
      <div class="foot"><button class="btn wide" disabled={!ready} onClick={done}>{t('Done')}<Kbd>Enter</Kbd></button></div>
    </div>
  )
}

export function Done({ order }: { order: Order }) {
  const { shop, go } = useApp()
  const p = order.payments![0]
  const cash = p.method === 'cash'
  return (
    <div class="screen">
      <main class="body middle">
        <div class="amount">
          <div class="huge">{money(cash ? (p.given ?? p.amount) - p.amount : p.amount)}</div>
          <p class="quiet">{t(cash ? 'Change' : 'Paid by QR')}</p>
        </div>
        <div class="rows">
          <div class="r"><span class="quiet">{t('Order')}</span><span class="num">#{order.token}</span></div>
          <div class="r"><span class="quiet">{t('Total')}</span><span class="num">{money(order.bill!.total)}</span></div>
          {cash && <div class="r"><span class="quiet">{t('Given')}</span><span class="num">{money(p.given ?? p.amount)}</span></div>}
        </div>
      </main>
      <div class="foot">
        <button class="btn wide" data-focus onClick={() => go({ name: 'tabs' })}>{t('New order')}<Kbd>Enter</Kbd></button>
        <button class="btn wide soft" onClick={() => share(rowsToText(billRows(order, shop)))}><Icon d={icons.send} size={20} />{t('Send receipt')}</button>
      </div>
    </div>
  )
}

export function PrintFail({ jobs, then, billNo }: { jobs: Row[][]; then: Screen; billNo?: string }) {
  const { go, printJobs } = useApp()
  const retry = async () => {
    try { await connectPrinter() } catch { /* chooser closed; printJobs shows this screen again */ }
    await printJobs(jobs, then, billNo)
  }
  return (
    <div class="screen">
      <main class="body middle center-text">
        <div class="quiet"><Icon d={icons.print} size={40} /></div>
        <h1 class="h" style="margin:16px 0 24px">{t('Printer not found')}</h1>
        <div class="rows">
          <div class="r"><span>{t('Turn the printer off and on')}</span></div>
          {billNo && <div class="r"><span>{t('Receipt {no} is saved', { no: billNo })}</span></div>}
        </div>
      </main>
      <div class="foot">
        <button class="btn wide" data-focus onClick={retry}>{t('Try again')}</button>
        {billNo && <button class="btn wide soft" onClick={() => share(rowsToText(jobs[0]))}><Icon d={icons.send} size={20} />{t('Send receipt')}</button>}
        <button class="textbtn" onClick={() => go(then)}>{t('Skip')}</button>
      </div>
    </div>
  )
}
