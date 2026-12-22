import { useState } from 'preact/hooks'
import { db } from './db'
import { t } from './i18n'
import { money, toCents } from './menu'
import { dayOf } from './orders'
import { dayCsv, dayRows, dayStats } from './print/receipts'
import { Keypad, Top, download, useApp, useLive } from './ui'

const usePaidToday = () => useLive(() => db.orders.where('day').equals(dayOf()).filter((o) => o.status === 'paid').toArray())

export function TodayTab() {
  const { go } = useApp()
  const paid = usePaidToday() ?? []
  const closed = useLive(() => db.closes.get(dayOf()))
  const s = dayStats(paid)
  const hours = Array.from({ length: 16 }, (_, i) => i + 7) // 7 am to 10 pm
  const byHour = hours.map((h) => paid.filter((o) => new Date(o.paidAt!).getHours() === h).reduce((x, o) => x + o.bill!.total, 0))
  const peak = Math.max(1, ...byHour)
  return (
    <>
      <Top title={t('Today')} />
      <main class="body">
        <div class="huge" style="margin:8px 0 4px">{money(s.total)}</div>
        <p class="quiet">{t(s.orders === 1 ? '1 order' : '{n} orders', { n: s.orders })}</p>
        <div class="bars" aria-hidden="true">{byHour.map((v) => <i class={v === peak && v > 1 ? 'hi' : ''} style={{ height: `${Math.max(4, (v / peak) * 100)}%` }} />)}</div>
        <div class="axis" aria-hidden="true"><span>7 am</span><span>2 pm</span><span>10 pm</span></div>
        <div class="split" style="margin-top:20px">
          <div class="card"><span class="quiet small">QR</span><div class="mid num">{money(s.qr)}</div></div>
          <div class="card"><span class="quiet small">{t('Cash')}</span><div class="mid num">{money(s.cash)}</div></div>
        </div>
        {s.top.length > 0 && <>
          <h2 class="sec">{t('Top items')}</h2>
          <div class="rows">{s.top.map(([name, n]) => <div class="r"><span>{name}</span><span class="num">{n}</span></div>)}</div>
        </>}
        {paid.length > 0 && <button class="notnow" onClick={() => download(`receipts-${dayOf()}.csv`, dayCsv(paid))}>{t('Download CSV')}</button>}
      </main>
      <div class="foot slim">
        {closed ? <p class="center-text quiet">{t('Day closed')} {money(closed.counted)}</p>
          : <button class="btn wide" disabled={!paid.length} onClick={() => go({ name: 'close' })}>{t('Close day')}</button>}
      </div>
    </>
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
    const c = { day: dayOf(), expected: s.cash, counted: inDrawer, total: s.total, orders: s.orders, closedAt: Date.now() }
    await db.closes.put(c)
    await printJobs(shop.printer === 'none' ? [] : [dayRows(shop, c, s)], { name: 'tabs' })
  }
  return (
    <div class="screen">
      <Top onBack={() => go({ name: 'tabs' })} />
      <main class="body">
        <h1 class="title big-title">{t('Count your cash')}</h1>
        <div class="rows">
          <div class="r"><span class="quiet">{t('Should be')}</span><span class="num">{money(s.cash)}</span></div>
          <div class="r"><span>{t('In drawer')}</span><span class="num">{counted ? money(inDrawer) : '—'}</span></div>
          {counted && diff !== 0 && <div class="r"><span class="quiet">{t(diff < 0 ? 'Short' : 'Extra')}</span><span class={diff < 0 ? 'num danger' : 'num'}>{money(Math.abs(diff))}</span></div>}
        </div>
        <Keypad value={counted} onChange={setCounted} />
      </main>
      <div class="foot stack">
        <button class="btn wide" disabled={!counted} onClick={close}>{t('Close and print')}</button>
        {openCount > 0 && <p class="notnow">{t(openCount === 1 ? '1 order not paid' : '{n} orders not paid', { n: openCount })}</p>}
      </div>
    </div>
  )
}
