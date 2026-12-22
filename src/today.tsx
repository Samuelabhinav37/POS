import { useState } from 'preact/hooks'
import { db } from './db'
import { t } from './i18n'
import { money, toCents } from './menu'
import { dayOf } from './orders'
import { dayCsv, dayRows, dayStats } from './print/receipts'
import { Kbd, Keypad, Top, download, useApp, useLive } from './ui'

const usePaidToday = () => useLive(() => db.orders.where('day').equals(dayOf()).filter((o) => o.status === 'paid').toArray())
const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`

export function TodayTab() {
  const { go } = useApp()
  const paid = usePaidToday() ?? []
  const closed = useLive(() => db.closes.get(dayOf()))
  const s = dayStats(paid)
  // 7 am to 10 pm, stretched when a sale falls outside it
  const sold = paid.map((o) => new Date(o.paidAt!).getHours())
  const from = Math.min(7, ...sold), to = Math.max(22, ...sold)
  const byHour = Array.from({ length: to - from + 1 }, (_, i) => paid.filter((_, j) => sold[j] === from + i).reduce((x, o) => x + o.bill!.total, 0))
  const peak = Math.max(1, ...byHour)
  return (
    <main class="page">
      <Top title={t('Today')} right={<>
        {paid.length > 0 && <button class="btn sm soft" onClick={() => download(`receipts-${dayOf()}.csv`, dayCsv(paid))}>{t('Download CSV')}</button>}
        {!closed && <button class="btn sm" disabled={!paid.length} onClick={() => go({ name: 'close' })}>{t('Close day')}</button>}
      </>} />
      <div class="body halves">
        <section>
          <div class="card">
            <div class="huge">{money(s.total)}</div>
            <p class="quiet">{t(s.orders === 1 ? '1 order' : '{n} orders', { n: s.orders })}</p>
            <div class="bars" role="img" aria-label={t('Sales by hour')}>{byHour.map((v) => <i data-peak={v === peak} style={{ height: `${Math.max(3, (v / peak) * 100)}%` }} />)}</div>
            <div class="between quiet small" aria-hidden="true"><span>{hourLabel(from)}</span><span>{hourLabel(to)}</span></div>
          </div>
        </section>
        <section>
          <div class="rows">
            <div class="r"><span>{t('Cash')}</span><span class="num">{money(s.cash)}</span></div>
            <div class="r"><span>QR</span><span class="num">{money(s.qr)}</span></div>
            {closed && <div class="r"><span>{t('Counted at close')}</span><span class="num">{money(closed.counted)}</span></div>}
          </div>
          {s.top.length > 0 && <>
            <h2 class="sec">{t('Top items')}</h2>
            <div class="rows">{s.top.map(([name, n]) => <div class="r"><span>{name}</span><span class="num">{n}</span></div>)}</div>
          </>}
        </section>
      </div>
    </main>
  )
}

export function CloseDay() {
  const { shop, go, printJobs } = useApp()
  const paid = usePaidToday() ?? []
  const openCount = useLive(() => db.orders.where('status').equals('open').count()) ?? 0
  const [counted, setCounted] = useState('')
  const s = dayStats(paid)
  const inDrawer = toCents(counted) ?? 0
  const diff = inDrawer - s.cash
  const close = async () => {
    if (!counted) return
    const c = { day: dayOf(), expected: s.cash, counted: inDrawer, total: s.total, orders: s.orders, closedAt: Date.now() }
    await db.closes.put(c)
    await printJobs(shop.printer === 'none' ? [] : [dayRows(shop, c, s)], { name: 'tabs' })
  }
  return (
    <div class="screen two">
      <Top onBack={() => go({ name: 'tabs' })} title={t('Count your cash')} />
      <main class="body">
        <div>
          <div class="rows">
            <div class="r"><span class="quiet">{t('Should be')}</span><span class="num">{money(s.cash)}</span></div>
            <div class="r"><span class="quiet">{t('In drawer')}</span><span class="num">{counted ? money(inDrawer) : '—'}</span></div>
          </div>
          <div class="amount" aria-live="polite">
            <div class={counted && diff < 0 ? 'huge danger' : 'huge'}>{counted ? money(Math.abs(diff)) : '—'}</div>
            <p class="quiet">{!counted ? t('Difference') : t(diff < 0 ? 'Short' : diff > 0 ? 'Extra' : 'Matches')}</p>
          </div>
          {openCount > 0 && <p class="hint">{t(openCount === 1 ? '1 order not paid' : '{n} orders not paid', { n: openCount })}</p>}
        </div>
        <Keypad value={counted} onChange={setCounted} onEnter={close} />
      </main>
      <div class="foot"><button class="btn wide" disabled={!counted} onClick={close}>{t(shop.printer === 'none' ? 'Close day' : 'Close and print')}<Kbd>Enter</Kbd></button></div>
    </div>
  )
}
