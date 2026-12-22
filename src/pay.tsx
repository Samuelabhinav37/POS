import { useMemo, useState } from 'preact/hooks'
import { renderSVG } from 'uqr'
import { tipBase } from './cards'
import type { Order, Payment, Shop } from './db'
import { report } from './faults'
import { t } from './i18n'
import { holdCard } from './link'
import { money, quickCash, toCents } from './menu'
import { draftOf, emptyDraft, MISMATCH, payOrder, priceLines, tipChoices } from './orders'
import { connectPrinter } from './print/run'
import { startSplit } from './split'
import { billRows, cardRows, kitchenRows, partRows, rowsToText, type Row } from './print/receipts'
import { dropMouseFocus, Icon, icons, Kbd, Keypad, Top, share, useApp, type Part, type Screen } from './ui'

type Paid = Pick<Awaited<ReturnType<typeof payOrder>>, 'order' | 'delta' | 'newNote'>
// What is printed after a payment
export function jobsOf({ order, delta, newNote }: Paid, shop: Shop, as?: Part): Row[][] {
  const done = order.status === 'paid', jobs = as && !as.rest ? [partRows(order, order.payments!.length - 1, shop)] : done ? [billRows(order, shop)] : []
  if (shop.kitchen && (delta.length || newNote)) jobs.push(kitchenRows(order, delta))
  return [...jobs, ...(done ? order.lines.filter((l) => l.card).map((l) => cardRows(l, shop)) : [])]
}
// From the payment to the next customer, or the next guest
export function useAfterPay() {
  const { shop, setDraft, printJobs, go, setLast } = useApp()
  return async (paid: Paid, as?: Part) => {
    const { order } = paid, done = order.status === 'paid', split = as && !as.rest
    setDraft(done ? emptyDraft() : { ...draftOf(order), split: order.split ?? (as?.rest && { ...startSplit, mode: 'amount' }) }) // by amount, a gift card's part can be undone
    if (done) setLast(order)
    const then: Screen = split ? { name: 'split', order: done ? order : undefined } : { name: 'tabs' } // straight back to the items; the change shows there
    if (!done && as?.rest) return
    await printJobs(jobsOf(paid, shop, as), done && order.lines.some((l) => l.card) ? { name: 'gift', order, then } : then, order.billNo)
  }
}

export function usePay(part?: Part) {
  const { shop, draft, setDraft, go, me } = useApp(), after = useAfterPay()
  const bill = priceLines(draft.lines, shop, draft.discount, draft.type)
  const due = part?.amount ?? bill.total, total = due + (draft.tip ?? 0)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const pay = async (p: Payment, as = part) => { // true once it is in
    if (busy) return false
    setBusy(true)
    try {
      if (p.method === 'gift') await holdCard(p.card!, p.amount)
      await after(await payOrder(draft, p, shop, undefined, as, me?.id), as)
      return true
    } catch (e) {
      if (!(e instanceof Error) || e.name !== 'Error' || e.message === MISMATCH) report(e) // the others are answers, like a gift card without enough on it
      setErr(e instanceof Error ? e.message : String(e)) // the order stays as it was; nothing is half saved
      return false
    } finally {
      setBusy(false)
    }
  }
  const back = () => { setDraft({ ...draft, tip: undefined }); go({ name: part && !part.rest ? 'split' : 'tabs' }) }
  return { total, base: tipBase(draft, shop, due), pay, busy, err, back }
}

