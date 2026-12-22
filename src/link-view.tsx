import { useEffect, useRef, useState } from 'preact/hooks'
import { renderSVG } from 'uqr'
import { db } from './db'
import { t } from './i18n'
import { Kitchen } from './kitchen-view'
import { forget, isOff, join, newCode, Refused, removeDevice, screensOf } from './link'
import { Icon, icons, Sheet, Top, useApp, useKeys, useLive, useNow, useOnline } from './ui'

const useMe = () => useLive(async () => (await db.link.get('me')) ?? null)
const nameOf = (i: number) => (i ? t('Kitchen screen {n}', { n: i + 1 }) : t('Kitchen screen'))

// ---- on the till

function AddScreen() {
  const { setSheet, toast } = useApp()
  const [code, setCode] = useState<{ code: string; end: number }>()
  const [err, setErr] = useState('')
  const me = useMe(), now = useNow(1000)
  const before = useRef<string[] | undefined>(undefined)
  const get = () => { setErr(''); setCode(undefined); newCode().then((c) => setCode({ code: c.code, end: Date.now() + c.ms }), (e) => setErr(t(e instanceof Refused && e.status === 429 ? 'Too many tries, wait 10 minutes' : 'No connection'))) }
  useEffect(get, [])
  useEffect(() => { if (code && now > code.end) get() }, [now]) // still open after ten minutes: the next code
  useEffect(() => {
    if (me === undefined) return
    const ids = screensOf(me).map((d) => d.id)
    if (before.current && ids.some((id) => !before.current!.includes(id))) { setSheet(undefined); toast(t('Kitchen screen connected')) }
    before.current = ids
  }, [me])
  return (
    <Sheet label={t('Add a kitchen screen')} onClose={() => setSheet(undefined)}>
      <h2 class="h">{t('Add a kitchen screen')}</h2>
      {err ? <><p class="err center-text" role="alert">{err}</p><button class="btn wide" onClick={get}>{t('Try again')}</button></>
        : <div class="pair" aria-busy={!code}>
          <div class="qr" role="img" aria-label={t('Code to scan')} dangerouslySetInnerHTML={{ __html: code ? renderSVG(`${location.origin}/?kitchen=${code.code}`, { border: 1 }) : '' }} />
          <p>{t('Scan with the tablet')}</p>
          <p class="quiet">{t('Or open {site} and type', { site: location.host })}</p>
          <b class="code num">{code ? `${code.code.slice(0, 3)} ${code.code.slice(3)}` : '\u00a0'}</b>
          <p class="quiet">{code ? t('{n} min left', { n: Math.max(1, Math.round((code.end - now) / 60_000)) }) : '\u00a0'}</p>
        </div>}
    </Sheet>
  )
}

export function DevicesPane() {
  const { setSheet, toast } = useApp()
  const me = useMe(), online = useOnline()
  const [err, setErr] = useState('')
  const remove = (id: string, name: string) => { setErr(''); removeDevice(id).then(() => toast(t('{name} removed', { name })), () => setErr(t('No connection'))) }
  return <>
    <div class="rows">
      <div class="r dev"><Icon d={icons.sell} size={20} /><span class="grow">{t('This till')}</span></div>
      {screensOf(me).map((d, i) => (
        <div class="r dev" key={d.id}>
          <Icon d={icons.chef} size={20} /><span class="grow">{nameOf(i)}</span>
          {me!.on && d.on ? <span class="tag">{t('Connected')}</span> : <span class="danger">{t('Offline')}</span>}
          <button class="iconbtn quiet" aria-label={`${t('Remove')} ${nameOf(i)}`} disabled={!online} onClick={() => remove(d.id, nameOf(i))}><Icon d={icons.x} size={18} /></button>
        </div>
      ))}
    </div>
    {err && <p class="err" role="alert">{err}</p>}
    <button class="btn wide" disabled={!online} onClick={() => setSheet(<AddScreen />)}><Icon d={icons.plus} size={20} />{t('Add a kitchen screen')}</button>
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
