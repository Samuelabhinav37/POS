import { useEffect, useState } from 'preact/hooks'
import { useRegisterSW } from 'virtual:pwa-register/preact'
import { db, getShop, saveShop, type Shop } from './db'
import { t } from './i18n'
import { MenuTab, ItemEdit, ShopEdit } from './menu-tab'
import { emptyDraft, type Draft } from './orders'
import { BillView, OrdersTab } from './orders-tab'
import { Cash, Done, PaySheet, PrintFail, Qr } from './pay'
import type { Row } from './print/receipts'
import { printRows } from './print/run'
import { Options, OrderPanel, Sell } from './sell'
import { Setup } from './setup'
import { CloseDay, TodayTab } from './today'
import { AppCtx, Icon, icons, Over, useApp, useLive, type OptionsFor, type Screen, type Tab } from './ui'

const tabs: [Tab, string][] = [['Sell', icons.sell], ['Orders', icons.orders], ['Today', icons.today], ['Menu', icons.menu]]

// Bottom tabs on a phone, a sidebar with the item groups on anything larger
function Nav() {
  const { shop, tab, setTab, group, setGroup } = useApp()
  const items = useLive(() => db.items.orderBy('sort').filter((i) => !i.hidden).toArray()) ?? []
  const groups = [...new Set(items.map((i) => i.group))]
  return (
    <nav class="nav">
      <span class="shop-name">{shop.name}</span>
      {tabs.map(([name, d]) => <>
        <button class="tab" aria-current={tab === name ? 'page' : undefined} onClick={() => setTab(name)}>
          <Icon d={d} />{t(name)}
          {name === 'Menu' && items.some((i) => i.soldOut) && <i class="dot" role="img" aria-label={t('Something is sold out')} />}
        </button>
        {name === 'Sell' && tab === 'Sell' && groups.length > 1 && [null, ...groups].map((g) => (
          <button class="sub" aria-pressed={group === g} onClick={() => setGroup(g)}>{t(g ?? 'All')}</button>
        ))}
      </>)}
    </nav>
  )
}

export function App() {
  const [shop, setShopState] = useState<Shop | null>()
  const [tab, setTab] = useState<Tab>('Sell')
  const [group, setGroup] = useState<string | null>(null)
  const [screen, go] = useState<Screen>({ name: 'tabs' })
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [paySheet, setPaySheet] = useState(false)
  const [options, setOptions] = useState<OptionsFor>()
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW()

  useEffect(() => {
    getShop().then((s) => setShopState(s ?? null))
    navigator.storage?.persist?.() // ask Chrome not to evict bills when the phone is low on space
  }, [])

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
      case 'cash': return <Cash />
      case 'done': return <Done order={screen.order} />
      case 'printFail': return <PrintFail jobs={screen.jobs} then={screen.then} billNo={screen.billNo} />
      case 'bill': return <BillView order={screen.order} />
      case 'close': return <CloseDay />
      case 'item': return <ItemEdit item={screen.item} />
      case 'shop': return <ShopEdit />
    }
  })()
  const sheet = paySheet || !!options

  return (
    <AppCtx.Provider value={{ shop, setShop, draft, setDraft, tab, setTab, group, setGroup, go, printJobs, covered: !!page || sheet, setPaySheet, setOptions }}>
      <div class="app" inert={!!page || sheet}>
        <Nav />
        {tab === 'Sell' && <Sell />}
        {tab === 'Orders' && <OrdersTab />}
        {tab === 'Today' && <TodayTab />}
        {tab === 'Menu' && <MenuTab />}
      </div>
      {page && <Over key={screen.name} inert={sheet}>{page}</Over>}
      {options && <Options {...options} />}
      {paySheet && <PaySheet />}
      {needRefresh && !page && !sheet && (
        <div class="update" role="status"><span>{t('Update ready')}</span><button onClick={() => updateServiceWorker(true)}>{t('Update')}</button></div>
      )}
    </AppCtx.Provider>
  )
}