function Tips({ base }: { base: number }) {
  const { shop, draft, setDraft } = useApp()
  const [own, setOwn] = useState<string>()
  if (!(shop.tips ?? shop.kind !== 'shop') || !base) return null
  const set = (tip?: number) => setDraft((d) => ({ ...d, tip: tip || undefined }))
  const choices = tipChoices(base)
  return (
    <div class="tips" role="group" aria-label={t('Tip')}>
      {choices.map(({ n, label }) => {
        const on = own === undefined && draft.tip === n
        return <button aria-pressed={on} aria-label={`${t('Tip')} ${label}`} onClick={(e) => { dropMouseFocus(e); setOwn(undefined); set(on ? undefined : n) }}>{label}{label.endsWith('%') && <small>{money(n)}</small>}</button>
      })}
      {own === undefined
        ? <button onClick={() => { set(); setOwn('') }}>{t('Other tip')}</button>
        : <label class="cell">$<input class="num" autofocus ref={(e) => { if (e && !own) e.focus() }} aria-label={t('Other tip')} placeholder="0" inputMode="decimal" value={own}
            onInput={(e) => { setOwn(e.currentTarget.value); set(toCents(e.currentTarget.value) ?? undefined) }} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') e.currentTarget.blur() }} /></label>}
    </div>
  )
}

// The customer types the amount in their own app; the cashier checks it arrived
export function Qr({ part }: { part?: Part }) {
  const { shop } = useApp()
  const { total, base, pay, busy, err, back } = usePay(part)
  const svg = useMemo(() => renderSVG(shop.qr, { border: 1 }), [shop.qr])
  return (
    <div class="screen">
      <Top onBack={back} title="QR" />
      <main class="body center-text">
        <div class="huge" style="margin:0 0 20px">{money(total)}</div>
        <Tips base={base} />
        <div class="qr" role="img" aria-label={t('Show the QR to the customer')} dangerouslySetInnerHTML={{ __html: svg }} />
        <p class="quiet wrap-any" style="margin-top:12px">{shop.qr.replace('https://', '')}</p>
        {err && <p class="err" role="alert">{err}</p>}
      </main>
      <div class="foot"><button class="btn wide" data-focus disabled={busy} onClick={() => pay({ method: 'qr', amount: total })}>{t('Got it')}<Kbd>Enter</Kbd></button></div>
    </div>
  )
}

// One tap on the note the customer hands over finishes the sale; the keypad is for anything else
export function Cash({ part }: { part?: Part }) {
  const { total, base, pay, busy, err, back } = usePay(part)
  const [given, setGiven] = useState('')
  const cents = given ? toCents(given) ?? 0 : total
  const change = cents - total
  const ready = !busy && change >= 0
  const take = (n: number) => { if (!busy && n >= total) pay({ method: 'cash', amount: total, given: n }) }
  return (
    <div class="screen two">
      <Top onBack={back} title={`${part?.guest === undefined ? t('Cash') : t('Guest {n}', { n: part.guest + 1 })} ${money(total)}`} />
      <main class="body">
        <div>
          <Tips base={base} />
          <div class="amount" aria-live="polite">
            <div class={change < 0 ? 'huge danger' : 'huge'}>{money(given ? Math.abs(change) : total)}</div>
            <p class="quiet">{t(!given ? 'Total' : change < 0 ? 'Still to pay' : 'Change')}</p>
          </div>
          <div class="notes">{quickCash(total).filter((n) => n > total).slice(0, 3).map((n) => <button class="btn soft" disabled={busy} onClick={() => take(n)}>{money(n).replace('.00', '')}</button>)}</div>
          {err && <p class="err" role="alert">{err}</p>}
        </div>
        <Keypad value={given} onChange={setGiven} onEnter={() => take(cents)} />
      </main>
      <div class="foot"><button class="btn wide" disabled={!ready} onClick={() => take(cents)}>{given ? t('Done') : `${t('Exact')} ${money(total)}`}<Kbd>Enter</Kbd></button></div>
    </div>
  )
}

// What the cashier needs right after a sale, beside the items until the next one is tapped
export const paidLine = (o: Order) => {
  const p = o.payments!.at(-1)!
  return p.method === 'cash' ? { label: t('Change'), amount: (p.given ?? p.amount) - p.amount } : p.method === 'gift' ? { label: t('Left on the card'), amount: p.left ?? 0 } : { label: t(p.method === 'card' ? 'Paid by card' : 'Paid by QR'), amount: p.amount }
}

// The same, on the tables and the calendar
export function PaidBar() {
  const { last, go } = useApp()
  if (!last) return null
  const { label, amount } = paidLine(last)
  return <div class="cartbar stay"><span class="view num" role="status">{label} <b>{money(amount)}</b></span><button class="btn" onClick={() => go({ name: 'bill', order: last })}>{t('Receipt')}</button></div>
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
        <button class="textbtn" data-back onClick={() => go(then)}>{t('Skip')}</button>
      </div>
    </div>
  )
}
