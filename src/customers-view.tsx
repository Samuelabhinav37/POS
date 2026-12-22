import { useState } from 'preact/hooks'
import { couponProblem } from './coupons'
import { addCustomer, again, find, forget, historyOf, nicePhone, problem, startOf } from './customers'
import { db, type Customer } from './db'
import { t } from './i18n'
import { money } from './menu'
import { dayOf, emptyDraft, holdOrder, LOCKED } from './orders'
import { Line } from './settings'
import { Field } from './setup'
import { Face, Icon, icons, Sheet, Switch, Top, useApp, useLive, useWide } from './ui'

export const day = (at: number) => new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(new Date(at).getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) })
const useCustomers = () => useLive(() => db.customers.toArray())
const Who = ({ c }: { c: Customer }) => <><Face name={c.name} /><span class="grow">{c.name}{c.phone && <small class="num">{c.phone}</small>}</span></>

// Opens the page of a customer. What they spent is for the owner.
function useOpen() {
  const { approve, go, setSheet } = useApp()
  return (c: Customer) => approve(t('Owner PIN to open {name}', { name: c.name }), () => { setSheet(undefined); go({ name: 'customer', id: c.id }) })
}

// Puts someone on the order. A coupon that was for somebody else, or needs a customer, goes with them
function useCustomer() {
  const { draft, setDraft, setSheet, toast } = useApp()
  return async (c?: Customer) => {
    const id = draft.discount?.coupon
    const wrong = id && await couponProblem(await db.coupons.get(id), { id: draft.id, customer: c?.id })
    if (wrong && draft.payments?.length) return toast(t(LOCKED)) // someone has already paid the lower price
    setDraft((d) => ({ ...d, customer: c?.id, who: c?.name, ...(wrong && { discount: undefined }) }))
    setSheet(undefined)
  }
}

// On top of the order: who it is for. Never asked, only there
export function CustomerRow() {
  const { draft, setDraft, setSheet } = useApp()
  const c = useLive(async () => (draft.customer ? db.customers.get(draft.customer) : undefined), [draft.customer])
  const same = useLive(async () => (draft.customer ? again((await historyOf(draft.customer)).orders[0]?.lines ?? [], await db.items.toArray()) : []), [draft.customer])
  const known = c?.id === draft.customer ? c : undefined
  if (!draft.who) return <button class="cust none" onClick={() => setSheet(<FindCustomer />)}><Icon d={icons.people} size={20} />{t('Add customer')}</button>
  return <>
    <button class="cust" onClick={() => setSheet(known ? <OnOrder c={known} /> : <FindCustomer text={draft.who} />)}><Face name={draft.who} /><span class="grow">{draft.who}{known?.note && <small>{known.note}</small>}</span></button>
    {known && !draft.lines.length && !!same?.length && <button class="textbtn again num" onClick={() => setDraft((d) => ({ ...d, lines: same }))}><Icon d={icons.undo} size={20} />{t('Same again')}, {money(same.reduce((s, l) => s + l.price * l.qty, 0))}</button>}
  </>
}

function FindCustomer({ text = '' }: { text?: string }) {
  const { setSheet } = useApp()
  const pick = useCustomer()
  const [q, setQ] = useState(text)
  const list = useCustomers()
  const found = find(list ?? [], q).slice(0, 5)
  const create = () => setSheet(<AddCustomer {...startOf(q)} onAdded={pick} />)
  return (
    <Sheet onClose={() => setSheet(undefined)} label={t('Customer')}>
      <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) { if (found.length === 1) pick(found[0]); else if (!found.length) create() } }}>
        <h2 class="h">{t('Customer')}</h2>
        <div class="on-page" style="margin:16px 0 10px"><Field focus label={t('Name or phone')} value={q} onInput={setQ} /></div>
        {found.length > 0 && <div class="rows on-page" style="margin-bottom:10px">{found.map((c) => <button type="button" class="r" key={c.id} onClick={() => pick(c)}><Who c={c} /></button>)}</div>}
        <button type="button" class="btn wide soft" onClick={create}><Icon d={icons.plus} size={20} /><span class="clip">{q.trim() ? t('Add {name}', { name: q.trim() }) : t('Add customer')}</span></button>
        {text && <button type="button" class="textbtn" onClick={() => pick()}>{t('Take off this order')}</button>}
      </form>
    </Sheet>
  )
}

