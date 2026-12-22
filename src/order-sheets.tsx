import { useState } from 'preact/hooks'
import { findCoupon, toValue } from './coupons'
import { db, type Discount } from './db'
import { t } from './i18n'
import { money, toCents } from './menu'
import { addCash, customLine, discountOf } from './orders'
import { Field } from './setup'
import { Sheet, useApp, useLive } from './ui'

export function DiscountSheet() {
  const { draft, setDraft, setSheet, approve } = useApp()
  const [kind, setKind] = useState<Discount['kind']>(draft.discount?.kind ?? '%')
  const [text, setText] = useState(!draft.discount || draft.discount.coupon ? '' : draft.discount.kind === '%' ? String(draft.discount.value) : (draft.discount.value / 100).toFixed(2))
  const close = () => setSheet(undefined)
  const value = toValue(kind, text)
  const [code, setCode] = useState(draft.discount?.code ?? '')
  const [err, setErr] = useState('')
  const coupons = useLive(() => db.coupons.filter((c) => !c.stopped).count())
  // The owner allowed the coupon when they made it, so nobody is asked for a PIN
  const redeem = async () => {
    try { const discount = await findCoupon(code, draft); setDraft((d) => ({ ...d, discount })); close() } catch (e) { setErr(t((e as Error).message)) }
  }
  const next = value ? { kind, value } : undefined
  const save = () => { if (next) { close(); approve(t('Owner PIN to take {n} off', { n: money(discountOf(draft.lines, next)) }), (ok) => setDraft((d) => ({ ...d, discount: { ...next, ok } }))) } }
  return (
    <Sheet onClose={close} label={t('Discount')}>
      <h2 class="h">{t('Discount')}</h2>
      {!!coupons && <form style="margin-top:16px" onSubmit={(e) => { e.preventDefault(); if (code.trim()) redeem() }}>
        <div class="on-page duo-btn"><Field label={t('Coupon code')} value={code} onInput={(v) => { setCode(v); setErr('') }} autocapitalize="characters" /><button class="btn" disabled={!code.trim()}>{t('Use')}</button></div>
        {err && <p class="err" role="alert">{err}</p>}
        <p class="sec">{t('Or take off')}</p>
      </form>}
      <form onSubmit={(e) => { e.preventDefault(); save() }}>
        <div class="choose" style={`margin:${coupons ? 0 : 16}px 0 10px`}>{(['%', '$'] as const).map((k) => <button type="button" aria-label={t(k === '%' ? 'Percent' : 'Dollars')} aria-pressed={kind === k} onClick={() => { setKind(k); setText('') }}>{k}</button>)}</div>
        {kind === '%' && <div class="choose four">{[5, 10, 15, 20].map((n) => <button type="button" aria-pressed={text === String(n)} onClick={() => setText(String(n))}>{n}%</button>)}</div>}
        <div class="on-page" style="margin:10px 0 16px"><Field label={t(kind === '%' ? 'Percent off' : 'Amount off')} value={text} onInput={setText} inputMode="decimal" before={kind === '$' ? '$' : undefined} after={kind === '%' ? '%' : undefined} /></div>
        <button class="btn wide" disabled={!next}>{next ? t('Take {n} off', { n: money(discountOf(draft.lines, next)) }) : t('Take it off')}</button>
        {draft.discount && <button type="button" class="textbtn" onClick={() => { setDraft({ ...draft, discount: undefined }); close() }}>{t('Remove discount')}</button>}
      </form>
    </Sheet>
  )
}

export function NoteSheet() {
  const { draft, setDraft, setSheet } = useApp()
  const [text, setText] = useState(draft.note ?? '')
  const close = () => setSheet(undefined)
  return (
    <Sheet onClose={close} label={t('Note')}>
      <form onSubmit={(e) => { e.preventDefault(); setDraft({ ...draft, note: text.trim() || undefined }); close() }}>
        <h2 class="h">{t('Note')}</h2>
        <div class="on-page" style="margin:16px 0"><Field focus label={t('Note')} placeholder={t('No onions, extra napkins')} value={text} onInput={setText} /></div>
        <button class="btn wide">{t('Save')}</button>
      </form>
    </Sheet>
  )
}

export function AmountSheet() {
  const { setDraft, setSheet } = useApp()
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const cents = toCents(price)
  const close = () => setSheet(undefined)
  return (
    <Sheet onClose={close} label={t('Custom amount')}>
      <form onSubmit={(e) => { e.preventDefault(); if (cents) { setDraft((d) => ({ ...d, lines: [...d.lines, customLine(name.trim() || t('Custom amount'), cents)] })); close() } }}>
        <h2 class="h">{t('Custom amount')}</h2>
        <div class="stack on-page" style="margin:16px 0">
          <Field focus label={t('Price')} placeholder="0.00" value={price} onInput={setPrice} inputMode="decimal" before="$" />
          <Field label={t('What is it')} value={name} onInput={setName} />
        </div>
        <button class="btn wide" disabled={!cents}>{t('Add')}{cents ? ` ${money(cents)}` : ''}</button>
      </form>
    </Sheet>
  )
}

export function CashSheet() {
  const { setSheet, me, pass } = useApp()
  const [out, setOut] = useState(true)
  const [amount, setAmount] = useState('')
  const [what, setWhat] = useState('')
  const cents = toCents(amount)
  const close = () => setSheet(undefined)
  return (
    <Sheet onClose={close} label={t('Cash in or out')}>
      <form onSubmit={async (e) => { e.preventDefault(); if (cents) { await addCash(out ? -cents : cents, what.trim(), undefined, { by: me?.id, ok: pass?.by }); close() } }}>
        <h2 class="h">{t('Cash in or out')}</h2>
        <div class="choose" style="margin:16px 0 10px"><button type="button" aria-pressed={out} onClick={() => setOut(true)}>{t('Out')}</button><button type="button" aria-pressed={!out} onClick={() => setOut(false)}>{t('In')}</button></div>
        <div class="stack on-page" style="margin-bottom:16px">
          <Field focus label={t('Amount')} placeholder="0.00" value={amount} onInput={setAmount} inputMode="decimal" before="$" />
          <Field label={t('What for')} value={what} onInput={setWhat} />
        </div>
        <button class="btn wide" disabled={!cents}>{t('Save')}</button>
      </form>
    </Sheet>
  )
}
