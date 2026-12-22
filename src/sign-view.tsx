import { useEffect, useRef, useState } from 'preact/hooks'
import { when } from './backup-view'
import { db } from './db'
import { t } from './i18n'
import { Refused } from './link'
import { Field } from './setup'
import { enter, joinTill, mailCode, sign, whyNot, type Pass } from './sign'
import { tillName } from './till'
import { Icon, icons, Sheet, Top, useLive } from './ui'

export const Boxes = ({ value, bad, onInput }: { value: string; bad?: boolean; onInput: (v: string) => void }) => (
  <label class="code-in">
    <span class="boxes num" data-bad={!!bad} aria-hidden="true">{[0, 1, 2, 3, 4, 5].map((i) => <i data-now={!bad && i === value.length}>{value[i] ?? ''}</i>)}</span>
    <input data-focus inputMode="numeric" autocomplete="one-time-code" aria-label={t('6-digit code')} value={value} onInput={(e) => { const v = e.currentTarget.value.replace(/\D/g, '').slice(0, 6); e.currentTarget.value = v; onInput(v) }} />
  </label>
)
export const Progress = ({ done, of }: { done: number; of: number }) => <>
  <div class="progress" role="progressbar" aria-valuemin={0} aria-valuemax={of} aria-valuenow={done}><i style={`width:${of ? Math.min(100, (done / of) * 100) : 0}%`} /></div>
  <p class="quiet num center-text">{t('{n} of {of}', { n: Math.min(done, of).toLocaleString('en-US'), of: of.toLocaleString('en-US') })}</p>
</>

// The code from the email, asked for when this opens
export function EmailCode({ email, onPass }: { email: string; onPass: (p: Pass) => Promise<unknown> }) {
  const [typed, setTyped] = useState('')
  const [err, setErr] = useState('')
  const [test, setTest] = useState<string>()
  const busy = useRef(false)
  const mail = () => { setErr(''); setTyped(''); mailCode(email).then((r) => setTest(r.code), (e) => setErr(t(whyNot(e)))) }
  useEffect(mail, [])
  const input = async (v: string) => {
    if (busy.current) return
    setErr(''); setTyped(v)
    if (v.length < 6) return
    busy.current = true
    try { await onPass(await sign(email, v)) } catch (e) { setTyped(''); setErr(t(e instanceof Refused && e.status === 404 ? 'That code does not work' : whyNot(e))) }
    busy.current = false
  }
  return <>
    <h2 class="h">{t('Check your email')}</h2>
    <Boxes value={typed} bad={!!err} onInput={input} />
    {err ? <p class="err center-text" role="alert">{err}</p> : <p class="quiet center-text">{t('Sent to {email}', { email })}</p>}
    {test && <p class="center-text" data-code={test}>{t('Test server, no email: {code}', { code: test })}</p>}
    <button class="textbtn" onClick={mail}>{t('Send again')}</button>
  </>
}

// Email, code, and then either the copy of this shop goes up, or the shop of that email comes down
export function SignIn({ title, onClose, onUp }: { title: string; onClose: () => void; onUp?: () => void }) {
  const [email, setEmail] = useState('')
  const [err, setErr] = useState('')
  const [step, setStep] = useState<'email' | 'code' | 'up'>('email')
  const [pass, setPass] = useState<Pass>()
  const me = useLive(async () => (await db.link.get('me')) ?? null)
  const here = useLive(() => db.orders.count()) ?? 0
  const got = async (p: Pass) => {
    if (p.shop && p.shop !== me?.shop) return setPass(p)
    if (!onUp) { setStep('email'); return setErr(t('No shop with that email yet')) }
    await enter(p)
    setStep('up')
  }
  const go = () => { if (/^\S+@\S+\.\S+$/.test(email.trim())) setStep('code'); else setErr(t('That is not an email address')) }
  return (
    <Sheet label={title} onClose={onClose}>
      {pass ? <Found pass={pass} here={onUp ? here : undefined} /> : step === 'email' ? <form onSubmit={(e) => { e.preventDefault(); go() }}>
        <h2 class="h">{title}</h2>
        <div class="on-page" style="margin:16px 0"><Field focus label={t('Your email')} value={email} onInput={(v) => { setEmail(v); setErr('') }} inputMode="email" autocapitalize="off" /></div>
        {err && <p class="err" role="alert" style="margin:0 0 16px">{err}</p>}
        {onUp && <p class="quiet" style="margin-bottom:16px">{t('Sales, menu, customers and staff names are kept online')}</p>}
        <button class="btn wide" disabled={!email.trim()}>{t('Email me a code')}</button>
      </form> : step === 'code' ? <EmailCode email={email.trim()} onPass={got} />
        : <Up onUp={onUp!} />}
    </Sheet>
  )
}

function Up({ onUp }: { onUp: () => void }) {
  const left = useLive(() => db.outbox.count()), most = useRef(0)
  most.current = Math.max(most.current, left ?? 0)
  useEffect(() => { if (left === 0) onUp() }, [left])
  return <><h2 class="h">{t('Saving online')}</h2><Progress done={most.current - (left ?? 0)} of={most.current} /></>
}

