import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { splitAddress, LEAST_CARD, type CardsInfo } from '../shared/cards'
import { adoptCharge, cancelCharge, cardsInfo, changeReader, isUnsure, noNet, readerOf, retryCharge, startCharge, startStripe, watchCharges, type Paid } from './cards'
import { db, type Charge } from './db'
import { t } from './i18n'
import { Refused } from './link'
import { money } from './menu'
import { draftOf, emptyDraft, leaveOrder } from './orders'
import { jobsOf, useAfterPay } from './pay'
import type { Row } from './print/receipts'
import { Field } from './setup'
import { SignIn } from './sign-view'
import { here, tillName } from './till'
import { Icon, icons, Sheet, useApp, useLive, useNow, useOnline, type Part } from './ui'

const useSigned = () => !!useLive(async () => !!(await db.link.get('me'))?.email)

// The Card button: there once the shop has a reader. `due` = what would be asked
export function useCardPay(due: number, part?: Part) {
  const { shop, draft, setDraft, setSheet, me, toast } = useApp()
  const signed = useSigned(), busy = useRef(false)
  const has = signed && !!readerOf(shop)
  const start = async () => {
    if (busy.current || due < LEAST_CARD) return
    busy.current = true
    try {
      if (await noNet()) setSheet(<NoNet />)
      else setDraft(draftOf(await startCharge(draft, shop, part, me?.id)))
    } catch (e) { setSheet(<Wrong text={t((e as Error).message)} />) }
    busy.current = false
  }
  return has ? { off: due < LEAST_CARD, start } : undefined
}

const Dots = () => <div class="busy-dots" aria-hidden="true"><i /><i /><i /></div>
function Say({ title, icon, big, lines, children }: { title: string; icon?: string; big?: number; lines: string[]; children?: ComponentChildren }) {
  return <>
    <h2 class="h">{title}</h2>
    <div class="card-wait" role="status">
      {icon && <Icon d={icon} size={44} />}{big !== undefined && <div class="huge">{money(big)}</div>}
      {lines.map((l) => <p>{l}</p>)}
      {children}
    </div>
  </>
}
function NoNet() {
  const { setSheet } = useApp(), close = () => setSheet(undefined)
  return <Sheet label={t('No internet')} onClose={close}><Say title={t('No internet')} icon={icons.noWifi} lines={[t('Cards need internet')]} /><button class="btn wide" data-focus onClick={close}>{t('Pay another way')}</button></Sheet>
}
function Wrong({ text }: { text: string }) {
  const { setSheet } = useApp(), close = () => setSheet(undefined)
  return <Sheet label={t('Card')} onClose={close}><Say title={t('Card')} lines={[text]} /><button class="btn wide" data-focus onClick={close}>{t('Pay another way')}</button></Sheet>
}

// Over everything while the order on the screen waits for its card. It goes away by itself when that is over.
function Waiting({ c }: { c: Charge }) {
  const { shop, setDraft, go } = useApp()
  const now = useNow(1000)
  const next = () => { setDraft(emptyDraft()); go({ name: 'tabs' }) }
  const cancel = () => cancelCharge(c.id)
  const reader = { reader: c.name }
  if (isUnsure(c, now)) return (
    <Sheet label={t('Did the card go through?')}>
      <Say title={t('Did the card go through?')} big={c.amount} lines={[t('No answer yet')]}><Dots /><p><b>{t('Do not charge again')}</b></p></Say>
      <button class="btn wide" data-focus onClick={next}>{t('Next customer')}</button>
    </Sheet>
  )
  const ended = !c.want && ({
    declined: [t('Card declined'), undefined, c.amount, t('Nothing was charged')],
    stopped: [t('Card payment stopped'), undefined, c.amount, t('Nothing was charged')],
    off: [t('Reader is off'), icons.reader, undefined, t('Turn on {reader} and check its Wi-Fi', reader)],
    busy: [t('Reader is busy'), icons.reader, undefined, t('Finish the payment on {reader} first', reader)],
  } as Record<string, [string, string | undefined, number | undefined, string]>)[c.state ?? '']
  if (ended) return (
    <Sheet key="ended" label={ended[0]} onClose={cancel}>
      <Say title={ended[0]} icon={ended[1]} big={ended[2]} lines={[ended[3]]} />
      <button class="btn wide" data-focus onClick={() => retryCharge(c.id, shop)}>{t('Try again')}</button>
      <button class="btn wide soft" style="margin-top:8px" onClick={cancel}>{t('Pay another way')}</button>
    </Sheet>
  )
  const busy = c.state === 'check' || c.want === 'cancel'
  return (
    <Sheet key="wait" label={t('Card')}>
      <Say title={t('Card')} big={c.amount} lines={[busy ? t('Checking the card') : t('Tap, insert or swipe on {reader}', reader)]}><Dots /></Say>
      <button class="btn wide soft" data-back disabled={busy} onClick={cancel}>{t('Cancel')}</button>
    </Sheet>
  )
}

