import { useEffect, useRef, useState } from 'preact/hooks'
import { db, type Shop, type Staff } from './db'
import { t } from './i18n'
import { cleanRecovery, isOwner, matches, newRecovery, noteTry, peopleOf, putPerson, scramble, usesPins, waitLeft, withPin, type Person } from './people'
import { Field } from './setup'
import { EmailCode } from './sign-view'
import { Face, Icon, icons, Sheet, useApp, useKeys, useLive } from './ui'

// Four digits, checked by themselves. `check` says what is wrong, or nothing. `tries` = whose wrong tries are counted.
export function Pin({ title, check, tries }: { title: string; check: (pin: string) => Promise<string>; tries?: string }) {
  const [typed, setTyped] = useState('')
  const [bad, setBad] = useState('')
  const [left, setLeft] = useState(() => (tries ? waitLeft(tries) : 0))
  const now = useRef({ typed: '', bad: false, busy: false, gone: false })
  const timer = useRef(0)
  useEffect(() => () => { now.current.gone = true; clearTimeout(timer.current) }, [])
  useEffect(() => {
    if (!left) return
    const id = setTimeout(() => { const l = waitLeft(tries!); setLeft(l); if (!l) { setBad(''); setTyped(now.current.typed = '') } }, 250)
    return () => clearTimeout(id)
  }, [left])
  const submit = async () => {
    const s = now.current
    if (s.typed.length !== 4) { setTyped(s.typed = ''); return } // a barcode scanned by mistake, not a PIN
    s.busy = true
    const wrong = await check(s.typed)
    if (tries) noteTry(tries, !wrong)
    s.busy = false
    if (s.gone) return
    s.bad = !!wrong
    if (!wrong) s.typed = ''
    setTyped(s.typed); setBad(wrong)
    if (tries) setLeft(waitLeft(tries))
  }
  const press = (k: string) => {
    const s = now.current
    if (s.busy || left) return
    if (s.bad) { s.typed = ''; s.bad = false; setBad('') }
    s.typed = k === '⌫' ? s.typed.slice(0, -1) : s.typed + k
    setTyped(s.typed)
    clearTimeout(timer.current)
    if (s.typed.length >= 4) timer.current = window.setTimeout(submit, 120)
  }
  useKeys((e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (/^\d$/.test(e.key)) press(e.key)
    else if (e.key === 'Backspace') press('⌫')
  })
  const err = left ? t('Wait {n} seconds', { n: Math.ceil(left / 1000) }) : bad
  return (
    <div class="pin">
      <h2 class="h">{title}</h2>
      <div class="dots" data-bad={!!err} role="img" aria-label={t('{n} of 4 typed', { n: Math.min(4, typed.length) })}>{[0, 1, 2, 3].map((i) => <i data-on={i < typed.length} data-now={!err && i === typed.length} />)}</div>
      {err && <p class="err" role="alert">{err}</p>}
      <div class="pad">{['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k) => (k
        ? <button type="button" disabled={!!left} aria-label={k === '⌫' ? t('Delete') : k} onClick={() => press(k)}>{k === '⌫' ? <Icon d={icons.del} size={24} /> : k}</button>
        : <span />))}</div>
    </div>
  )
}

// The owner types their PIN where it is needed, and the work goes on
export function Approve({ title, people, onOk, onClose }: { title: string; people: Person[]; onOk: (id: string) => void; onClose: () => void }) {
  return (
    <Sheet onClose={onClose} label={title}>
      <Pin title={title} tries="owner" check={async (pin) => {
        const o = await withPin(people.filter(isOwner), pin)
        if (o) onOk(o.id)
        return o ? '' : t('Wrong PIN')
      }} />
    </Sheet>
  )
}

export const Recovery = ({ code, onDone }: { code: string; onDone: () => void }) => <>
  <h2 class="h">{t('Write this down')}</h2>
  <div class="slip num" data-code={code}>{code.slice(0, 4)} {code.slice(4)}</div>
  <p class="center-text">{t('It opens the till if you forget your PIN')}</p>
  <button class="btn wide" onClick={onDone}>{t('I wrote it down')}</button>
</>

