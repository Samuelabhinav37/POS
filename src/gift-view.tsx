import { useMemo, useState } from 'preact/hooks'
import { cleanCard, FREE, giftLine, LEAST, MOST, niceCard, payOut } from './gift-cards'
import { db, type Order } from './db'
import { t } from './i18n'
import { holdCard, isMany } from './link'
import { money, toCents } from './menu'
import { dayOf, giftOf, leftOf } from './orders'
import { usePay } from './pay'
import { cardRows, rowsToText } from './print/receipts'
import { renderRows } from './print/render'
import { Camera } from './scan'
import { Field } from './setup'
import { Icon, icons, share, Sheet, Top, useApp, useLive, type Part, type Screen } from './ui'

export const useCards = () => !!useLive(() => db.cards.count())

export function SellCard() {
  const { draft, setDraft, setSheet } = useApp()
  const [typed, setTyped] = useState('')
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const cents = toCents(typed), card = cleanCard(code)
  const close = () => setSheet(undefined)
  const add = async () => {
    if (!cents) return
    if (cents < LEAST || cents > MOST) return setErr(t('Between {a} and {b}', { a: money(LEAST).replace('.00', ''), b: money(MOST).replace('.00', '') }))
    if (code.trim() && card.length < 8) return setErr(t('That card number is too short'))
    if (card && (await db.cards.get(card) || draft.lines.some((l) => l.card === card))) return setErr(t('That gift card is already sold'))
    setDraft((d) => ({ ...d, lines: [...d.lines, giftLine(cents, card || undefined)] }))
    close()
  }
  return (
    <Sheet onClose={close} label={t('Sell gift card')}>
      <form onSubmit={(e) => { e.preventDefault(); add() }}>
        <h2 class="h">{t('Sell gift card')}</h2>
        <div class="choose four" style="margin:16px 0 10px">{[25, 50, 75, 100].map((n) => <button type="button" aria-pressed={cents === n * 100} onClick={() => { setTyped(String(n)); setErr('') }}>${n}</button>)}</div>
        <div class="stack on-page" style="margin-bottom:16px">
          <Field label={t('Amount')} placeholder={t('Other amount')} value={typed} onInput={(v) => { setTyped(v); setErr('') }} inputMode="decimal" before="$" />
          <Field code label={t('Printed card')} placeholder={t('Scan your own card, or leave empty')} value={code} onInput={(v) => { setCode(v); setErr('') }} autocapitalize="characters" />
        </div>
        {err && <p class="err" role="alert" style="margin-bottom:16px">{err}</p>}
        <button class="btn wide" disabled={!cents}>{t('Add')}{cents ? ` ${money(cents)}` : ''}</button>
      </form>
    </Sheet>
  )
}

