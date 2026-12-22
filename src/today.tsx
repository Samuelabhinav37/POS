import { useState } from 'preact/hooks'
import { saveBackup } from './backup-view'
import { readerOf } from './cards'
import { db } from './db'
import { t } from './i18n'
import { money, toCents } from './menu'
import { CashSheet } from './order-sheets'
import { closeId, dayOf, drawer, lastDays, salesOf, setStart } from './orders'
import { personName, soldBy } from './people'
import { dayCsv, dayRows, dayStats } from './print/receipts'
import { taxByRate } from './tax'
import { here, mine as thisTill, noOf, tillName, tillOf, tillOfBill } from './till'
import { EditCell, Icon, icons, Kbd, Keypad, Top, saveFile, useApp, useLive } from './ui'

const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`
const timeOf = (at: number, day: boolean) => new Date(at).toLocaleString('en-US', { ...(day && { month: 'short', day: 'numeric' }), hour: 'numeric', minute: '2-digit' })
const dayLabel = (d: string) => new Date(`${d}T12:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

// `till` = only what that one took
const load = async (days: string[], till?: string) => {
  const by = (x: { till?: string }) => !till || tillOf(x) === till
  const [since, refunds, waste, open, out, cards, voids] = await Promise.all([
    db.orders.where('day').aboveOrEqual(days[0]).toArray().then((all) => all.filter((o) => o.status === 'paid')), // much faster than asking one by one
    db.refunds.where('day').anyOf(days).filter(by).toArray(),
    db.moves.where('day').anyOf(days).filter((m) => m.kind === 'waste').toArray(),
    db.orders.where('status').equals('open').toArray(),
    db.cardMoves.where('day').anyOf(days).filter((m) => m.kind === 'cash').toArray(),
    db.cards.toArray(),
    db.voids.where('day').anyOf(days).filter(by).toArray(),
  ])
  const from = (await db.orders.bulkGet([...new Set(refunds.map((r) => r.orderId))])).filter((o) => o !== undefined)
  const paid = since.filter((o) => days.includes(o.day) && by({ till: tillOfBill(o.billNo) }))
  // A part paid on one day counts there, also when the rest of the bill came in on another
  const taken = [...since, ...open].flatMap((o) => (o.payments ?? []).filter((p) => by(p) && days.includes(p.at ? dayOf(new Date(p.at)) : o.day)))
  return { paid, refunds, taxes: taxByRate(paid, refunds, from), waste, taken, voids: voids.sort((a, b) => b.at - a.at), s: dayStats(paid, refunds, taken), cards: cards.length && !till ? { out: out.reduce((s, m) => s - m.n, 0), owed: cards.reduce((s, c) => s + c.balance, 0) } : undefined }
}

// What should be in every drawer today
const drawers = async (letters: string[]) => Promise.all(letters.map(async (till) => ({ till, should: (await drawer(dayOf(), till)).sum + (await load([dayOf()], till)).s.cash })))

// Staff can count the drawer; what was sold is for the owner
export function StaffToday() {
  const { go, letIn } = useApp()
  const closed = useLive(async () => !!(await db.closes.get(closeId(dayOf()))))
  return (
    <main class="page">
      <Top title={t('Today')} />
      <div class="body" style="display:flex"><div class="closed">
        {closed === false && <button class="btn wide" onClick={() => go({ name: 'close' })}>{t('Close day')}</button>}
        <button class="btn wide soft" onClick={() => letIn('Today', t('Owner PIN to see sales'))}><Icon d={icons.lock} size={20} />{t('See sales')}</button>
      </div></div>
    </main>
  )
}

