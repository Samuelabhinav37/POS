import { createContext, type ComponentChildren } from 'preact'
import { useContext, useEffect, useLayoutEffect, useErrorBoundary, useRef, useState } from 'preact/hooks'
import { liveQuery } from 'dexie'
import { db, type Item, type Order, type OrderLine, type Shop } from './db'
import { report } from './faults'
import type { Device } from '../shared/ticket'
import { dayOf, nextToken, type Draft } from './orders'
import { mine, noOf } from './till'
import type { Person } from './people'
import type { Row } from './print/receipts'
import { t } from './i18n'

export type Part = { amount: number; guest?: number; rest?: true } // one payment of a split bill; rest = with a gift card, without splitting
// Everything except 'tabs' opens over the tabs: the whole screen on a phone, a box on anything larger
export type Screen =
  | { name: 'tabs' }
  | { name: 'review' }
  | { name: 'qr'; part?: Part }
  | { name: 'cash'; at?: number; part?: Part }
  | { name: 'split'; order?: Order } // order = all paid, only the receipts are left
  | { name: 'printFail'; jobs: Row[][]; then: Screen; billNo?: string }
  | { name: 'bill'; order: Order }
  | { name: 'refund'; order: Order }
  | { name: 'list' }
  | { name: 'close' }
  | { name: 'item'; item?: Item; title?: string } // title = first guess at the name of a new item
  | { name: 'add' }
  | { name: 'scan'; code?: string }
  | { name: 'customer'; id: string }
  | { name: 'gift'; order: Order; then: Screen }
export type Tab = 'Sell' | 'Orders' | 'Today' | 'Menu' | 'Settings'
export type Section = 'shop' | 'pay' | 'coupons' | 'print' | 'devices' | 'tables' | 'people' | 'backup' | 'look'
export type OptionsFor = { item: Item; line?: OrderLine } // line = change the options of a line already on the order

export type Ctx = {
  shop: Shop
  setShop: (p: Partial<Shop> | ((s: Shop) => Partial<Shop>)) => Promise<void> // only what changes
  draft: Draft
  setDraft: (d: Draft | ((d: Draft) => Draft)) => void
  tab: Tab
  setTab: (t: Tab) => void
  section?: Section // the open part of Settings
  setSection: (s?: Section) => void
  layout: boolean // the tables are being moved around
  setLayout: (on: boolean) => void
  floor: number // the one on screen, -1 = all of them
  setFloor: (n: number) => void
  group: string | null
  setGroup: (g: string | null) => void
  go: (s: Screen) => void
  printJobs: (jobs: Row[][], then: Screen, billNo?: string) => Promise<void>
  covered: boolean // something is open over the tabs
  setSheet: (s: ComponentChildren) => void // a small box over everything; undefined closes it
  last?: Order // just paid: its change stays on screen until the next item
  setLast: (o?: Order) => void
  setOptions: (o: OptionsFor | undefined) => void
  scanned: (raw: string) => void // a barcode from any scanner, the camera or typed in
  toast: (text: string, undo?: () => void) => void
  openKitchen: () => void
  moving?: Order // picked up from its table, waiting for the next one
  setMoving: (o?: Order) => void
  tills: Device[] // all of them, this one too; empty in a shop with one
  me?: Person // who is at the till; nobody in a shop without PINs, where everything is open
  may: (t: Tab) => boolean // an owner, or an owner let them in until they leave it
  pass?: { at: Tab; by: string }
  approve: (title: string, run: (ok?: string) => void) => void // an owner's PIN first, unless one is at the till
  letIn: (t: Tab, title: string) => void
  enter: (id: string) => void
  lock: () => void
}
export const AppCtx = createContext<Ctx>(null!)
export const useApp = () => useContext(AppCtx)

// Re-runs the query whenever the tables it reads change
export function useLive<T>(query: () => Promise<T>, deps: unknown[] = []): T | undefined {
  const [value, setValue] = useState<T>()
  useEffect(() => {
    const sub = liveQuery(query).subscribe({ next: setValue, error: report })
    return () => sub.unsubscribe()
  }, deps)
  return value
}

// The time, again every few seconds
export function useNow(every = 5000) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), every); return () => clearInterval(id) }, [])
  return now
}