export function AddCustomer({ name: n = '', phone: p = '', onAdded }: { name?: string; phone?: string; onAdded: (c: Customer) => void }) {
  const { setSheet } = useApp()
  const [name, setName] = useState(n)
  const [phone, setPhone] = useState(p)
  const [err, setErr] = useState('')
  const save = async () => { try { onAdded(await addCustomer(name, phone)) } catch (e) { setErr(t((e as Error).message)) } }
  return (
    <Sheet onClose={() => setSheet(undefined)} label={t('Add customer')}>
      <form onSubmit={(e) => { e.preventDefault(); save() }}>
        <h2 class="h">{t('Add customer')}</h2>
        <div class="stack on-page" style="margin:16px 0">
          <Field focus={!n} label={t('Name')} value={name} onInput={(v) => { setName(v); setErr('') }} />
          <Field focus={!!n} label={t('Phone')} value={phone} onInput={(v) => { setPhone(v); setErr('') }} inputMode="tel" />
        </div>
        {err && <p class="err" role="alert" style="margin-bottom:16px">{err}</p>}
        <button class="btn wide" disabled={!name.trim()}>{t('Add')}</button>
      </form>
    </Sheet>
  )
}

function OnOrder({ c }: { c: Customer }) {
  const { setSheet } = useApp()
  const open = useOpen(), put = useCustomer()
  const past = useLive(() => historyOf(c.id), [c.id])
  return (
    <Sheet onClose={() => setSheet(undefined)} label={c.name}>
      <h2 class="h">{c.name}</h2>
      <div class="rows on-page" style="margin:16px 0">
        <div class="r"><span>{t('Visits')}</span><span class="num">{past?.visits ?? ''}</span></div>
        {past?.last && <div class="r"><span>{t('Last visit')}</span><span>{day(past.last)}</span></div>}
      </div>
      <button class="btn wide soft" onClick={() => open(c)}>{t('Open')}</button>
      <button class="textbtn" onClick={() => setSheet(<FindCustomer />)}>{t('Someone else')}</button>
      <button class="textbtn" onClick={() => put()}>{t('Take off this order')}</button>
    </Sheet>
  )
}

// Under Orders
export function CustomerList({ query }: { query: string }) {
  const { setSheet } = useApp()
  const list = useCustomers(), open = useOpen()
  const [all, setAll] = useState(false)
  if (!list) return null
  const found = find(list, query), shown = all ? found : found.slice(0, 50)
  return (
    <div class="body">
      <button class="btn wide" style="margin-bottom:16px" onClick={() => setSheet(<AddCustomer {...startOf(query)} onAdded={() => setSheet(undefined)} />)}><Icon d={icons.plus} size={20} />{t('Add customer')}</button>
      <div class="rows">
        {shown.map((c) => <button class="r" key={c.id} onClick={() => open(c)}><Who c={c} />{c.seen && <span class="quiet">{day(c.seen)}</span>}<Icon d={icons.next} size={18} /></button>)}
        {!shown.length && <p class="r quiet">{t(query.trim() ? 'Nothing found' : 'No customers yet')}</p>}
      </div>
      {found.length > shown.length && <button class="textbtn" onClick={() => setAll(true)}>{t('Show all {n}', { n: found.length })}</button>}
    </div>
  )
}