type SetShop = (p: (s: Shop) => Partial<Shop>) => Promise<void>
const taken = async (shop: Shop, id: string, pin: string) => ((await withPin(peopleOf(shop).filter((p) => p.id !== id), pin)) ? t('Choose another PIN') : '')
const renew = async (setShop: SetShop) => {
  const code = newRecovery(), recovery = await scramble(code)
  await setShop(() => ({ recovery }))
  return code
}

// Nothing of the shop is on this screen, or behind it
export function Lock({ shop, setShop, onIn }: { shop: Shop; setShop: SetShop; onIn: (id: string) => void }) {
  const people = peopleOf(shop).filter((p) => p.pin)
  const [who, setWho] = useState<Person>()
  const [step, setStep] = useState<'pin' | 'code' | 'mail' | 'new' | 'show'>('pin')
  const link = useLive(async () => (await db.link.get('me')) ?? null)
  const [text, setText] = useState('')
  const [err, setErr] = useState('')
  const [code, setCode] = useState('')
  const back = () => { setWho(undefined); setStep('pin'); setText(''); setErr('') }
  const tryCode = async () => {
    const wait = waitLeft('code')
    if (wait) return setErr(t('Wait {n} seconds', { n: Math.ceil(wait / 1000) }))
    const ok = await matches(cleanRecovery(text), shop.recovery)
    noteTry('code', ok)
    if (ok) setStep('new'); else setErr(t('That is not the code'))
  }
  if (!who) return (
    <main class="lock">
      <h1 class="h">{t('Who is selling?')}</h1>
      <div class="faces">{people.map((p) => <button onClick={() => setWho(p)}><Face name={p.name} /><span class="clip">{p.name}</span></button>)}</div>
    </main>
  )
  return (
    <main class="lock">
      {step === 'pin' && <Pin key={who.id} title={who.name} tries={who.id} check={async (pin) => {
        const ok = await matches(pin, who.pin)
        if (ok) onIn(who.id)
        return ok ? '' : t('Wrong PIN')
      }} />}
      {step === 'code' && <form class="pin" onSubmit={(e) => { e.preventDefault(); tryCode() }}>
        <h2 class="h">{t('Recovery code')}</h2>
        <Field focus label={t('Recovery code')} placeholder="" value={text} onInput={(v) => { setText(v); setErr('') }} />
        {err && <p class="err" role="alert">{err}</p>}
        <button class="btn wide" disabled={cleanRecovery(text).length !== 8}>{t('Continue')}</button>
        {link?.email && <button type="button" class="textbtn" onClick={() => { setErr(''); setStep('mail') }}>{t('Email me a code instead')}</button>}
      </form>}
      {step === 'mail' && <div class="pin"><EmailCode email={link!.email!} onPass={async (p) => { if (p.shop !== link!.shop) throw new Error('another shop'); setStep('new') }} /></div>}
      {step === 'new' && <Pin title={t('New PIN for {name}', { name: who.name })} check={async (pin) => {
        const wrong = await taken(shop, who.id, pin)
        if (wrong) return wrong
        const kept = await scramble(pin)
        setCode(await renew(setShop)) // the old code has been out of its drawer
        await setShop((s) => ({ staff: putPerson(s, { id: who.id, pin: kept }) }))
        noteTry(who.id, true)
        setStep('show')
        return ''
      }} />}
      {step === 'show' ? <div class="pin"><Recovery code={code} onDone={() => onIn(who.id)} /></div> : <div class="lock-foot">
        <button class="textbtn" onClick={back}>{t('Someone else')}</button>
        {step === 'pin' && isOwner(who) && shop.recovery && <button class="textbtn quiet" onClick={() => setStep('code')}>{t('Forgot PIN')}</button>}
      </div>}
    </main>
  )
}