// Shows what is on a card, and pays with it. `part` = one guest, or one amount, of a split bill
export function PayCard({ part }: { part?: Part }) {
  const { shop, draft, setSheet, me, approve } = useApp()
  const { pay, busy, err } = usePay(part)
  const [code, setCode] = useState('')
  const [camera, setCamera] = useState(false)
  const [wrong, setWrong] = useState('')
  const id = cleanCard(code)
  const card = useLive(async () => ({ id, c: id ? await db.cards.get(id) : undefined }), [id])
  const c = card?.id === id ? card.c : undefined, has = c?.balance ?? 0
  const due = giftOf(draft.lines) ? 0 : part?.amount ?? leftOf(draft, shop)
  const use = Math.min(has, due), short = part?.guest !== undefined && use < due // a guest pays their share in one go
  const close = () => setSheet(undefined)
  const go = async () => {
    if (!use || short || busy) return
    const whole = !part && !draft.payments?.length && use === due
    if (await pay({ method: 'gift', card: id, amount: use }, part ?? (whole ? undefined : { amount: use, rest: true }))) close()
  }
  const out = () => {
    const run = async (ok?: string) => { try { await holdCard(id, has); return await payOut(id, dayOf(), undefined, { by: me?.id, ok }) } catch (e) { setWrong(t((e as Error).message)) } }
    const done = async (ok?: string) => { const n = await run(ok); if (n) setSheet(<GiveCash amount={n} />) }
    if (has < FREE) done()
    else approve(t('Owner PIN to pay out {n}', { n: money(has) }), done)
  }
  const cut = useLive(async () => { const me = await db.link.get('me'); return isMany(me) && !me!.on })
  const row = (name: string, n: number) => <div class="r"><span>{t(name)}</span><span class="num">{money(n)}</span></div>
  return (
    <Sheet onClose={close} label={t('Gift card')}>
      {cut ? <>
        <h2 class="h">{t('Gift card')}</h2>
        <div class="center-text" style="padding:24px 0"><Icon d={icons.off} size={40} /><p style="margin-top:12px">{t('Gift cards need internet')}</p></div>
        <button class="btn wide" onClick={close}>{t('Pay another way')}</button>
      </> : <form onSubmit={(e) => { e.preventDefault(); go() }}>
        <h2 class="h">{t('Gift card')}</h2>
        {camera && <div style="margin-top:16px"><Camera qr onCode={(raw) => { setCode(niceCard(cleanCard(raw) || ' ')); setCamera(false) }} /></div>}
        <div class="on-page duo-btn" style="margin:16px 0">
          <Field focus code label={t('Gift card code')} placeholder={t('Scan or type the code')} value={code} onInput={(v) => { setCode(v); setWrong('') }} autocapitalize="characters" />
          <button type="button" class="btn soft" aria-label={t('Camera')} aria-pressed={camera} onClick={() => setCamera(!camera)}><Icon d={icons.scan} size={20} /></button>
        </div>
        {c && <div class="rows on-page" style="margin-bottom:16px">
          {row('On the card', has)}
          {due > 0 && has > 0 && !short && (use < due ? row('Left to pay', due - use) : row('Left on the card', has - use))}
        </div>}
        {(err || wrong || (short && has > 0) || (id.length >= 8 && card?.id === id && !c)) && <p class="err" role="alert" style="margin:0 0 16px">{err || wrong || t(c ? 'Not enough for this guest' : 'No such gift card')}</p>}
        {due > 0 && <button class="btn wide" disabled={!use || short || busy}>{t('Use')}{use > 0 && !short ? ` ${money(use)}` : ''}</button>}
        {has > 0 && !part && !busy && <button type="button" class={due > 0 ? 'textbtn' : 'btn wide'} onClick={out}>{t('Pay out {n} in cash', { n: money(has) })}</button>}
      </form>}
    </Sheet>
  )
}

function GiveCash({ amount }: { amount: number }) {
  const { setSheet } = useApp()
  const close = () => setSheet(undefined)
  return (
    <Sheet onClose={close} label={t('Give in cash')}>
      <div class="amount"><div class="huge">{money(amount)}</div><p class="quiet">{t('Give in cash')}</p></div>
      <button class="btn wide" data-focus onClick={close}>{t('Done')}</button>
    </Sheet>
  )
}

// The cards of a sale, to print or send
export function GiftSlip({ order, then }: { order: Order; then: Screen }) {
  const { shop, go, printJobs } = useApp()
  const cards = useMemo(() => order.lines.filter((l) => l.card).map((l) => cardRows(l, shop)), [order, shop])
  const images = useMemo(() => cards.map((rows) => renderRows(rows, 384).toDataURL()), [cards])
  return (
    <div class="screen">
      <Top onBack={() => go(then)} title={t(cards.length > 1 ? 'Gift cards' : 'Gift card')} />
      <main class="body center-text stack">{images.map((src, i) => <img class="receipt" style="margin:0 auto" src={src} alt={rowsToText(cards[i])} />)}</main>
      <div class="foot"><div class="ways">
        <button class="btn soft" onClick={() => share(cards.map(rowsToText).join('\n\n'), t('Gift card'))}><Icon d={icons.send} size={20} />{t('Send')}</button>
        {shop.printer !== 'none' && <button class="btn soft" onClick={() => printJobs(cards, { name: 'gift', order, then }, order.billNo)}><Icon d={icons.print} size={20} />{t('Print')}</button>}
        <button class="btn" data-focus onClick={() => go(then)}>{t('Done')}</button>
      </div></div>
    </div>
  )
}