export function useOnline() {
  const [on, setOn] = useState(navigator.onLine)
  useEffect(() => {
    const up = () => setOn(true), down = () => setOn(false)
    addEventListener('online', up); addEventListener('offline', down)
    return () => { removeEventListener('online', up); removeEventListener('offline', down) }
  }, [])
  return on
}

export function useKeys(onKey: (e: KeyboardEvent) => void) {
  useLayoutEffect(() => { // not useEffect: keys typed right after a screen opens must count
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  })
}

// Room for the order beside the items; matches the 1080px step in styles.css
const wide = matchMedia('(min-width:1080px)'), phone = matchMedia('(max-width:759px)')
function useMedia(m: MediaQueryList) {
  const [on, setOn] = useState(m.matches)
  useEffect(() => {
    const change = () => setOn(m.matches)
    m.addEventListener('change', change)
    return () => m.removeEventListener('change', change)
  }, [])
  return on
}
export const useWide = () => useMedia(wide)
export const usePhone = () => useMedia(phone)

// Number of the order on screen: its own once saved, otherwise the next one today
export function useToken(draft: Draft): string | undefined {
  return useLive(async () => {
    const o = draft.id ? await db.orders.get(draft.id) : { till: mine(), token: await nextToken(dayOf()) }
    return o && noOf(o)
  }, [draft.id])
}