// Name, PIN, and for the first pair of people also the owner's own PIN and the recovery code
export function PersonSheet({ person, onClose }: { person?: Person; onClose: () => void }) {
  const { shop, setShop, me, enter, toast } = useApp()
  const [who, setWho] = useState<Staff & { role: 'owner' | 'staff' }>(() => person ?? { id: crypto.randomUUID(), name: '', role: 'staff' })
  const [step, setStep] = useState<'name' | 'pin' | 'self' | 'code'>(!person ? 'name' : person.name === 'Me' ? 'self' : 'pin') // Me = the stand-in from before there were people
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const own = person?.id !== who.id && step !== 'name' && peopleOf(shop).some((p) => p.id === who.id && isOwner(p))
  const save = async (pin?: string) => {
    if (pin) { const wrong = await taken(shop, who.id, pin); if (wrong) return wrong }
    const was = peopleOf(shop).find((x) => x.id === who.id), kept = pin && { pin: await scramble(pin) }
    const p: Partial<Staff> & { id: string } = was ? { id: who.id, ...(was.name === 'Me' && { name: who.name }), ...kept } : { ...who, ...kept }
    const after = peopleOf({ staff: putPerson(shop, p) })
    const boss = after.find((x) => isOwner(x) && x.pin)
    if (!me && usesPins(after)) enter((after.find((x) => x.id === who.id && isOwner(x)) ?? boss)!.id) // first, or the till would lock in the middle of this
    await setShop((s) => ({ staff: putPerson(s, p) }))
    const next = pin && !usesPins(after) && after.find((x) => isOwner(x) && !x.pin && x.id !== who.id)
    if (next) { setWho(next); setName(''); setStep(next.name === 'Me' ? 'self' : 'pin') }
    else if (pin && isOwner(after.find((x) => x.id === who.id)!) && !shop.recovery) { setCode(await renew(setShop)); setStep('code') }
    else { onClose(); if (!person && !own) toast(t('{name} added', { name: who.name })) }
    return ''
  }
  const named = () => { const n = name.trim(); if (n) { setWho({ ...who, name: n }); setStep('pin') } }
  return (
    <Sheet onClose={onClose} label={t(step === 'code' ? 'Recovery code' : step === 'pin' ? 'PIN' : 'Person')}>
      {(step === 'name' || step === 'self') && <form onSubmit={(e) => { e.preventDefault(); named() }}>
        <h2 class="h">{t(step === 'self' ? 'Your name' : 'Add person')}</h2>
        <div class="on-page" style="margin:16px 0 10px"><Field focus label={t('Name')} value={name} onInput={setName} /></div>
        {step === 'name' && <Roles value={who.role} onPick={(role) => setWho({ ...who, role })} />}
        <button class="btn wide" style="margin-top:16px" disabled={!name.trim()}>{t('Continue')}</button>
      </form>}
      {step === 'pin' && <>
        <Pin key={who.id} title={own ? t('Now your own PIN') : t('PIN for {name}', { name: who.name })} check={save} />
        {!person && !own && shop.kind === 'salon' && <button class="textbtn" onClick={() => save()}>{t('Only in the calendar')}</button>}
      </>}
      {step === 'code' && <Recovery code={code} onDone={onClose} />}
    </Sheet>
  )
}
export const Roles = ({ value, onPick, off }: { value: 'owner' | 'staff'; onPick: (r: 'owner' | 'staff') => void; off?: boolean }) => (
  <div class="choose" role="group" aria-label={t('Can do')}>{(['staff', 'owner'] as const).map((r) => <button type="button" aria-pressed={value === r} disabled={off && value !== r} onClick={() => onPick(r)}>{t(r === 'owner' ? 'Owner' : 'Staff')}</button>)}</div>
)
export const NewRecovery = ({ onClose }: { onClose: () => void }) => {
  const { setShop } = useApp()
  const [code, setCode] = useState('')
  useEffect(() => { renew(setShop).then(setCode) }, [])
  return <Sheet onClose={onClose} label={t('Recovery code')}>{code && <Recovery code={code} onDone={onClose} />}</Sheet>
}

// Who is at the till; a tap locks it. In the sidebar, and on a phone at the top of the first screen
export function LockBtn({ side }: { side?: boolean }) {
  const { me, lock } = useApp()
  if (!me) return null
  const label = t('Lock, {name} is selling', { name: me.name })
  return side
    ? <button class="me" aria-label={label} onClick={lock}><Face name={me.name} /><span class="clip">{me.name}</span><Icon d={icons.lock} size={20} /></button>
    : <button class="iconbtn phone-only locker" aria-label={label} onClick={lock}><Face name={me.name} /><i><Icon d={icons.lock} size={14} /></i></button>
}
