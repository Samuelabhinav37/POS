import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { AddItems } from './add-items'
import { Calendar } from './calendar'
import { Split } from './split-view'
import { Tables } from './tables-view'
import { cleanCode } from './barcode'
import { CardWatch } from './cards-view'
import { CustomerPage } from './customers-view'
import { useRegisterSW } from 'virtual:pwa-register/preact'
import { changeShop, db, getShop, type Order, type Shop } from './db'
import { setMode } from './mode'
import { t } from './i18n'
import { GiftSlip } from './gift-view'
import { Kitchen } from './kitchen-view'
import { isMany, tillsOf } from './link'
import { Join, KitchenTablet, Removed } from './link-view'
import { MenuTab, ItemEdit, StaffMenu } from './menu-tab'
import { isOwner, peopleOf, usesPins } from './people'
import { Approve, Lock, LockBtn } from './people-view'
import { Settings } from './settings'
import { addLine, atHome, draftOf, emptyDraft, hasHome, holdOrder, isLow, isOut, leaveOrder, LOCKED, type Draft } from './orders'
import { BillView, OrdersTab, RefundView } from './orders-tab'
import { Cash, PrintFail, Qr } from './pay'
import type { Row } from './print/receipts'
import { printRows } from './print/run'
import { Scan, useScanner } from './scan'
import { Options, OrderPanel, Sell } from './sell'
import { Setup } from './setup'
import { beyond, catchUp } from './settle'
import { Bringing, JoinTill, Moved, SignIn } from './sign-view'
import { ShoppingList } from './stock'
import { here, noOf, setHere, tillName } from './till'
import { CloseDay, StaffToday, TodayTab } from './today'
import { AppCtx, Face, Icon, icons, Over, useApp, useKeys, useLive, usePhone, type Ctx, type OptionsFor, type Section, type Screen, type Tab, pressBack, Safe } from './ui'

// The first tab is named after what it opens on
const home: Partial<Record<Shop['kind'], [string, string]>> = { restaurant: ['Tables', icons.tables], salon: ['Calendar', icons.calendar] }
const tabs: [Tab, string][] = [['Sell', icons.sell], ['Orders', icons.orders], ['Today', icons.today], ['Menu', icons.menu]]

// The shop itself, at the foot of the sidebar: its settings
function Account() {
  const { shop, tab, setTab } = useApp()
  return (
    <div class="acct">
      <button class="me" aria-current={tab === 'Settings' ? 'page' : undefined} onClick={() => setTab('Settings')}><Face name={shop.name} /><span class="clip">{shop.name}</span></button>
      <LockBtn side />
    </div>
  )
}