export const Icon = ({ d, size = 22 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={d} /></svg>
)
export const icons = {
  card: 'M3 6h18v12H3zM3 10h18M7 14.5h3',
  reader: 'M7 3h10v18H7zM10 6.5h4M10 17.5h4',
  noWifi: 'M4 9.5a12 12 0 0 1 16 0M7 13a7.5 7.5 0 0 1 10 0M10 16.4a3 3 0 0 1 4 0M12 19.5h.01M4 4l16 16',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  sell: 'M4 7h16l-1.5 11a2 2 0 0 1-2 1.7H7.5a2 2 0 0 1-2-1.7zM9 7a3 3 0 0 1 6 0',
  orders: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  today: 'M5 20V11M12 20V5M19 20v-6',
  menu: 'M5 6h14M5 12h14M5 18h9',
  print: 'M7 9V4h10v5M7 17H5v-6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6h-2M7 14h10v6H7z',
  send: 'M4 20l1.3-4A8 8 0 1 1 8 18.7z',
  chef: 'M7 14a4 4 0 1 1 2-7.5 4 4 0 0 1 6 0A4 4 0 1 1 17 14v5H7zM7 16h10',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2',
  cash: 'M3 6h18v12H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5',
  off: 'M2 8.5a15 15 0 0 1 20 0M5.5 12a10 10 0 0 1 13 0M9 15.5a5 5 0 0 1 6 0M4 4l16 16',
  cloud: 'M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  bt: 'M7 7l10 10-5 4V3l5 4L7 17',
  saved: 'M6 4h12v16l-6-4-6 4z',
  search: 'M17.5 11a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0zM20 20l-4.4-4.4',
  gift: 'M4 9h16v4H4zM6 13v7h12v-7M12 9v11M12 9C9 9 7.5 7.8 7.5 6.3 7.5 5 9.6 4.3 10.7 5.6 11.4 6.4 12 9 12 9s.6-2.6 1.3-3.4C14.4 4.3 16.5 5 16.5 6.3 16.5 7.8 15 9 12 9',
  tag: 'M4 4h8l8 8-8 8-8-8zM8 8h.01',
  undo: 'M9 7L4 12l5 5M4 12h10a4.5 4.5 0 0 1 0 9h-2', redo: 'M15 7l5 5-5 5M20 12H10a4.5 4.5 0 0 0 0 9h2', bin: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  tables: 'M4 9h16M6 9v10M18 9v10M4 5h16v4H4z',
  calendar: 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4',
  look: 'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM12 4v16M12 8h6M12 12h8M12 16h6',
  scan: 'M4 8V5h4M20 8V5h-4M4 16v3h4M20 16v3h-4M8 9v6M11 9v6M13.5 9v6M16 9v6',
  dev: 'M4 5h16v11H4zM9 20h6M12 16v4',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  people: 'M15.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0zM5 20a7 7 0 0 1 14 0',
  sound: 'M5 9v6h4l5 4V5L9 9zM17 9a4 4 0 0 1 0 6',
  x: 'M6 6l12 12M18 6L6 18',
  box: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
  minus: 'M5 12h14',
  plus: 'M12 5v14M5 12h14',
  more: 'M6 12h.01M12 12h.01M18 12h.01',
  del: 'M9 6h11v12H9l-6-6zM12 9.5l5 5M17 9.5l-5 5',
  cafe: 'M5 8h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17',
  restaurant: 'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
  shop: 'M6 8h12l-1 12H7zM9 8V6a3 3 0 0 1 6 0v2',
  salon: 'M8.5 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM8.5 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM8 8.5L20 18M8 15.5L20 6',
}

export const Face = ({ name }: { name: string }) => <span class="av" aria-hidden="true">{name.trim()[0]}</span>
export const Kbd = ({ children }: { children: string }) => <span class="kbd" aria-hidden="true">{children}</span>

// One step back. In a box on a bigger screen it is an X in the corner. Clicks outside and the browser's Back press it too.
export const BackBtn = ({ onClick }: { onClick: () => void }) => (
  <button class="iconbtn back" data-back aria-label={t('Back')} onClick={onClick}><Icon d={icons.back} size={24} /><Icon d={icons.x} size={24} /></button>
)
export const pressBack = () => [...document.querySelectorAll<HTMLElement>('[data-back]')].filter((b) => b.closest('.over, .sheet')).pop()?.click()

// A window that breaks still has a way out. whole = there is nothing behind it to go back to
export function Safe({ children, onBack, whole }: { children: ComponentChildren; onBack: () => void; whole?: boolean }) {
  const [err] = useErrorBoundary(report)
  if (!err) return <>{children}</>
  if (whole) return <main class="mid-screen"><h1 class="h">{t('Something went wrong')}</h1><button class="btn" data-focus onClick={onBack}>{t('Reload')}</button></main>
  return (
    <div class="screen">
      <main class="body middle center-text"><h1 class="h">{t('This did not open')}</h1></main>
      <div class="foot"><button class="btn wide" data-back data-focus onClick={onBack}>{t('Go back')}</button></div>
    </div>
  )
}

export function Top({ title, onBack, right }: { title?: string; onBack?: () => void; right?: ComponentChildren }) {
  useKeys((e) => { if (e.key === 'Escape' && onBack && !document.querySelector('.sheet')) onBack() })
  return (
    <header class="top">
      {onBack && <BackBtn onClick={onBack} />}
      <h1 class="h">{title}</h1>
      {right}
    </header>
  )
}

// Types a dollar amount: "28.35". Works from a keyboard too.
export function Keypad({ value, onChange, onEnter }: { value: string; onChange: (v: string) => void; onEnter: () => void }) {
  const now = useRef(value) // fast typing can land two keys before the next render
  now.current = value
  const press = (k: string) => {
    const v = now.current
    const next = k === '⌫' ? v.slice(0, -1) : k === '.' ? (v || '0') + k : (v === '0' ? '' : v) + k
    if (/^(\d{1,5}(\.\d{0,2})?)?$/.test(next)) onChange(now.current = next)
  }
  const run = useRef({ digits: 0, at: 0 })
  useKeys((e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const el = e.target as HTMLElement
    // Eight digits on end are a barcode from a slow scanner, never money: drop them and the Enter that follows
    const r = run.current
    if (e.timeStamp - r.at > 500 || e.key === '.') r.digits = 0
    r.at = e.timeStamp
    if (/^\d$/.test(e.key)) r.digits++
    if (r.digits >= 8) { e.preventDefault(); onChange(now.current = ''); return }
    if (/^[\d.]$/.test(e.key)) press(e.key)
    else if (e.key === 'Backspace') press('⌫')
    else if (e.key === 'Enter' && !e.repeat && (!el.closest('button') || el.closest('.pad'))) { e.preventDefault(); onEnter() }
  })
  return (
    <div class="pad">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'].map((k) => (
        <button aria-label={k === '⌫' ? 'Delete' : k === '.' ? 'Point' : k} onClick={() => press(k)}>{k === '⌫' ? <Icon d={icons.del} size={24} /> : k}</button>
      ))}
    </div>
  )
}