// Looks after every card payment of this till: shows the one of the order on screen, finishes the others behind it
export function CardWatch({ waits }: { waits?: Charge }) {
  const app = useApp(), after = useAfterPay()
  const [later, setLater] = useState<Row[][]>([]) // to print once nothing is open
  const paid = ({ charge, ...p }: Paid) => {
    const done = p.order.status === 'paid'
    if (now.current.app.draft.id === charge.orderId) {
      if (p.order.id === charge.orderId) return void now.current.after(p, charge.part && { ...charge.part, amount: charge.amount })
      now.current.app.setDraft(emptyDraft()); now.current.app.go({ name: 'tabs' }) // the order was gone, paid or changed elsewhere: the money is on one of its own
    }
    const part = p.order.id === charge.orderId && charge.part
    setLater((l) => [...l, ...jobsOf(p, now.current.app.shop, part ? { ...part, amount: charge.amount } : undefined)])
    app.toast(t(done ? 'Order #{n} went through' : 'A card payment for order #{n} went through', { n: `${p.order.till ?? ''}${p.order.token}` }))
  }
  const now = useRef({ app, after, paid })
  now.current = { app, after, paid }
  useEffect(() => watchCharges(() => now.current.app.shop, (p) => now.current.paid(p)), [])
  useEffect(() => { if (later.length && !app.covered) { setLater([]); app.printJobs(later, { name: 'tabs' }) } }, [later, app.covered])
  // Taken over from another till with its card still open
  const id = app.draft.id, o = useLive(async () => (id ? await db.orders.get(id) : undefined), [id])
  useEffect(() => { if (o?.charge && o.id === id) adoptCharge(o) }, [o?.charge?.id])
  return waits ? <Waiting c={waits} /> : null
}

// ---- Settings, Payments

export function CardsPane() {
  const { shop, setShop, draft, setDraft, setSheet, tills } = useApp()
  const signed = useSigned(), online = useOnline()
  const [info, setInfo] = useState<CardsInfo>()
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const heard = (i: CardsInfo) => { setInfo(i); const cards: CardsInfo = { ...i, readers: i.readers.map(({ on, ...r }) => r) }; if (JSON.stringify(cards) !== JSON.stringify(shop.cards)) setShop({ cards }) }
  const look = () => { cardsInfo().then((i) => { setErr(''); heard(i) }, (e) => setErr(t(e instanceof Refused && e.status === 503 ? 'Cards cannot be turned on yet' : 'No connection'))) }
  useEffect(() => { if (signed && online) look() }, [signed, online])
  const stripe = async () => {
    setBusy(true); setErr('')
    try {
      const url = await startStripe()
      await leaveOrder(draft); setDraft(emptyDraft()) // this page goes away; an open order waits under Orders
      location.assign(url)
    } catch (e) { setErr(t(e instanceof Refused && e.status === 503 ? 'Cards cannot be turned on yet' : 'No connection')); setBusy(false) }
  }
  const at = info ?? shop.cards
  const begin = () => (signed ? stripe() : setSheet(<SignIn title={t('Take cards')} onClose={() => setSheet(undefined)} onUp={() => { setSheet(undefined); stripe() }} />))
  const foot = <>{err && <p class="err" role="alert">{err}</p>}{!online && <p class="quiet center-text">{t('Needs internet')}</p>}</>
  if (!signed || !at || at.account === 'none') return <><button class="btn wide" disabled={!online || busy} onClick={begin}><Icon d={icons.card} size={20} />{t('Take cards')}</button>{foot}</>
  if (at.account === 'more') return <>
    <div class="rows"><div class="r"><span>Stripe</span><span class="danger">{t('Needs more details')}</span></div></div>
    <button class="btn wide" disabled={!online || busy} onClick={stripe}>{t('Continue on Stripe')}</button>{foot}
  </>
  return <>
    <div class="rows">
      <a class="r" href="https://dashboard.stripe.com" target="_blank" rel="noreferrer"><span>Stripe</span><span class="tag">{t('Connected')}</span><Icon d={icons.next} size={18} /></a>
      {at.readers.map((r) => (
        <button class="r dev" key={r.id} disabled={!online} onClick={() => setSheet(<ReaderSheet id={r.id} name={r.name} till={r.till} heard={heard} />)}>
          <Icon d={icons.reader} size={20} /><span class="grow">{r.name}{tills.length > 0 && r.till && <small>{tillName(shop, r.till)}</small>}</span>
          {info && (r.on ? <span class="tag">{t('Ready')}</span> : <span class="danger">{t('Off')}</span>)}<Icon d={icons.next} size={18} />
        </button>
      ))}
    </div>
    <button class={at.readers.length ? 'btn wide soft' : 'btn wide'} disabled={!online} onClick={() => setSheet(<AddReader info={at} heard={heard} />)}><Icon d={icons.plus} size={20} />{t(at.readers.length ? 'Add a reader' : 'Add your reader')}</button>{foot}
  </>
}

