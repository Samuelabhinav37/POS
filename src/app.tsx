import { useState } from 'preact/hooks'
import { useRegisterSW } from 'virtual:pwa-register/preact'
import { Sell } from './sell'

const icon = {
  Sell: <path d="M4 7h16l-1.5 11a2 2 0 0 1-2 1.7H7.5a2 2 0 0 1-2-1.7zM9 7a3 3 0 0 1 6 0" />,
  Orders: <path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" />,
  Today: <path d="M5 20V11M12 20V5M19 20v-6" />,
  Menu: <path d="M5 6h14M5 12h14M5 18h9" />,
}
type Tab = keyof typeof icon

export function App() {
  const [tab, setTab] = useState<Tab>('Sell')
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW()

  return (
    <div class="app">
      {tab === 'Sell' ? <Sell /> : (
        <>
          <header class="top"><h1 class="title">{tab}</h1></header>
          <main class="body"><p class="empty">Coming in the next step</p></main>
        </>
      )}
      <nav class="tabs">
        {(Object.keys(icon) as Tab[]).map((t) => (
          <button aria-current={tab === t ? 'page' : undefined} onClick={() => setTab(t)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">{icon[t]}</svg>{t}
          </button>
        ))}
      </nav>
      {needRefresh && (
        <div class="update" role="status"><span>Update ready</span><button onClick={() => updateServiceWorker(true)}>Update</button></div>
      )}
    </div>
  )
}