export function TodayTab() {
  const { go, setSheet, shop, tills } = useApp()
  const [pick, setTill] = useState<string>()
  const till = tills.some((d) => d.name === pick) ? pick : undefined, at = tills.length ? till : here.till // the till whose drawer is shown
  const [span, setSpan] = useState(1)
  const [allOff, setAllOff] = useState(false)
  const days = lastDays(span)
  const data = useLive(() => load(days, till), [span, days[span - 1], till])
  const cash = useLive(async () => (at ? { at, ...await drawer(dayOf(), at) } : undefined), [at])
  const each = useLive(async () => (at ? undefined : drawers(tills.map((d) => d.name!))), [at, tills.length])
  const closed = useLive(async () => at && db.closes.get(closeId(dayOf(), at)), [at]) || undefined
  const mine = useLive(() => db.closes.get(closeId(dayOf())))
  const { paid, refunds, taxes, waste, taken, voids, s, cards } = data ?? { paid: [], refunds: [], taxes: [], waste: [], taken: [], voids: [], s: dayStats([]), cards: undefined }
  // One bar per hour today, 7 am to 10 pm and stretched when a sale falls outside it; one per day otherwise
  const sold = paid.map((o) => new Date(o.paidAt!).getHours())
  const from = Math.min(7, ...sold), to = Math.max(22, ...sold)
  const sum = (hit: (i: number) => boolean) => paid.reduce((x, o, i) => x + (hit(i) ? salesOf(o) : 0), 0)
  const bars = span === 1 ? Array.from({ length: to - from + 1 }, (_, h) => sum((i) => sold[i] === from + h)) : days.map((d) => sum((i) => paid[i].day === d))
  const ends = span === 1 ? [hourLabel(from), hourLabel(to)] : [dayLabel(days[0]), t('Today')]
  const peak = Math.max(1, ...bars)
  const thrown = new Map<string, number>()
  waste.forEach((m) => thrown.set(m.name, (thrown.get(m.name) ?? 0) - m.n))
  const lost = waste.reduce((x, m) => x - m.n * (m.cost ?? 0), 0)
  const row = (label: string, n: number) => <div class="r"><span>{t(label)}</span><span class="num">{money(n)}</span></div>
  const sellers = soldBy(paid, refunds)
  const any = paid.length > 0 || refunds.length > 0
  return (
    <main class="page">
      <Top title={t('Today')} right={<>
        {any && <button class="btn sm soft" onClick={() => saveFile(new File(['\ufeff' + dayCsv(paid, refunds, (id) => personName(shop, id))], `receipts-${span > 1 ? `${days[0]}-to-` : ''}${dayOf()}.csv`, { type: 'text/csv' })).catch(() => {})}>{t('Download CSV')}</button>}
        {!mine && span === 1 && <button class="btn sm" disabled={!tills.length && !any && !taken.length} onClick={() => go({ name: 'close' })}>{t('Close day')}</button>}
      </>} />
      <div class="pills groups">{[1, 7, 30].map((n) => <button class="pill" aria-pressed={span === n} onClick={() => setSpan(n)}>{n === 1 ? t('Today') : t('{n} days', { n })}</button>)}</div>
      {tills.length > 0 && <div class="pills groups">{[undefined, ...tills.map((d) => d.name!)].map((x) => <button class="pill" aria-pressed={till === x} onClick={() => setTill(x)}>{x ? tillName(shop, x) : t('All tills')}</button>)}</div>}
      <div class="body halves">
        <section>
          <div class="card">
            <div class="kpis">
              <div><small>{t('Sales')}</small><b class="num">{money(s.total)}</b></div>
              <div><small>{t('Orders')}</small><b class="num">{s.orders}</b></div>
              <div><small>{t('Average order')}</small><b class="num">{money(s.orders ? Math.round(paid.reduce((x, o) => x + salesOf(o), 0) / s.orders) : 0)}</b></div>
              {s.profit !== undefined && <div><small>{t(s.allCosted ? 'You keep' : 'You keep, items with a cost')}</small><b class="num">{money(s.profit)}</b></div>}
            </div>
            <div class="bars" role="img" aria-label={t(span === 1 ? 'Sales by hour' : 'Sales by day')}>{bars.map((v) => <i data-peak={v === peak} style={{ height: `${Math.max(3, (v / peak) * 100)}%` }} />)}</div>
            <div class="between quiet small" aria-hidden="true"><span>{ends[0]}</span><span>{ends[1]}</span></div>
          </div>
          {s.top.length > 0 && <>
            <h2 class="sec">{t('Best sellers')}</h2>
            <div class="rows">{s.top.map(([name, n]) => <div class="r"><span>{name}</span><span class="num">{n}</span></div>)}</div>
          </>}
        </section>
        <section>
          {sellers.some(([id]) => id) && <>
            <h2 class="sec first">{t('Sold by')}</h2>
            <div class="rows">{sellers.map(([id, n]) => row(personName(shop, id) ?? 'No name', n))}</div>
          </>}
          <h2 class={sellers.some(([id]) => id) ? 'sec' : 'sec first'}>{t('Money')}</h2>
          <div class="rows">
            {(s.card !== 0 || !!readerOf(shop)) && row('Card', s.card)}{row('Cash', s.cash)}{row('QR', s.qr)}{s.gift !== 0 && row('Gift cards used', s.gift)}
            {s.tips > 0 && s.tips !== s.cardTips && row('Tips', s.tips)}{s.cardTips > 0 && row('Tips on cards', s.cardTips)}{s.discounts > 0 && row('Discounts', s.discounts)}{s.refunds > 0 && row('Refunds', s.refunds)}
          </div>
          {taxes.length > 0 && <>
            <h2 class="sec">{t('Tax')}</h2>
            <div class="rows">{taxes.map((x) => <div class="r"><span>{x.rate ? `${x.rate}%` : t('No tax')}<small>{t('On {n}', { n: money(x.on) })}</small></span><span class="num">{money(x.tax)}</span></div>)}</div>
          </>}
          {cards && <>
            <h2 class="sec">{t('Gift cards')}</h2>
            <div class="rows">{row('Sold', s.giftSold)}{cards.out > 0 && row('Paid out in cash', cards.out)}{row('Still to be spent', cards.owed)}</div>
          </>}
          {span === 1 && each && <>
            <h2 class="sec">{t('Cash drawers')}</h2>
            <div class="rows">{each.map((d) => <div class="r"><span>{t('{till} should have', { till: tillName(shop, d.till) })}</span><span class="num">{money(d.should)}</span></div>)}</div>
          </>}
          {span === 1 && cash?.at === at && cash && <>
            <h2 class="sec">{t('Cash drawer')}</h2>
            <div class="rows on-page">
              <div class="r"><span>{t('Started with')}</span>{at !== here.till ? <span class="num">{money(cash.start)}</span> : <EditCell label={t('Started with')} before="$" inputMode="decimal" value={(cash.start / 100).toFixed(2)} save={(v) => { const c = toCents(v || '0'); return c !== null && setStart(c) }} />}</div>
              {cash.moves.map((m) => row(m.what || (m.amount < 0 ? 'Cash out' : 'Cash in'), m.amount))}
              {row('Should be', cash.sum + s.cash)}
              {closed && row(personName(shop, closed.by) ? t('Counted by {name}', { name: personName(shop, closed.by)! }) : 'Counted at close', closed.counted)}
            </div>
            {at === here.till && <button class="btn wide soft" style="margin-top:10px" onClick={() => setSheet(<CashSheet />)}>{t('Cash in or out')}</button>}
          </>}
          {voids.length > 0 && <>
            <h2 class="sec">{t('Taken off orders')}</h2>
            <div class="rows">
              {voids.slice(0, allOff ? undefined : 5).map((v) => {
                const by = personName(shop, v.by), ok = [...new Set(v.lines.map((l) => personName(shop, l.ok)))].filter(Boolean).join(', ')
                return <div class="r" key={v.id}>
                  <span>{v.all && `${t('Order #{n} deleted', { n: noOf(v) })}: `}{v.lines.map((l) => `${l.qty > 1 ? `${l.qty} ` : ''}${l.name}`).join(', ')}
                    <small>{timeOf(v.at, span > 1)}{by && `, ${by}`}{ok && `, ${t('approved by {ok}', { ok })}`}</small></span>
                  <span class="num">{money(v.lines.reduce((x, l) => x + l.price * l.qty, 0))}</span>
                </div>
              })}
            </div>
            {voids.length > 5 && <button class="textbtn" onClick={() => setAllOff(!allOff)}>{allOff ? t('Show less') : t('Show all {n}', { n: voids.length })}</button>}
          </>}
          {thrown.size > 0 && <>
            <h2 class="sec">{t('Thrown away')}</h2>
            <div class="rows">{[...thrown].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, n]) => <div class="r"><span>{name}</span><span class="num">{n}</span></div>)}{lost > 0 && row('Cost', lost)}</div>
          </>}
        </section>
      </div>
    </main>
  )
}

