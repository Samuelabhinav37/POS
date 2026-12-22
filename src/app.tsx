import type { ComponentChildren } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { AddItems } from './add-items'
import { BackupView } from './backup-view'
import { Calendar } from './calendar'
import { Tables } from './tables-view'
import { cleanCode } from './barcode'
import { useRegisterSW } from 'virtual:pwa-register/preact'
import { db, getShop, saveShop, type Order, type Shop } from './db'
import { setMode } from './mode'
import { t } from './i18n'
import { MenuTab, ItemEdit, ShopEdit } from './menu-tab'
import { addLine, atHome, emptyDraft, hasHome, isLow, isOut, leaveOrder, type Draft } from './orders'
import { BillView, OrdersTab, RefundView } from './orders-tab'
import { Cash, PrintFail, Qr } from './pay'
import type { Row } from './print/receipts'
import { printRows } from './print/run'
import { Scan, useScanner } from './scan'
import { Options, OrderPanel, Sell } from './sell'
import { Setup } from './setup'
import { ShoppingList } from './stock'
import { CloseDay, TodayTab } from './today'
import { AppCtx, Icon, icons, Over, useApp, useKeys, useLive, type OptionsFor, type Screen, type Tab } from './ui'

// The first tab is named after what it opens on
const home: Partial<Record<Shop['kind'], [string, string]>> = { restaurant: ['Tables', icons.tables], salon: ['Calendar', icons.calendar] }
const tabs: [Tab, string][] = [['Sell', icons.sell], ['Orders', icons.orders], ['Today', icons.today], ['Menu', icons.menu]]

// The shop itself, at the foot of the sidebar
function Account() {
  const { shop, go } = useApp()
  const [open, setOpen] = useState(false)
  const [dark, setDark] = useState(() => document.documentElement.dataset.mode === 'dark')
  useKeys((e) => { if (open && e.key === 'Escape') setOpen(false) })
  const toggle = () => { setDark(document.documentElement.dataset.mode === 'dark'); setOpen(!open) }
  return (
    <div class="acct">
      {open && <>
        <div class="away" onClick={toggle} />
        <div class="pop">
          <button onClick={() => { setOpen(false); go({ name: 'shop' }) }}>{t('Settings')}</button>
          <button onClick={() => { setOpen(false); go({ name: 'shop', at: 'printer' }) }}>{t('Printer')}</button>
          <button onClick={() => { setOpen(false); go({ name: 'backup' }) }}>{t('Backup')}</button>
          <button onClick={() => { setMode(dark ? 'light' : 'dark'); setDark(!dark) }}>{t(dark ? 'Light look' : 'Dark look')}</button>
        </div>
      </>}
      <button class="me" aria-expanded={open} onClick={toggle}><span class="av" aria-hidden="true">{shop.name.trim()[0]}</span><span class="clip">{shop.name}</span></button>
    </div>
  )
}

// Bottom tabs on a phone, a sidebar with the item groups on anything larger
function Nav() {
  const { shop, tab, setTab, group, setGroup, draft, setDraft, setMoving } = useApp()
  const press = async (name: Tab) => {
    setMoving(undefined)
    if (name === 'Sell' && tab === 'Sell' && hasHome(shop)) { await leaveOrder(draft); setDraft(emptyDraft()) }
    setTab(name)
  }
  const items = useLive(() => db.items.orderBy('sort').filter((i) => !i.hidden).toArray()) ?? []
  const groups = [...new Set(items.map((i) => i.group))]
  return (
    <nav class="nav">
      {tabs.map(([name, d]) => <>
        <button class="tab" aria-current={tab === name ? 'page' : undefined} onClick={() => press(name)}>
          <Icon d={(name === 'Sell' && home[shop.kind]?.[1]) || d} />{t((name === 'Sell' && home[shop.kind]?.[0]) || name)}
          {name === 'Menu' && items.some((i) => isOut(i) || isLow(i)) && <i class="dot" role="img" aria-label={t('Something is running low')} />}
        </button>
        {name === 'Sell' && tab === 'Sell' && !atHome(shop, draft) && groups.length > 1 && [null, ...groups].map((g) => (
          <button class="sub" aria-pressed={group === g} onClick={() => setGroup(g)}>{t(g ?? 'All')}</button>
        ))}
      </>)}
      <Account />
    </nav>
  )
}