// Bottom tabs on a phone, a sidebar with the item groups on anything larger
function Nav() {
  const { shop, tab, setTab, group, setGroup, draft, setDraft, setMoving, setLayout } = useApp()
  const press = async (name: Tab) => {
    setMoving(undefined)
    setLayout(false)
    if (name === 'Sell' && tab === 'Sell' && hasHome(shop)) { await leaveOrder(draft); setDraft(emptyDraft()) }
    setTab(name)
  }
  const phone = usePhone() // there Settings opens from the Menu
  const items = useLive(() => db.items.orderBy('sort').filter((i) => !i.hidden).toArray()) ?? []
  const groups = [...new Set(items.map((i) => i.group))]
  return (
    <nav class="nav">
      {tabs.map(([name, d]) => <>
        <button class="tab" aria-current={(tab === 'Settings' && phone ? 'Menu' : tab) === name ? 'page' : undefined} onClick={() => press(name)}>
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

// ?kitchen opens the kitchen screen of this till, ?kitchen=123456 is the code a new tablet scanned
const scannedCode = /[?&]kitchen=(\d{6})(&|$)/.exec(location.search)?.[1]
const tillCode = /[?&]till=(\d{6})(&|$)/.exec(location.search)?.[1] // from the screen of another till
const fromStripe = /[?&]stripe(&|$)/.test(location.search) // back from filling in the shop's details there
if (scannedCode || tillCode || fromStripe) history.replaceState(null, '', location.pathname) // it works once, so it must not come back on a reload
const kitchenUrl = () => new URLSearchParams(location.search).has('kitchen')

// Locks after five minutes without a touch. A tablet that slept counts the time it slept, also when the waking touch comes first.
const IDLE = 5 * 60_000
function useIdle(on: boolean, lock: () => void) {
  const run = useRef(lock)
  run.current = lock
  useEffect(() => {
    if (!on) return
    let last = Date.now()
    const see = () => { if (Date.now() - last >= IDLE) run.current() }
    const touch = () => { see(); last = Date.now() }
    const id = setInterval(see, 5000)
    addEventListener('pointerdown', touch, true); addEventListener('keydown', touch, true); document.addEventListener('visibilitychange', see)
    return () => { clearInterval(id); removeEventListener('pointerdown', touch, true); removeEventListener('keydown', touch, true); document.removeEventListener('visibilitychange', see) }
  }, [on])
}

export function App() {
  const [shop, setShopState] = useState<Shop | null>()
  const [broke, setBroke] = useState<{ e: unknown }>()
  if (broke) throw broke.e // nothing can be read: better a way to reload than an empty page
  const [tab, setTab] = useState<Tab>('Sell')
  const [group, setGroup] = useState<string | null>(null)
  const [screen, go] = useState<Screen>({ name: 'tabs' })
  const [draft, putDraft] = useState<Draft>(emptyDraft)
  // Once a guest has paid, what is on the bill stays as it is until that payment is undone
  const setDraft: Ctx['setDraft'] = (d) => putDraft((now) => {
    const next = typeof d === 'function' ? d(now) : d
    if (!now.payments?.length || next.id !== now.id || next.payments !== now.payments || (next.lines === now.lines && next.discount === now.discount)) return next
    setNote({ text: t(LOCKED) })
    return now
  })
  const [box, setSheet] = useState<ComponentChildren>()
  const [last, setLast] = useState<Order>()
  const [options, setOptions] = useState<OptionsFor>()
  const [moving, setMoving] = useState<Order>()
  const [section, setSection] = useState<Section>()
  const [layout, setLayout] = useState(false)
  const [floor, setFloor] = useState(0)
  const backFrom = useRef(false)
  const latest = useRef<Shop>(null!)
  const [note, setNote] = useState<{ text: string; undo?: () => void; gone?: true }>() // gone = the order that was on screen left it, so there is no Charge bar to cover
  const [kitchen, setKitchen] = useState(kitchenUrl)
  const [joining, setJoining] = useState(!!scannedCode)
  const link = useLive(async () => (await db.link.get('me')) ?? null)
  const [signing, setSigning] = useState(false)
  const [asTill, setAsTill] = useState(!!tillCode)
  const many = isMany(link), tills = many ? tillsOf(link) : []
  if (link) setHere(link.till, many) // before anything below writes an order
  const filling = !!link?.filling, wasFilling = useRef(false)
  useEffect(() => { if (wasFilling.current && link && !filling) location.reload(); wasFilling.current = filling }, [filling]) // the shop is here: start with it
  const [who, enter] = useState<string>()
  const [pass, setPass] = useState<Ctx['pass']>()
  const people = shop ? peopleOf(shop) : [], pins = usesPins(people)
  const me = pins ? people.find((p) => p.id === who && p.pin) : undefined
  here.by = me?.id
  const owner = !pins || (!!me && isOwner(me)), behind: Tab[] = ['Menu', 'Settings'] // on a phone Settings opens from the Menu
  const may = (x: Tab) => owner || (!!pass && (pass.at === x || (behind.includes(x) && behind.includes(pass.at))))
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW()

  useEffect(() => {
    db.link.get('me').then((me) => (me?.filling ? undefined : getShop())).then((s) => setShopState(s ?? null)).catch((e) => setBroke({ e }))
    navigator.storage?.persist?.() // ask Chrome not to evict bills when the phone is low on space
  }, [])

  const in0 = !!shop && (!pins || !!me)
  useEffect(() => { if (fromStripe && in0 && !backFrom.current) { backFrom.current = true; openTab('Settings'); setSection('pay') } }, [in0])

  // Settings changed on another till. While a change made here is being written, that goes first.
  const saving = useRef(0), stored = useLive(() => db.kv.get('shop'))
  const refresh = async () => {
    const now = latest.current && !saving.current ? await getShop() : undefined
    if (!now || saving.current || JSON.stringify(now) === JSON.stringify(latest.current)) return
    latest.current = now
    setShopState(now)
  }
  useEffect(() => { refresh() }, [stored])

  // An order is on one screen at a time. This one follows what other tills do to it, and lets go when it is theirs, paid or gone;
  // what was added here and not saved yet becomes an order of its own.
  const seen = useRef<Order | undefined>(undefined), onScreen = useRef(draft)
  onScreen.current = draft
  const live = useLive(async () => ({ id: draft.id, o: draft.id ? await db.orders.get(draft.id) : undefined }), [draft.id])
  useEffect(() => { seen.current = undefined }, [draft.id])
  useEffect(() => {
    if (!many || !draft.id || live?.id !== draft.id) return
    const o = live.o, was = seen.current
    if (!was && o?.status === 'open') {
      seen.current = o
      if (o.on !== here.till) db.orders.update(o.id, { on: here.till, onBy: who })
      return
    }
    if (o?.status === 'open' && (!o.on || o.on === here.till)) {
      seen.current = o
      if (was && JSON.stringify([was.lines, was.payments, was.table]) !== JSON.stringify([o.lines, o.payments, o.table])) putDraft((d) => {
        const own = Object.entries(d).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(draftOf(was)[k as keyof Draft])) // typed here and not saved yet
        return d.id === o.id ? { ...draftOf(o), ...Object.fromEntries(own), payments: o.payments, lines: o.payments?.length ? o.lines : catchUp(was.lines, d.lines, o.lines) } : d
      })
      return
    }
    // Paid or deleted right here goes through this too, but then the order leaves the screen by itself
    const timer = setTimeout(async () => {
      const d = onScreen.current, more = was && !d.payments?.length ? beyond(d.lines, was.lines) : [], n = was ? noOf(was) : ''
      setDraft(emptyDraft()); setSheet(undefined); setOptions(undefined); go({ name: 'tabs' })
      const gone = !o ? t('Order #{n} is not open any more', { n }) : o.status === 'paid' ? t('Order #{n} is paid', { n }) : t('Order #{n} is on {till} now', { n, till: tillName(latest.current, o.on!) })
      if (!more.length) return setNote({ text: gone, gone: true })
      const x = await holdOrder({ ...emptyDraft(), type: d.type, table: d.table, who: d.who, customer: d.customer, lines: more })
      if (o?.status === 'open') await db.orders.update(x.id, { clash: o.id })
      setNote({ text: t('What you added is order #{n}', { n: noOf(x) }), gone: true })
    }, 500)
    return () => clearTimeout(timer)
  }, [live, many])

  // The browser's or phone's own Back closes the window on top instead of leaving the shop
  const waits = useLive(async () => (draft.id ? await db.charges.where('id').above('').filter((c) => c.orderId === draft.id).first() : undefined), [draft.id])
  const charge = waits?.orderId === draft.id ? waits : undefined // the order on screen waits for its card
  const covered = screen.name !== 'tabs' || !!box || !!options || !!charge
  useEffect(() => { if (covered && !history.state?.open) history.pushState({ open: true }, '') }, [screen, box, options, !!charge])
  useEffect(() => {
    const back = () => { setKitchen(kitchenUrl()); pressBack() }
    addEventListener('popstate', back)
    return () => removeEventListener('popstate', back)
  }, [])

  useEffect(() => { if (draft.lines.length || draft.who) setLast(undefined) }, [draft.lines.length, draft.who])

  useEffect(() => {
    if (!note) return
    const timer = setTimeout(() => setNote(undefined), 5000)
    return () => clearTimeout(timer)
  }, [note])

  // Whatever was open closes, so the next person does not find it; the order itself waits
  const lock = () => {
    enter(undefined); setPass(undefined); go({ name: 'tabs' }); setSheet(undefined); setOptions(undefined); setMoving(undefined); setLayout(false); setNote(undefined)
    if (tab !== 'Orders') setTab('Sell')
  }
  useIdle(!!me, lock)
  useEffect(() => { if (who && pins && !me) lock() }, [who, pins, !me]) // an owner just removed themselves
  const approve: Ctx['approve'] = (title, run) => (owner ? run() : setSheet(<Approve title={title} people={people} onClose={() => setSheet(undefined)} onOk={(id) => { setSheet(undefined); run(id) }} />))
  const letIn: Ctx['letIn'] = (x, title) => approve(title, (by) => { if (by) setPass({ at: x, by }); setTab(x) })
  const openTab = (x: Tab) => {
    if (x === 'Settings' && !may(x)) return letIn(x, t('Owner PIN for Settings'))
    if (!may(x)) setPass(undefined)
    setTab(x)
  }

  const scanned = async (raw: string) => {
    if (kitchen || (pins && !me)) return
    if (screen.name === 'cash') return go({ ...screen, at: Date.now() }) // a scan here is not an amount
    if (!shop || box || options || charge || !['tabs', 'scan', 'review'].includes(screen.name)) return
    if (screen.name !== 'scan' && (tab !== 'Menu' || !may('Menu'))) { // anywhere but the menu, a scan is a sale
      openTab('Sell')
      const item = await db.items.where('code').equals(cleanCode(raw) ?? '').first()
      if (item) return item.options?.length ? setOptions({ item }) : setDraft((d) => ({ ...d, lines: addLine(d.lines, item) }))
    }
    go({ name: 'scan', code: raw })
  }
  useScanner(scanned)

  if (shop === undefined || link === undefined) return null
  if (link?.role === 'kitchen') return link.removed ? <Removed onAgain={() => setJoining(true)} />
    : <Safe whole onBack={() => location.reload()}><KitchenTablet update={needRefresh ? () => updateServiceWorker(true) : undefined} /></Safe>
  if (link?.filling || wasFilling.current) return <Bringing of={(link?.filling ?? 1) - 1} />
  if (link?.removed) return <><Moved onSign={() => setSigning(true)} />{signing && <SignIn title={t('Sign in')} onClose={() => setSigning(false)} onUp={() => setSigning(false)} />}</>
  if (joining) return <Join code={scannedCode} own={!!shop} onBack={() => setJoining(false)} />
  const joinTill = asTill && <JoinTill code={tillCode} onClose={() => setAsTill(false)} />
  if (shop === null) return <><Setup onDone={setShopState} onKitchen={() => setJoining(true)} />{joinTill}</>
  latest.current ??= shop

  // On top of the newest shop, so two changes close together never undo each other
  const setShop: Ctx['setShop'] = async (p) => {
    const change = typeof p === 'function' ? p(latest.current) : p
    latest.current = { ...latest.current, ...change }
    setShopState(latest.current)
    saving.current++
    try { await changeShop(change) } finally { saving.current-- }
    refresh()
  }
  const printJobs = async (jobs: Row[][], then: Screen, billNo?: string) => {
    try {
      for (const rows of jobs) await printRows(rows, shop)
      go(then)
    } catch {
      go({ name: 'printFail', jobs, then, billNo })
    }
  }

  // On a computer in a window of its own, to drag onto the kitchen's monitor. Elsewhere, or when the browser blocks it, right here.
  const openKitchen = () => {
    if (matchMedia('(min-width:1080px) and (hover:hover) and (pointer:fine)').matches && window.open('?kitchen', 'kitchen', 'popup,width=1280,height=800')) return
    history.pushState({ kitchen: true }, '', '?kitchen')
    setKitchen(true)
  }
  const closeKitchen = () => {
    if (window.opener) return window.close()
    if (history.state?.kitchen) return history.back()
    history.replaceState(null, '', location.pathname)
    setKitchen(false)
  }
  if (kitchen) return <Safe whole onBack={() => location.reload()}><Kitchen onClose={closeKitchen} /></Safe>

  if (pins && !me) return <Safe whole onBack={() => location.reload()}><Lock shop={shop} setShop={setShop} onIn={enter} /></Safe>

  const page = (() => {
    switch (screen.name) {
      case 'review': return <div class="screen"><OrderPanel onBack={() => go({ name: 'tabs' })} /></div>
      case 'qr': return <Qr part={screen.part} />
      case 'cash': return <Cash key={screen.at} part={screen.part} />
      case 'split': return <Split order={screen.order} />
      case 'printFail': return <PrintFail jobs={screen.jobs} then={screen.then} billNo={screen.billNo} />
      case 'bill': return <BillView order={screen.order} />
      case 'refund': return <RefundView order={screen.order} />
      case 'list': return <ShoppingList />
      case 'close': return <CloseDay />
      case 'item': return <ItemEdit item={screen.item} title={screen.title} />
      case 'add': return <AddItems />
      case 'scan': return <Scan scan={screen} />
      case 'gift': return <GiftSlip order={screen.order} then={screen.then} />
      case 'customer': return <CustomerPage id={screen.id} />
    }
  })()
  const sheet = !!box || !!options || !!joinTill || !!charge
  const first = tab === 'Sell' && atHome(shop, draft)

  return (
    <AppCtx.Provider value={{ shop, setShop, draft, setDraft, tab, setTab: openTab, tills, me, may, pass, approve, letIn, enter, lock, group, setGroup, go, printJobs, covered: !!page || sheet, setSheet, last, setLast, setOptions, scanned, openKitchen, moving, setMoving, section, setSection, layout, setLayout, floor, setFloor, toast: (text, undo) => setNote({ text, undo }) }}>
      <div class="app" inert={!!page || sheet}>
        <Nav />
        <Safe key={tab} onBack={() => openTab('Sell')}>
        {first ? (shop.kind === 'salon' ? <Calendar /> : <Tables />) : tab === 'Sell' && <Sell />}
        {tab === 'Orders' && <OrdersTab />}
        {tab === 'Today' && (may('Today') ? <TodayTab /> : <StaffToday />)}
        {tab === 'Menu' && (may('Menu') ? <MenuTab /> : <StaffMenu />)}
        {tab === 'Settings' && may('Settings') && <Settings />}
        </Safe>
      </div>
      {page && <Over key={screen.name} inert={sheet} typed={['item', 'add', 'close'].includes(screen.name)}><Safe onBack={() => go({ name: 'tabs' })}>{page}</Safe></Over>}
      {options && <Options {...options} />}
      {joinTill}
      {box}
      <CardWatch waits={charge} />
      {note?.text && !sheet && ((note.gone && !draft.lines.length && !page) || screen.name === 'scan' || (!page && (tab === 'Menu' || tab === 'Settings' || first)) || (!!draft.payments?.length && ['tabs', 'review'].includes(screen.name))) && ( // never over the Charge bar or a Save button
        <div class="toast" role="status"><span class="clip">{note.text}</span>
          {note.undo && <button onClick={() => { note.undo!(); setNote(undefined) }}>{t('Undo')}</button>}</div>
      )}
      {needRefresh && !page && !sheet && (
        <div class="update" role="status"><span>{t('Update ready')}</span><button onClick={() => updateServiceWorker(true)}>{t('Update')}</button></div>
      )}
    </AppCtx.Provider>
  )
}