export function CloseDay() {
  const { shop, go, printJobs, me, may, tills } = useApp()
  const many = tills.length > 0, name = tillName(shop, here.till)
  const full = may('Today') // staff only count: seeing what should be there is seeing the day's sales
  const data = useLive(() => load([dayOf()], many ? here.till : undefined), [many])
  const cash = useLive(() => drawer(dayOf()))
  const others = useLive(async () => Promise.all(tills.filter((d) => d.name !== here.till).map(async (d) => ({ till: d.name!, closed: !!(await db.closes.get(closeId(dayOf(), d.name!))) }))), [tills.length]) ?? []
  const openCount = useLive(() => db.orders.where('status').equals('open').count()) ?? 0
  const [counted, setCounted] = useState('')
  if (!data || !cash) return null
  const { s } = data
  const expected = cash.sum + s.cash
  const inDrawer = toCents(counted) ?? 0
  const diff = inDrawer - expected
  const close = async () => {
    if (!counted) return
    const c = { day: closeId(dayOf()), till: thisTill(), expected, counted: inDrawer, total: s.total, orders: s.orders, closedAt: Date.now(), by: me?.id }
    await db.closes.put(c)
    if (shop.autoBackup ?? true) await saveBackup().catch(() => {}) // closed without saving: Backup still shows the older date
    await printJobs(!full || shop.printer === 'none' ? [] : [dayRows(shop, c, s, cash)], { name: 'tabs' })
  }
  return (
    <div class="screen two">
      <Top onBack={() => go({ name: 'tabs' })} title={t('Count your cash')} />
      <main class="body">
        <div>
          <div class="rows">
            {full && <div class="r"><span class="quiet">{t('Should be')}</span><span class="num">{money(expected)}</span></div>}
            <div class="r"><span class="quiet">{t('In drawer')}</span><span class="num">{counted ? money(inDrawer) : '—'}</span></div>
            {others.map((d) => <div class="r"><span class="quiet">{tillName(shop, d.till)}</span><span>{t(d.closed ? 'Closed' : 'Still open')}</span></div>)}
          </div>
          {full && <div class="amount" aria-live="polite">
            <div class={counted && diff < 0 ? 'huge danger' : 'huge'}>{counted ? money(Math.abs(diff)) : '—'}</div>
            <p class="quiet">{!counted ? t('Difference') : t(diff < 0 ? 'Short' : diff > 0 ? 'Extra' : 'Matches')}</p>
          </div>}
          {openCount > 0 && <p class="hint">{t(openCount === 1 ? '1 order not paid' : '{n} orders not paid', { n: openCount })}</p>}
        </div>
        <Keypad value={counted} onChange={setCounted} onEnter={close} />
      </main>
      <div class="foot"><button class="btn wide" disabled={!counted} onClick={close}>{t(!full || shop.printer === 'none' ? (many ? 'Close {till}' : 'Close day') : many ? 'Close {till} and print' : 'Close and print', { till: name })}<Kbd>Enter</Kbd></button></div>
    </div>
  )
}
