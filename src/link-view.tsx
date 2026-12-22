import { useEffect, useRef, useState } from 'preact/hooks'
import { renderSVG } from 'uqr'
import { db } from './db'
import { t } from './i18n'
import { Kitchen } from './kitchen-view'
import { forget, isOff, join, newCode, Refused, removeDevice, screensOf, tillsOf } from './link'
import { Field } from './setup'
import { SignIn } from './sign-view'
import { tillName } from './till'
import type { Device } from '../shared/ticket'
import { Icon, icons, Sheet, Top, useApp, useKeys, useLive, useNow, useOnline } from './ui'

const useMe = () => useLive(async () => (await db.link.get('me')) ?? null)
const nameOf = (i: number) => (i ? t('Kitchen screen {n}', { n: i + 1 }) : t('Kitchen screen'))

// ---- on the till

// `till` = for another till, which gets the whole shop; else for a kitchen screen
function AddDevice({ till = false }) {
  const { setSheet, toast, shop } = useApp()
  const title = t(till ? 'Add a till' : 'Add a kitchen screen')
  const [code, setCode] = useState<{ code: string; end: number }>()
  const [err, setErr] = useState('')
  const me = useMe(), now = useNow(1000)
  const before = useRef<string[] | undefined>(undefined)
  const get = () => { setErr(''); setCode(undefined); newCode(till).then((c) => setCode({ code: c.code, end: Date.now() + c.ms }), (e) => setErr(t(e instanceof Refused && e.status === 429 ? 'Too many tries, wait 10 minutes' : 'No connection'))) }
  useEffect(get, [])
  useEffect(() => { if (code && now > code.end) get() }, [now]) // still open after ten minutes: the next code
  useEffect(() => {
    if (me === undefined) return
    const list = till ? tillsOf(me) : screensOf(me), fresh = list.find((d) => before.current && !before.current.includes(d.id))
    if (fresh) { setSheet(undefined); toast(till ? t('{name} connected', { name: tillName(shop, fresh.name!) }) : t('Kitchen screen connected')) }
    before.current = list.map((d) => d.id)
  }, [me])
  return (
    <Sheet label={title} onClose={() => setSheet(undefined)}>
      <h2 class="h">{title}</h2>
      {err ? <><p class="err center-text" role="alert">{err}</p><button class="btn wide" onClick={get}>{t('Try again')}</button></>
        : <div class="pair" aria-busy={!code}>
          <div class="qr" role="img" aria-label={t('Code to scan')} dangerouslySetInnerHTML={{ __html: code ? renderSVG(`${location.origin}/?${till ? 'till' : 'kitchen'}=${code.code}`, { border: 1 }) : '' }} />
          <p>{t(till ? 'Scan with the new device' : 'Scan with the tablet')}</p>
          <p class="quiet">{t('Or open {site} and type', { site: location.host })}</p>
          <b class="code num">{code ? `${code.code.slice(0, 3)} ${code.code.slice(3)}` : '\u00a0'}</b>
          <p class="quiet">{code ? t('{n} min left', { n: Math.max(1, Math.round((code.end - now) / 60_000)) }) : '\u00a0'}</p>
        </div>}
    </Sheet>
  )
}

function TillSheet({ d, own }: { d: Device; own: boolean }) {
  const { shop, setShop, setSheet, toast } = useApp()
  const letter = d.name!, name = tillName(shop, letter)
  const [typed, setTyped] = useState(name)
  const [err, setErr] = useState('')
  const me = useMe(), on = own || (!!me?.on && !!tillsOf(me).find((x) => x.id === d.id)?.on)
  const close = () => setSheet(undefined)
  const save = () => { setShop((s) => ({ tills: { ...s.tills, [letter]: typed.trim() } })); close() } // an empty name goes back to the letter
  const remove = () => { setErr(''); removeDevice(d.id).then(() => { close(); toast(t('{name} removed', { name })) }, () => setErr(t('No connection'))) }
  return (
    <Sheet label={name} onClose={close}>
      <form onSubmit={(e) => { e.preventDefault(); save() }}>
        <h2 class="h">{name}</h2>
        <div class="on-page" style="margin:16px 0"><Field label={t('Name')} value={typed} onInput={setTyped} maxLength={20} /></div>
        <div class="rows on-page" style="margin-bottom:16px">
          <div class="r"><span>{t('Order numbers')}</span><span class="num">{[1, 2, 3].map((n) => (letter === 'A' ? n : letter + n)).join(', ')}</span></div>
          {!own && <div class="r"><span>{t('Now')}</span>{on ? <span>{t('Connected')}</span> : <span class="danger">{t('Offline')}</span>}</div>}
        </div>
        {err && <p class="err" role="alert" style="margin:0 0 16px">{err}</p>}
        <button class="btn wide">{t('Save')}</button>
      </form>
      {!own && <button class="textbtn danger" onClick={remove}>{t('Remove this till')}</button>}
    </Sheet>
  )
}