// What is online, before it comes to this device. `here` = how many orders of another shop it takes the place of.
const NEW = 'new'
function Found({ pass, here, as: first }: { pass: Pass; here?: number; as?: string }) {
  const a = pass.about!, [as, setAs] = useState(first)
  const next = [...'ABCDEFGHJK'].find((l) => !a.tills.some((d) => d.name === l)) // the letter the server gives out
  const nameOf = (d: { name: string; label?: string }) => d.label || tillName({}, d.name)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const bring = async () => { setBusy(true); try { await enter(pass, as === NEW ? undefined : as) } catch (e) { setBusy(false); setErr(t(whyNot(e))) } }
  return <>
    <h2 class="h">{a.name}</h2>
    <div class="rows on-page" style="margin:16px 0">
      {a.last && <div class="r"><span>{t('Last sale')}</span><span>{when(a.last)}</span></div>}
      <div class="r"><span>{t('Orders')}</span><span class="num">{a.orders.toLocaleString('en-US')}</span></div>
      <div class="r"><span>{t('Items')}</span><span class="num">{a.items.toLocaleString('en-US')}</span></div>
    </div>
    {a.tills.length > 0 && <><h3 class="h" style="margin:20px 0 10px">{t('This device is')}</h3>
      <div class="rows on-page" role="radiogroup" aria-label={t('This device is')} style="margin-bottom:16px">{[...(next ? [{ id: NEW, text: t('A new till, {name}', { name: tillName({}, next) }), note: t(a.tills.length > 1 ? 'The others keep working' : '{name} keeps working', { name: nameOf(a.tills[0]) }) }] : []),
        ...a.tills.map((d) => ({ id: d.id, text: t('{name}, on a new device', { name: nameOf(d) }), note: t('The old device stops being a till') }))].map((d) => (
        <button class="r" role="radio" aria-checked={as === d.id} onClick={() => setAs(d.id)}><span class="grow">{d.text}<small>{d.note}</small></span><i class="pick-dot" /></button>
      ))}</div></>}
    {here !== undefined && <p class="danger" style="margin-bottom:16px">{t(!here ? 'Replaces everything here' : here === 1 ? 'Replaces everything here, with its 1 order' : 'Replaces everything here, with its {n} orders', { n: here })}</p>}
    {err && <p class="err" role="alert" style="margin:0 0 16px">{err}</p>}
    <button class="btn wide" disabled={busy || (!!a.tills.length && !as)} onClick={bring}>{t('Bring it here')}</button>
  </>
}

// The code another till shows, typed or scanned
export function JoinTill({ code, onClose }: { code?: string; onClose: () => void }) {
  const [typed, setTyped] = useState(code ?? '')
  const [err, setErr] = useState('')
  const [pass, setPass] = useState<Pass>()
  const here = useLive(async () => (await db.kv.get('shop') ? db.orders.count() : undefined))
  const busy = useRef(false)
  const input = async (v: string) => {
    if (busy.current) return
    setErr(''); setTyped(v)
    if (v.length < 6) return
    busy.current = true
    try { setPass(await joinTill(v)) } catch (e) { setTyped(''); setErr(t(e instanceof Refused && e.status === 404 ? 'That code does not work' : whyNot(e))) }
    busy.current = false
  }
  useEffect(() => { if (code) input(code) }, [])
  return (
    <Sheet label={t('Code from a till')} onClose={onClose}>
      {pass ? <Found pass={pass} here={here} as={NEW} /> : <>
        <h2 class="h">{t('Code from a till')}</h2>
        <Boxes value={typed} bad={!!err} onInput={input} />
        {err && <p class="err center-text" role="alert">{err}</p>}
      </>}
    </Sheet>
  )
}

// Nothing else can be done until the whole shop is here; closing the app in the middle only pauses it
export function Bringing({ of }: { of: number }) {
  const n = useLive(() => db.orders.count()) ?? 0
  const me = useLive(async () => (await db.link.get('me')) ?? null)
  const [slow, setSlow] = useState(false)
  useEffect(() => { setSlow(false); const id = setTimeout(() => setSlow(true), 6000); return () => clearTimeout(id) }, [me?.data])
  return <main class="mid-screen"><div class="bringing"><h1 class="h">{t('Bringing your shop here')}</h1><Progress done={n} of={of} />{slow && <p class="center-text" role="status">{t('Waiting for internet')}</p>}</div></main>
}

export const Moved = ({ onSign }: { onSign: () => void }) => (
  <main class="mid-screen"><h1 class="h">{t('This device is no longer a till')}</h1><button class="btn" onClick={onSign}>{t('Sign in')}</button></main>
)

// For a shop that is already set up somewhere else
export function Existing({ onBack, onKitchen, children }: { onBack: () => void; onKitchen: () => void; children: preact.ComponentChildren }) {
  const [signing, setSigning] = useState(false), [joining, setJoining] = useState(false)
  return (
    <div class="setup">
      <Top title={t('Your shop is already set up')} onBack={onBack} />
      <main class="body"><div class="rows ways-in">
        <button class="r" onClick={() => setSigning(true)}><Icon d={icons.mail} size={20} /><span class="grow">{t('Sign in with email')}</span><Icon d={icons.next} size={18} /></button>
        <button class="r" onClick={() => setJoining(true)}><Icon d={icons.sell} size={20} /><span class="grow">{t('Type the code from a till')}</span><Icon d={icons.next} size={18} /></button>
        <button class="r" onClick={onKitchen}><Icon d={icons.chef} size={20} /><span class="grow">{t('This is a kitchen screen')}</span><Icon d={icons.next} size={18} /></button>
        {children}
      </div></main>
      {signing && <SignIn title={t('Sign in')} onClose={() => setSigning(false)} />}
      {joining && <JoinTill onClose={() => setJoining(false)} />}
    </div>
  )
}