// Move focus into whatever just opened, so keys and screen readers follow
function useFocusIn() {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { (ref.current?.querySelector<HTMLElement>('[data-focus]') ?? ref.current)?.focus() }, [])
  return ref
}

// `typed`: a click beside the box would lose what was typed, so there only the X closes it
export function Over({ children, inert, typed }: { children: ComponentChildren; inert: boolean; typed: boolean }) {
  const down = useRef<EventTarget | null>(null) // selecting text and letting go outside is not a click outside
  return (
    <div class="over" ref={useFocusIn()} tabIndex={-1} role="dialog" aria-modal="true" inert={inert}
      onPointerDown={(e) => { down.current = e.target }}
      onClick={(e) => { if (!typed && e.target === e.currentTarget && down.current === e.currentTarget) pressBack() }}>{children}</div>
  )
}

export function Sheet({ onClose, children, label, big }: { onClose?: () => void; children: ComponentChildren; label: string; big?: boolean }) { // without onClose there is only the way out it offers
  useKeys((e) => { if (e.key === 'Escape') onClose?.() })
  return (
    <>
      <div class="scrim" onClick={onClose} />
      <div class={big ? 'sheet big' : 'sheet'} role="dialog" aria-modal="true" aria-label={label} ref={useFocusIn()} tabIndex={-1}>
        {onClose && <button class="iconbtn x" data-back aria-label={t('Close')} onClick={onClose}><Icon d={icons.x} /></button>}
        {children}
      </div>
    </>
  )
}

export const Stepper = ({ qty, of, onChange, label }: { qty: number; of?: number; onChange: (n: number) => void; label: string }) => (
  <span class="stepper">
    <button aria-label={`Less ${label}`} onClick={(e) => { dropMouseFocus(e); onChange(qty - 1) }}><Icon d={icons.minus} size={18} /></button>
    <span class="num" aria-live="polite">{of === undefined ? qty : t('{n} of {of}', { n: qty, of })}</span>
    <button aria-label={`More ${label}`} onClick={(e) => { dropMouseFocus(e); onChange(qty + 1) }}><Icon d={icons.plus} size={18} /></button>
  </span>
)

export const Switch = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button type="button" class={on ? 'sw on' : 'sw'} role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} />
)

// After a mouse or finger tap the keyboard goes back to the till, so Enter charges instead of adding the item again
export const dropMouseFocus = (e: MouseEvent) => { if (e.detail) (e.currentTarget as HTMLElement).blur() }

// A value edited where it stands: saves on Enter or on leaving the field, puts the old one back when it makes no sense
export function EditCell({ value, label, save, before, placeholder, inputMode, options, autoFocus, onDone, code }: {
  value: string; options?: string[]; label: string; save: (v: string) => Promise<unknown> | false; before?: string; placeholder?: string; inputMode: 'decimal' | 'numeric' | 'text'; autoFocus?: boolean; onDone?: () => void
  code?: boolean // a scanner may type here
}) {
  const [text, setText] = useState<string>()
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { if (autoFocus) ref.current?.focus() }, [])
  const leave = async () => {
    if (text !== undefined && text !== value) await save(text)
    setText(undefined)
    onDone?.()
  }
  return (
    <label class="cell">
      {before}<input ref={ref} class="num" aria-label={label} placeholder={placeholder} inputMode={inputMode} value={text ?? value} list={options && 'known'} data-code={code}
        onFocus={(e) => e.currentTarget.select()} onInput={(e) => setText(e.currentTarget.value)} onBlur={leave}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { e.currentTarget.value = value; setText(undefined) } }} />
      {options && <datalist id="known">{options.map((o) => <option value={o} />)}</datalist>}
    </label>
  )
}

// The device's own share sheet (Messages, Mail, WhatsApp); email where the browser has none
export const share = (text: string, subject = t('Receipt')) => {
  if (!navigator.share) location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`
  else navigator.share({ text }).catch(() => {}) // closed without sending
}

// iPhone and iPad have no silent download: there the share sheet asks where to save, and throws when it is closed
const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export async function saveFile(file: File) {
  if (apple && navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
