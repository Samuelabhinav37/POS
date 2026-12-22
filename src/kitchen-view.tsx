import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { db, type Ticket } from './db'
import { t } from './i18n'
import { age, bringBack, finish, mood, RECENT, tickItem } from './kitchen'
import { where } from './print/receipts'
import { Icon, icons, useLive, useNow } from './ui'

// Browsers keep a page silent until it is touched once, so `on` is what can really be heard
function useSound() {
  const [want, setWant] = useState(() => localStorage.getItem('kitchenSound') !== 'off')
  const [live, setLive] = useState(false)
  const ctx = useRef<AudioContext | undefined>(undefined)
  useEffect(() => {
    const a = ctx.current = new AudioContext()
    const see = () => setLive(a.state === 'running')
    see()
    a.addEventListener('statechange', see)
    const touch = () => { a.resume().catch(() => {}) }
    addEventListener('click', touch)
    return () => { removeEventListener('click', touch); a.close() }
  }, [])
  const ring = () => {
    const a = ctx.current
    if (!want || a?.state !== 'running') return
    for (const [at, pitch] of [[0, 880], [0.18, 1175]]) {
      const o = a.createOscillator(), g = a.createGain(), from = a.currentTime + at
      o.frequency.value = pitch
      g.gain.setValueAtTime(0.4, from)
      g.gain.exponentialRampToValueAtTime(0.001, from + 0.5)
      o.connect(g).connect(a.destination)
      o.start(from)
      o.stop(from + 0.5)
    }
  }
  const on = want && live
  const toggle = () => { localStorage.setItem('kitchenSound', on ? 'off' : 'on'); setWant(!on) } // the click itself wakes the sound
  return { on, toggle, ring }
}

// A screen nobody touches must not go dark
function useAwake() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined, over = false
    const ask = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then((l) => { if (over) l.release(); else lock = l }, () => {}) }
    ask()
    document.addEventListener('visibilitychange', ask)
    return () => { over = true; document.removeEventListener('visibilitychange', ask); lock?.release() }
  }, [])
}

const news = (k: Ticket) => k.items.length + k.items.filter((i) => i.gone).length

function Card({ ticket: k, now, onDone }: { ticket: Ticket; now: number; onDone: () => void }) {
  const min = age(k, now)
  return (
    <article class="ticket" data-mood={mood(min)} aria-label={t('Order {n}', { n: k.token })}>
      <header><b class="num">{k.token}</b><span>{where(k)}</span><time class="num">{min ? t('{n} min', { n: min }) : t('Now')}</time></header>
      {k.note && <p class="ticket-note"><span>{k.note}</span>{k.noteFresh && <em>{t('New')}</em>}</p>}
      {k.items.map((i) => (
        <button key={i.id} class="dish" data-done={!!i.done} data-gone={!!i.gone} aria-pressed={!!i.done} disabled={i.gone} onClick={() => tickItem(k.id, i.id)}>
          <span class="num">{i.qty}</span>
          <span><span class="what">{i.name}</span>{i.picks.length > 0 && <small>{i.picks.map((p) => t(p)).join(', ')}</small>}</span>
          {i.gone ? <em>{t('Removed')}</em> : i.fresh && !i.done && <em>{t('New')}</em>}
        </button>
      ))}
      <button class={k.items.every((i) => i.done || i.gone) ? 'btn' : 'btn soft'} onClick={onDone}>{t('Done')}</button>
    </article>
  )
}

// Without onClose it is all this device does
export function Kitchen({ onClose, warn }: { onClose?: () => void; warn?: string }) {
  const now = useNow()
  const all = useLive(() => db.tickets.where('at').above(Date.now() - RECENT).sortBy('at'))
  const [past, setPast] = useState(false)
  const [last, setLast] = useState<Ticket>()
  const [more, setMore] = useState(0)
  const wall = useRef<HTMLDivElement>(null)
  const pressed = useRef(0)
  const { on, toggle, ring } = useSound()
  useAwake()

  const seen = useRef<Map<string, number> | undefined>(undefined)
  useEffect(() => {
    if (!all) return
    if (seen.current && all.some((k) => news(k) > (seen.current!.get(k.id) ?? -1))) ring()
    seen.current = new Map(all.map((k) => [k.id, news(k)]))
  }, [all])
  useEffect(() => {
    if (!last) return
    const id = setTimeout(() => setLast(undefined), 5000)
    return () => clearTimeout(id)
  }, [last])
  const look = () => {
    const w = wall.current
    setMore(w ? [...w.children].filter((c) => (c as HTMLElement).offsetTop - w.offsetTop > w.scrollTop + w.clientHeight - 60).length : 0)
  }
  useLayoutEffect(look)
  useEffect(() => { addEventListener('resize', look); return () => removeEventListener('resize', look) }, [])

  if (!all) return <main class="kitchen" />
  const todo = all.filter((k) => !k.doneAt), done = all.filter((k) => k.doneAt).sort((a, b) => b.doneAt! - a.doneAt!).slice(0, 50)
  const end = (k: Ticket) => {
    if (Date.now() - pressed.current < 500) return // the next ticket slides under the finger: a double tap must not finish it too
    pressed.current = Date.now()
    finish(k.id)
    setLast(k)
  }
  const back = (k: Ticket) => { bringBack(k.id); setLast(undefined); setPast(false) }
  return (
    <main class="kitchen">
      <header class="top">
        <h1 class="h">{t('Kitchen')}</h1>
        <div class="pills">
          <button class="pill" aria-pressed={!past} onClick={() => setPast(false)}>{t('To make')} <span class="num">{todo.length}</span></button>
          <button class="pill" aria-pressed={past} onClick={() => setPast(true)}>{t('Done')}</button>
        </div>
        <button class="btn sm soft" aria-pressed={on} aria-label={t('Sound')} onClick={toggle}><Icon d={icons.sound} />{t(on ? 'On' : 'Off')}</button>
        {onClose && <button class="iconbtn paper" aria-label={t('Close')} onClick={onClose}><Icon d={icons.x} /></button>}
      </header>
      {warn && <div class="stop" role="alert"><Icon d={icons.off} size={24} />{warn}</div>}
      {past ? (
        <div class="body"><div class="rows">
          {done.map((k) => (
            <div class="r" key={k.id}>
              <b class="num">{k.token}</b>
              <span class="grow">{k.items.filter((i) => !i.gone).map((i) => (i.qty > 1 ? `${i.qty} ${i.name}` : i.name)).join(', ')}<small>{where(k)}</small></span>
              <button class="btn sm soft" onClick={() => back(k)}>{t('Bring back')}</button>
            </div>
          ))}
          {!done.length && <p class="r quiet">{t('Nothing done yet')}</p>}
        </div></div>
      ) : todo.length ? (
        <div class="wall" ref={wall} onScroll={look}>{todo.map((k) => <Card key={k.id} ticket={k} now={now} onDone={() => end(k)} />)}</div>
      ) : <p class="nil">{t('No orders waiting')}</p>}
      <div class="shelf">
        {last ? <div class="undo" role="status"><span>{t('Order {n} done', { n: last.token })}</span><button onClick={() => back(last)}>{t('Undo')}</button></div>
          : more > 0 && !past && <button class="btn sm" onClick={() => wall.current!.scrollBy({ top: wall.current!.clientHeight * 0.8, behavior: 'smooth' })}>{t('{n} more', { n: more })}</button>}
      </div>
    </main>
  )
}