export function CustomerPage({ id }: { id: string }) {
  const { draft, setDraft, setTab, setSheet, go } = useApp()
  const wide = useWide()
  const list = useCustomers(), c = list?.find((x) => x.id === id)
  const past = useLive(() => historyOf(id), [id])
  const back = () => go({ name: 'tabs' })
  if (!list || !c || !past) return <div class="screen"><Top onBack={back} /></div>
  const save = (p: Partial<Customer>) => { db.customers.update(id, p) }
  const check = (p: Partial<Customer>) => t(problem(list, { ...c, ...p }))
  const start = async () => {
    if (draft.lines.length) await holdOrder(draft) // never lose the order that was on screen
    setDraft({ ...emptyDraft(), customer: id, who: c.name, started: true })
    setTab('Sell')
    go({ name: wide ? 'tabs' : 'review' })
  }
  const drop = async () => {
    setSheet(undefined); back()
    await forget(id, dayOf())
    setDraft((d) => (d.customer === id ? { ...d, customer: undefined, who: undefined } : d))
  }
  return (
    <div class="screen">
      <Top onBack={back} title={c.name} />
      <main class="body">
        <div class="card kpis">
          <div><small>{t('Spent')}</small><b class="num">{money(past.spent)}</b></div>
          <div><small>{t('Visits')}</small><b class="num">{past.visits}</b></div>
          <div><small>{t('Last visit')}</small><b>{past.last ? day(past.last) : t('None')}</b></div>
        </div>
        <div class="rows" style="margin-top:16px">
          <Line label={t('Name')} value={c.name} save={(name) => save({ name })} check={(name) => check({ name })} />
          <Line label={t('Phone')} placeholder={t('Add')} inputMode="tel" value={c.phone ?? ''} save={(phone) => save({ phone: nicePhone(phone) || undefined })} check={(phone) => check({ phone })} />
          <Line label={t('Email')} placeholder={t('Add')} inputMode="email" autocapitalize="off" value={c.email ?? ''} save={(email) => save({ email: email || undefined })} check={(email) => check({ email })} />
          <Line label={t('Note')} placeholder={t('Add')} value={c.note ?? ''} save={(note) => save({ note: note || undefined })} />
          <div class="r"><span>{t('Said yes to messages')}{c.okAt && <small>{day(c.okAt)}</small>}</span><Switch on={!!c.okAt} label={t('Said yes to messages')} onChange={(on) => save({ okAt: on ? Date.now() : undefined })} /></div>
        </div>
        <h2 class="sec">{t('Orders')}</h2>
        <div class="rows">
          {past.orders.slice(0, 20).map((o) => <button class="r" key={o.id} onClick={() => go({ name: 'bill', order: o })}><span class="grow">{o.lines.map((l) => (l.qty > 1 ? `${l.qty} ${l.name}` : l.name)).join(', ')}<small>{day(o.paidAt!)}</small></span><span class="num">{money(o.bill!.total)}</span></button>)}
          {!past.visits && <p class="r quiet">{t('No orders yet')}</p>}
        </div>
        <button class="textbtn danger" style="margin-top:8px" onClick={() => setSheet(
          <Sheet onClose={() => setSheet(undefined)} label={t('Delete customer')}>
            <h2 class="h">{t('Delete {name}', { name: c.name })}</h2>
            <p style="margin:16px 0">{t('Their sales stay, without the name')}</p>
            <button class="btn wide" onClick={drop}>{t('Delete')}</button>
          </Sheet>)}>{t('Delete customer')}</button>
      </main>
      <div class="foot"><button class="btn wide" onClick={start}>{t('New order')}</button></div>
    </div>
  )
}

// While a name is typed for a booking: the customers it could be
export function Suggest({ text, picked, onPick }: { text: string; picked?: string; onPick: (c: Customer) => void }) {
  const list = useCustomers()
  const found = picked || text.trim().length < 2 ? [] : find(list ?? [], text).slice(0, 3)
  return found.length ? <div class="rows on-page">{found.map((c) => <button type="button" class="r" key={c.id} onClick={() => onPick(c)}><Who c={c} /></button>)}</div> : null
}
