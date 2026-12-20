import { useEffect, useState } from 'preact/hooks'
import { useRegisterSW } from 'virtual:pwa-register/preact'
import { getShop, saveShop, type Shop } from './db'
import { setLang, t } from './i18n'
import { MenuTab, ItemEdit, ShopEdit } from './menu-tab'
import { emptyDraft, type Draft } from './orders'
import { BillView, OrdersTab } from './orders-tab'
import { Cash, Done, PaySheet, PrintFail, Upi } from './pay'
import type { Row } from './print/receipts'
import { printRows } from './print/run'
import { Review, Sell } from './sell'
import { Setup } from './setup'
import { CloseDay, TodayTab } from './today'
import { AppCtx, Icon, icons, type Screen } from './ui'

const tabs = [['Sell', icons.sell], ['Orders', icons.orders], ['Today', icons.today], ['Menu', icons.menu]] as const
type Tab = (typeof tabs)[number][0]

export function App() {
  const [shop, setShopState] = useState<Shop | null>()
  const [tab, setTab] = useState<Tab>('Sell')
  const [screen, go] = useState<Screen>({ name: 'tabs' })
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [paySheet, setPaySheet] = useState(false)
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW()

  useEffect(() => {
    getShop().then((s) => { if (s) setLang(s.lang); setShopState(s ?? null) })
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
      case 'review': return <Review />
      case 'upi': return <Upi />
      case 'cash': return <Cash />
      case 'done': return <Done order={screen.order} />
      case 'printFail': return <PrintFail jobs={screen.jobs} then={screen.then} billNo={screen.billNo} />
      case 'bill': return <BillView order={screen.order} />
      case 'close': return <CloseDay />
      case 'item': return <ItemEdit item={screen.item} />
      case 'shop': return <ShopEdit />
    }
    return (
      <>
        {tab === 'Sell' && <Sell />}
        {tab === 'Orders' && <OrdersTab />}
        {tab === 'Today' && <TodayTab />}
        {tab === 'Menu' && <MenuTab />}
        <nav class="tabs">
          {tabs.map(([name, d]) => (
            <button aria-current={tab === name ? 'page' : undefined} onClick={() => setTab(name)}><Icon d={d} />{t(name)}</button>
          ))}
        </nav>
      </>
    )
  })()

  return (
    <AppCtx.Provider value={{ shop, setShop, draft, setDraft, go, printJobs, paySheet, setPaySheet }}>
      <div class="app">
        {page}
        {paySheet && <PaySheet />}
        {needRefresh && screen.name === 'tabs' && (
          <div class="update" role="status"><span>{t('Update ready')}</span><button onClick={() => updateServiceWorker(true)}>{t('Update')}</button></div>
        )}
      </div>
    </AppCtx.Provider>
  )
}