export function DevicesPane() {
  const { setSheet, toast, shop } = useApp()
  const me = useMe(), online = useOnline()
  const [err, setErr] = useState('')
  const remove = (id: string, name: string) => { setErr(''); removeDevice(id).then(() => toast(t('{name} removed', { name })), () => setErr(t('No connection'))) }
  const tills = me?.email ? tillsOf(me) : [], kitchen = shop.kitchen || screensOf(me).length > 0
  const addTill = () => setSheet(me?.email ? <AddDevice till /> : <SignIn title={t('Add a till')} onClose={() => setSheet(undefined)} onUp={() => setSheet(<AddDevice till />)} />)
  return <>
    <div class="rows">
      {!tills.length && <div class="r dev"><Icon d={icons.sell} size={20} /><span class="grow">{t('This till')}</span></div>}
      {tills.map((d) => { const own = d.name === me!.till; return (
        <button class="r dev" key={d.id} onClick={() => setSheet(<TillSheet d={d} own={own} />)}>
          <Icon d={icons.sell} size={20} /><span class="grow">{tillName(shop, d.name!)}{own && <small>{t('This device')}</small>}</span>
          {!own && (me!.on && d.on ? <span class="tag">{t('Connected')}</span> : <span class="danger">{t('Offline')}</span>)}
          <Icon d={icons.next} size={18} />
        </button>
      ) })}
      {screensOf(me).map((d, i) => (
        <div class="r dev" key={d.id}>
          <Icon d={icons.chef} size={20} /><span class="grow">{nameOf(i)}</span>
          {me!.on && d.on ? <span class="tag">{t('Connected')}</span> : <span class="danger">{t('Offline')}</span>}
          <button class="iconbtn quiet" aria-label={`${t('Remove')} ${nameOf(i)}`} disabled={!online} onClick={() => remove(d.id, nameOf(i))}><Icon d={icons.x} size={18} /></button>
        </div>
      ))}
    </div>
    {err && <p class="err" role="alert">{err}</p>}
    <button class="btn wide" disabled={!online} onClick={addTill}><Icon d={icons.plus} size={20} />{t('Add a till')}</button>
    {kitchen && <button class="btn wide soft" disabled={!online} onClick={() => setSheet(<AddDevice />)}><Icon d={icons.plus} size={20} />{t('Add a kitchen screen')}</button>}
    {!online && <p class="quiet center-text">{t('Needs internet')}</p>}
  </>
}

// ---- on the tablet

// `own` = this device already has a shop on it, which must not turn into somebody's kitchen screen
export function Join({ code, own, onBack }: { code?: string; own: boolean; onBack: () => void }) {
  const [typed, setTyped] = useState(code ?? '')
  const [err, setErr] = useState('')
  const now = useRef(typed) // two taps can land before the next render
  const busy = useRef(false)
  const go = async () => {
    busy.current = true
    try { await join(now.current) } catch (e) {
      const why = e instanceof Refused ? e.status : 0
      setErr(t(why === 404 ? 'That code does not work' : why === 429 ? 'Too many tries, wait 10 minutes' : why === 409 ? 'This shop has too many screens' : 'No connection'))
    }
    busy.current = false
  }
  const press = (k: string) => {
    if (busy.current || own) return
    const v = err ? '' : now.current
    setErr('')
    setTyped(now.current = k === 'del' ? v.slice(0, -1) : (v + k).slice(0, 6))
    if (now.current.length === 6) go()
  }
  useEffect(() => { if (code && !own) go() }, [])
  useKeys((e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('del') })
  if (own) return (
    <main class="mid-screen"><h1 class="h">{t('This device is a till')}</h1><button class="btn" onClick={onBack}>{t('Go back')}</button></main>
  )
  return (
    <div class="setup">
      <Top title={t('Code from the till')} onBack={onBack} />
      <main class="body">
        <div class="boxes num" data-bad={!!err} role="img" aria-label={t('{n} of 6 typed', { n: typed.length })}>{[0, 1, 2, 3, 4, 5].map((i) => <i data-now={!err && i === typed.length}>{typed[i] ?? ''}</i>)}</div>
        {err && <p class="err center-text" role="alert">{err}</p>}
        <div class="pad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k) => (k ? <button aria-label={k === 'del' ? t('Delete') : k} onClick={() => press(k)}>{k === 'del' ? <Icon d={icons.del} size={24} /> : k}</button> : <span />))}
        </div>
      </main>
    </div>
  )
}

export const Removed = ({ onAgain }: { onAgain: () => void }) => (
  <main class="mid-screen"><h1 class="h">{t('Removed by the till')}</h1><button class="btn" onClick={() => { onAgain(); forget() }}>{t('Connect again')}</button></main>
)

// `update` = a new version is ready. Nobody taps Update on a wall, so it is put in while there is nothing to make.
export function KitchenTablet({ update }: { update?: () => void }) {
  const me = useMe(), now = useNow(1000)
  const todo = useLive(() => db.tickets.filter((k) => !k.doneAt).count())
  useEffect(() => { if (update && todo === 0) update() }, [!!update, todo])
  return <Kitchen warn={!isOff(me, now) ? '' : t(me!.on ? 'Till is offline, new orders are not coming in' : 'No internet, new orders are not coming in')} />
}