function AddReader({ info, heard }: { info: CardsInfo; heard: (i: CardsInfo) => void }) {
  const { shop, setSheet, tills } = useApp()
  const [code, setCode] = useState('')
  const [typed, setTyped] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const known = splitAddress(shop.address), ask = !info.readers.length && !known // where it stands decides the rules it follows
  const close = () => setSheet(undefined)
  const add = async () => {
    const address = known ?? splitAddress(typed)
    if (!code.trim()) return setErr(t('Type the code from the reader'))
    if (ask && !address) return setErr(t('Type it like 12 Main St, Brooklyn, NY 11201'))
    setBusy(true); setErr('')
    let n = info.readers.length + 1
    while (info.readers.some((r) => r.name === t('Reader {n}', { n }))) n++
    try {
      heard(await changeReader('add', { code: code.trim().toLowerCase(), name: t('Reader {n}', { n }), shop: shop.name, address, till: tills.length && !info.readers.some((r) => r.till === here.till) ? here.till : '' }))
      close()
    } catch (e) { setErr(t(e instanceof Refused && e.status === 422 ? 'That code does not work' : e instanceof Refused && e.status === 400 ? 'Type the shop address too' : 'No connection')); setBusy(false) }
  }
  return (
    <Sheet label={t('Add a reader')} onClose={close}>
      <form onSubmit={(e) => { e.preventDefault(); add() }}>
        <h2 class="h">{t('Add a reader')}</h2>
        <div class="on-page stack" style="margin:16px 0 12px">
          <Field focus label={t('Code on the reader')} value={code} onInput={(v) => { setCode(v); setErr('') }} autocapitalize="off" />
          {ask && <Field label={t('Shop address')} placeholder="12 Main St, Brooklyn, NY 11201" value={typed} onInput={(v) => { setTyped(v); setErr('') }} />}
        </div>
        <p class="quiet" style="margin-bottom:16px">{t('On the reader open Settings, then Generate pairing code')}</p>
        {err && <p class="err" role="alert" style="margin:0 0 16px">{err}</p>}
        <button class="btn wide" disabled={busy}>{t('Add')}</button>
      </form>
    </Sheet>
  )
}

function ReaderSheet({ id, name, till, heard }: { id: string; name: string; till?: string; heard: (i: CardsInfo) => void }) {
  const { shop, setSheet, tills, toast } = useApp()
  const [typed, setTyped] = useState(name)
  const [used, setUsed] = useState(till)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const close = () => setSheet(undefined)
  const act = (what: 'edit' | 'drop', body: object, then?: () => void) => {
    setBusy(true); setErr('')
    changeReader(what, { id, ...body }).then((i) => { heard(i); close(); then?.() }, () => { setErr(t('No connection')); setBusy(false) })
  }
  return (
    <Sheet label={name} onClose={close}>
      <form onSubmit={(e) => { e.preventDefault(); act('edit', { name: typed.trim() || name, till: used ?? '' }) }}>
        <h2 class="h">{name}</h2>
        <div class="on-page" style="margin:16px 0"><Field label={t('Name')} value={typed} onInput={setTyped} maxLength={30} /></div>
        {tills.length > 0 && <><h3 class="sec">{t('Used by')}</h3><div class="choose on-page" style="margin-bottom:16px">{tills.map((d) => <button type="button" aria-pressed={used === d.name} onClick={() => setUsed(used === d.name ? undefined : d.name)}>{tillName(shop, d.name!)}</button>)}</div></>}
        {err && <p class="err" role="alert" style="margin:0 0 16px">{err}</p>}
        <button class="btn wide" disabled={busy}>{t('Save')}</button>
      </form>
      <button class="textbtn danger" disabled={busy} onClick={() => act('drop', {}, () => toast(t('{name} removed', { name })))}>{t('Remove this reader')}</button>
    </Sheet>
  )
}
