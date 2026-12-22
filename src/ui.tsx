import { createContext, type ComponentChildren } from 'preact'
import { useContext, useEffect, useRef, useState } from 'preact/hooks'
import { liveQuery } from 'dexie'
import type { Item, Order, Shop } from './db'
import type { Draft } from './orders'
import type { Row } from './print/receipts'
import { t } from './i18n'

export type Screen =
  | { name: 'tabs' }
  | { name: 'review' }
  | { name: 'qr' }
  | { name: 'cash' }
  | { name: 'done'; order: Order }
  | { name: 'printFail'; jobs: Row[][]; then: Screen; billNo?: string }
  | { name: 'bill'; order: Order }
  | { name: 'close' }
  | { name: 'item'; item?: Item }
  | { name: 'shop' }

export type Ctx = {
  shop: Shop
  setShop: (s: Shop) => Promise<void>
  draft: Draft
  setDraft: (d: Draft) => void
  go: (s: Screen) => void
  printJobs: (jobs: Row[][], then: Screen, billNo?: string) => Promise<void>
  paySheet: boolean
  setPaySheet: (v: boolean) => void
}
export const AppCtx = createContext<Ctx>(null!)
export const useApp = () => useContext(AppCtx)

// Re-runs the query whenever the tables it reads change
export function useLive<T>(query: () => Promise<T>, deps: unknown[] = []): T | undefined {
  const [value, setValue] = useState<T>()
  useEffect(() => {
    const sub = liveQuery(query).subscribe({ next: setValue, error: console.error })
    return () => sub.unsubscribe()
  }, deps)
  return value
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

export const Icon = ({ d, size = 20 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d={d} /></svg>
)
export const icons = {
  back: 'M15 5l-7 7 7 7',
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
  check: 'M5 12.5l4.5 4.5L19 7.5',
  bt: 'M7 7l10 10-5 4V3l5 4L7 17',
}

export function Top({ title, onBack, right }: { title?: string; onBack?: () => void; right?: ComponentChildren }) {
  return (
    <header class="top">
      {onBack ? <button class="iconbtn" aria-label={t('Back')} onClick={onBack}><Icon d={icons.back} size={24} /></button> : <h1 class="title">{title}</h1>}
      {onBack && title ? <h1 class="title">{title}</h1> : null}
      <span>{right}</span>
    </header>
  )
}

// Types a dollar amount: "28.35"
export function Keypad({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const press = (k: string) => {
    if (k === '⌫') return onChange(value.slice(0, -1))
    const next = k === '.' ? (value || '0') + k : (value === '0' ? '' : value) + k
    if (/^\d{1,5}(\.\d{0,2})?$/.test(next)) onChange(next)
  }
  return (
    <div class="pad">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'].map((k) => (
        <button aria-label={k === '⌫' ? 'Delete' : k === '.' ? 'Point' : k} onClick={() => press(k)}>{k}</button>
      ))}
    </div>
  )
}

export function Sheet({ onClose, children, label }: { onClose: () => void; children: ComponentChildren; label: string }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [onClose])
  return (
    <>
      <div class="scrim" onClick={onClose} />
      <div class="sheet" role="dialog" aria-modal="true" aria-label={label}><div class="grab" />{children}</div>
    </>
  )
}

export const Stepper = ({ qty, onChange, label }: { qty: number; onChange: (n: number) => void; label: string }) => (
  <span class="stepper">
    <button aria-label={`Less ${label}`} onClick={() => onChange(qty - 1)}>−</button>
    <span aria-live="polite">{qty}</span>
    <button aria-label={`More ${label}`} onClick={() => onChange(qty + 1)}>+</button>
  </span>
)

export const Switch = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button class={on ? 'sw on' : 'sw'} role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} />
)

// Tap = onTap, hold 450 ms = onHold (item options)
export function useHold(onTap: () => void, onHold: () => void) {
  const timer = useRef<number | undefined>(undefined)
  const held = useRef(false)
  const cancel = () => clearTimeout(timer.current)
  return {
    onPointerDown: () => { held.current = false; timer.current = window.setTimeout(() => { held.current = true; onHold() }, 450) },
    onPointerUp: cancel, onPointerLeave: cancel, onPointerCancel: cancel,
    onClick: () => { if (!held.current) onTap() },
    onContextMenu: (e: Event) => e.preventDefault(),
  }
}

// The device's own share sheet (Messages, Mail, WhatsApp); email where the browser has none
export const share = (text: string) => {
  if (!navigator.share) location.href = `mailto:?subject=${encodeURIComponent(t('Receipt'))}&body=${encodeURIComponent(text)}`
  else navigator.share({ text }).catch(() => {}) // closed without sending
}

export function download(name: string, text: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