export function App() {
  const [shop, setShopState] = useState<Shop | null>()
  const [tab, setTab] = useState<Tab>('Sell')
  const [group, setGroup] = useState<string | null>(null)
  const [screen, go] = useState<Screen>({ name: 'tabs' })
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [box, setSheet] = useState<ComponentChildren>()
  const [last, setLast] = useState<Order>()
  const [options, setOptions] = useState<OptionsFor>()
  const [moving, setMoving] = useState<Order>()
  const [note, setNote] = useState<{ text: string; undo?: () => void }>()
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW()

  useEffect(() => {
    getShop().then((s) => setShopState(s ?? null))
    navigator.storage?.persist?.() // ask Chrome not to evict bills when the phone is low on space
  }, [])

  useEffect(() => { if (draft.lines.length) setLast(undefined) }, [draft.lines.length])

  useEffect(() => {
    if (!note) return
    const timer = setTimeout(() => setNote(undefined), 5000)
    return () => clearTimeout(timer)
  }, [note])

  const scanned = async (raw: string) => {
    if (screen.name === 'cash') return go({ name: 'cash', at: Date.now() }) // a scan here is not an amount
    if (!shop || box || options || !['tabs', 'scan', 'review'].includes(screen.name)) return
    if (screen.name !== 'scan' && tab !== 'Menu') { // anywhere but the menu, a scan is a sale
      setTab('Sell')
      const item = await db.items.where('code').equals(cleanCode(raw) ?? '').first()
      if (item) return item.options?.length ? setOptions({ item }) : setDraft((d) => ({ ...d, lines: addLine(d.lines, item) }))
    }
    go({ name: 'scan', code: raw })
  }
  useScanner(scanned)

  if (shop === undefined) return null
  if (shop === null) return <Setup onDone={setShopState} />

  const setShop = async (s: Shop) => { await saveShop(s); setShopState(s) }
  const printJobs = async (jobs: Row[][], then: Screen, billNo?: string) => {
    try {
      for (const rows of jobs) await printRows(rows, shop)
      go(then)
    } catch {
      go({ name: 'printFail', jobs, then, billNo })
    }
  }

  const page = (() => {
    switch (screen.name) {
      case 'review': return <div class="screen"><OrderPanel onBack={() => go({ name: 'tabs' })} /></div>
      case 'qr': return <Qr />
      case 'cash': return <Cash key={screen.at} />
      case 'printFail': return <PrintFail jobs={screen.jobs} then={screen.then} billNo={screen.billNo} />
      case 'bill': return <BillView order={screen.order} />
      case 'refund': return <RefundView order={screen.order} />
      case 'list': return <ShoppingList />
      case 'close': return <CloseDay />
      case 'item': return <ItemEdit item={screen.item} title={screen.title} />
      case 'add': return <AddItems />
      case 'scan': return <Scan scan={screen} />
      case 'shop': return <ShopEdit at={screen.at} />
      case 'backup': return <BackupView />
    }
  })()
  const sheet = !!box || !!options
  const first = tab === 'Sell' && atHome(shop, draft)

  return (
    <AppCtx.Provider value={{ shop, setShop, draft, setDraft, tab, setTab, group, setGroup, go, printJobs, covered: !!page || sheet, setSheet, last, setLast, setOptions, scanned, moving, setMoving, toast: (text, undo) => setNote({ text, undo }) }}>
      <div class="app" inert={!!page || sheet}>
        <Nav />
        {first ? (shop.kind === 'salon' ? <Calendar /> : <Tables />) : tab === 'Sell' && <Sell />}
        {tab === 'Orders' && <OrdersTab />}
        {tab === 'Today' && <TodayTab />}
        {tab === 'Menu' && <MenuTab />}
      </div>
      {page && <Over key={screen.name} inert={sheet}>{page}</Over>}
      {options && <Options {...options} />}
      {box}
      {note?.text && !sheet && (screen.name === 'scan' || (!page && (tab === 'Menu' || first))) && ( // never over the Charge bar or a Save button
        <div class="toast" role="status"><span class="clip">{note.text}</span>
          {note.undo && <button onClick={() => { note.undo!(); setNote(undefined) }}>{t('Undo')}</button>}</div>
      )}
      {needRefresh && !page && !sheet && (
        <div class="update" role="status"><span>{t('Update ready')}</span><button onClick={() => updateServiceWorker(true)}>{t('Update')}</button></div>
      )}
    </AppCtx.Provider>
  )
}
