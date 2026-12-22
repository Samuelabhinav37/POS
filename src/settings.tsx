import { useEffect, useRef, useState } from 'preact/hooks'
import { lastBackup } from './backup'
import { OpenBackup, saveBackup, saveSales, when } from './backup-view'
import { fromTime, HOURS, toTime } from './bookings'
import { CardsPane } from './cards-view'
import { CouponsPane } from './coupons-view'
import { db, type Shop, type Staff } from './db'
import { t } from './i18n'
import { toRate, validQr } from './menu'
import { getMode, setMode, type Mode } from './mode'
import { dayOf, emptyDraft, leaveOrder, servesFood } from './orders'
import { screensOf, tillsOf } from './link'
import { here, tillName } from './till'
import { DevicesPane } from './link-view'
import { canDrop, isOwner, peopleOf, putPerson, usesPins } from './people'
import { NewRecovery, PersonSheet, Roles } from './people-view'
import { connectPrinter, hasBluetooth, printerName } from './print/run'
import { kinds, testPrint } from './setup'
import { signOut, whyNot, wipe } from './sign'
import { SignIn } from './sign-view'
import { floorsOf, seats } from './tables'
import { Face, Icon, icons, Sheet, Switch, Top, useApp, useLive, useOnline, usePhone, type Section } from './ui'

const modes: [Mode, string][] = [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark'], ['day', 'Daylight']]
const nameOf = <K,>(list: readonly (readonly [K, string])[], key: K) => list.find(([k]) => k === key)![1]

// A name with its value beside it. Saved on leaving the field, also when the whole section goes away; a value that cannot be right is not saved.
export function Line({ label, value, save, check, suffix, left, children, ...rest }: {
  label: string; value: string; save: (v: string) => void; check?: (v: string) => string; suffix?: string; left?: boolean
  children?: preact.ComponentChildren; placeholder?: string; inputMode?: 'decimal' | 'numeric' | 'url' | 'tel' | 'email'; autocapitalize?: 'off'
}) {
  const [text, setText] = useState<string>()
  const [err, setErr] = useState('')
  const now = useRef({ text, value, save, check })
  now.current = { text, value, save, check }
  const commit = () => {
    const { text, value, save, check } = now.current, v = text?.trim()
    if (v === undefined) return ''
    const wrong = v === value ? '' : check?.(v) ?? ''
    if (!wrong && v !== value) save(v)
    return wrong
  }
  useEffect(() => () => { commit() }, [])
  return <>
    <div class="r" data-bad={!!err}>
      {!left && <span aria-hidden="true">{label}</span>}
      <input class={left ? 'in left' : 'in'} aria-label={label} aria-invalid={!!err} value={text ?? value} {...rest}
        onInput={(e) => { setText(now.current.text = e.currentTarget.value); setErr('') }}
        onBlur={() => { const wrong = commit(); if (wrong) setTimeout(() => setErr(now.current.text === undefined ? '' : wrong), 300); else setText(undefined) }} // the message moves what is below it, so not in the middle of the tap that left the field
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { setText(now.current.text = undefined); setErr('') } }} />
      {suffix && <span class="quiet">{suffix}</span>}
      {children}
    </div>
    {err && <p class="err" role="alert">{err}</p>}
  </>
}

const Pick = <K extends string>({ label, list, value, onPick, off, four }: { label: string; list: readonly (readonly [K, string])[]; value: K; onPick: (k: K) => void; off?: (k: K) => boolean; four?: boolean }) => (
  <div class={four ? 'choose set-four' : 'choose three'} role="group" aria-label={label}>{list.map(([k, name]) => <button aria-pressed={value === k} disabled={off?.(k)} onClick={() => onPick(k)}>{t(name)}</button>)}</div>
)
const Toggle = ({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) => (
  <div class="r"><span>{label}</span><Switch on={on} label={label} onChange={onChange} /></div>
)

function ShopPane() {
  const { shop, setShop, draft, setDraft } = useApp()
  const pick = async (kind: Shop['kind']) => {
    if (kind === shop.kind) return
    await leaveOrder(draft) // an order that is open waits under Orders
    setDraft(emptyDraft())
    const food = servesFood({ kind })
    await setShop({ kind, ...(food !== servesFood(shop) && { kitchen: food }) })
  }
  return <>
    <Pick four label={t('What do you sell?')} list={kinds} value={shop.kind} onPick={pick} />
    <div class="rows">
      <Line label={t('Name')} value={shop.name} save={(name) => setShop({ name })} check={(v) => (v ? '' : t('Enter a shop name'))} />
      <Line label={t('Address')} placeholder={t('On receipts')} value={shop.address} save={(address) => setShop({ address })} />
    </div>
  </>
}

function PayPane() {
  const { shop, setShop } = useApp()
  return <>
    <h3 class="sec">{t('Cards')}</h3>
    <CardsPane />
    <h3 class="sec">{t('Every payment')}</h3>
    <div class="rows">
      <Line label={t('Sales tax')} inputMode="decimal" suffix="%" value={String(shop.taxRate)} save={(v) => setShop({ taxRate: toRate(v)! })} check={(v) => (toRate(v) === null ? t('Enter sales tax, 0 if none') : '')} />
      <Toggle label={t('Ask for a tip')} on={shop.tips ?? shop.kind !== 'shop'} onChange={(tips) => setShop({ tips })} />
    </div>
    <div class="rows">
      <Line label={t('QR payment link')} placeholder={t('Like Venmo')} inputMode="url" autocapitalize="off" value={shop.qr} save={(qr) => setShop({ qr })} check={(v) => (!v || validQr(v) ? '' : t('Payment link starts with https://'))} />
    </div>
  </>
}

const printers = [['none', 'No printer'], ['bluetooth', 'Bluetooth'], ['system', 'This device']] as const
function PrintPane() {
  const { shop, setShop, toast } = useApp()
  const [name, setName] = useState('')
  const [err, setErr] = useState('')
  useEffect(() => { printerName().then(setName) }, [])
  const missing = () => setErr(t('Printer not found'))
  const connect = () => { setErr(''); connectPrinter().then(setName, missing) }
  const test = () => { setErr(''); testPrint(shop).then(() => toast(t('Sent to the printer')), missing) }
  return <>
    <Pick label={t('Print with')} list={printers} value={shop.printer} off={(p) => p === 'bluetooth' && !hasBluetooth()} onPick={(printer) => { setErr(''); setShop({ printer }) }} />
    {shop.printer !== 'none' && <div class="rows">
      {shop.printer === 'bluetooth' && <div class="r"><span>{name || t('Bluetooth printer')}</span>{name ? <span class="tag">{t('Connected')}</span> : <button class="btn sm" onClick={connect}>{t('Connect')}</button>}</div>}
      <div class="r"><span>{t('Paper')}</span><span class="pills tight">{([58, 80] as const).map((paper) => <button class="pill" aria-pressed={shop.paper === paper} onClick={() => setShop({ paper })}>{paper} mm</button>)}</span></div>
    </div>}
    {servesFood(shop) && <div class="rows"><Toggle label={t('Send orders to the kitchen')} on={shop.kitchen} onChange={(kitchen) => setShop({ kitchen })} /></div>}
    {shop.printer !== 'none' && <button class="btn wide soft" onClick={test}>{t('Test print')}</button>}
    {err && <p class="err" role="alert">{err}</p>}
  </>
}

function TablesPane() {
  const { shop, draft, setDraft, setTab, setLayout } = useApp()
  const edit = async () => { await leaveOrder(draft); setDraft(emptyDraft()); setLayout(true); setTab('Sell') }
  return <>
    <div class="rows"><div class="r"><span>{t('Tables')}</span><span class="num">{seats(floorsOf(shop)).length}</span></div></div>
    <button class="btn wide soft" onClick={edit}>{t('Edit layout')}</button>
  </>
}

function EditPerson({ id }: { id: string }) {
  const { shop, setShop, setSheet, toast } = useApp()
  const people = peopleOf(shop), p = people.find((x) => x.id === id)
  const busy = useLive(async () => (await db.bookings.where('day').aboveOrEqual(dayOf()).toArray()).some((b) => b.staff === id && (b.status === 'booked' || b.status === 'here')))
  const close = () => setSheet(undefined)
  if (!p) return null
  const change = (x: Partial<Staff>) => setShop((s) => ({ staff: putPerson(s, { id, ...x }) }))
  const only = !canDrop(people, p)
  return (
    <Sheet onClose={close} label={p.name}>
      <h2 class="h">{p.name}</h2>
      <div class="rows on-page" style="margin:16px 0 10px"><Line label={t('Name')} value={p.name} save={(name) => change({ name })} check={(v) => (v ? '' : t('Enter a name'))} /></div>
      <Roles value={p.role} off={only} onPick={(role) => change({ role })} />
      <div class="rows on-page" style="margin-top:10px">
        <button class="r" onClick={() => setSheet(<PersonSheet person={p} onClose={close} />)}><span>{t(p.pin ? 'Change PIN' : 'Add PIN')}</span><Icon d={icons.next} size={18} /></button>
        {isOwner(p) && p.pin && <button class="r" onClick={() => setSheet(<NewRecovery onClose={close} />)}><span>{t('New recovery code')}</span><Icon d={icons.next} size={18} /></button>}
        <button class="r danger" disabled={only || people.length < 2 || busy !== false} onClick={() => { change({ gone: true }); close(); toast(t('{name} removed', { name: p.name }), () => change({ gone: false })) }}><span>{t(busy ? 'Remove, after their bookings' : 'Remove')}</span></button>
      </div>
    </Sheet>
  )
}

function PeoplePane() {
  const { shop, setShop, setSheet } = useApp()
  const people = peopleOf(shop), pins = usesPins(people)
  const [hours, setHours] = useState((shop.hours ?? HOURS).map(toTime))
  const [err, setErr] = useState('')
  const time = (i: number, v: string) => {
    const next = hours.map((h, j) => (j === i ? v : h)), [a, b] = next.map(fromTime)
    setHours(next)
    const wrong = a === null || b === null || b - a < 60
    setErr(wrong ? t('Closing time comes after opening time') : '')
    if (!wrong) setShop({ hours: [a!, b!] })
  }
  return <>
    <div class="rows">{people.map((p) => (
      <button class="r" key={p.id} aria-label={`${t('Edit')} ${p.name}`} onClick={() => setSheet(<EditPerson id={p.id} />)}><Face name={p.name} /><span class="grow">{p.name}</span><span class="quiet">{t(pins && !p.pin ? 'No PIN' : isOwner(p) ? 'Owner' : 'Staff')}</span><Icon d={icons.next} size={18} /></button>
    ))}</div>
    <button class="btn wide" onClick={() => setSheet(<PersonSheet onClose={() => setSheet(undefined)} />)}><Icon d={icons.plus} size={20} />{t('Add person')}</button>
    {shop.kind === 'salon' && <div class="rows">
      {['Open from', 'Until'].map((l, i) => <div class="r"><span aria-hidden="true">{t(l)}</span><input class="tm" type="time" step={1800} aria-label={t(l)} value={hours[i]} onInput={(e) => time(i, e.currentTarget.value)} /></div>)}
    </div>}
    {err && <p class="err" role="alert">{err}</p>}
  </>
}

// The question before something that is hard to go back on
function Sure({ title, rows, danger, run }: { title: string; rows: [string, string][]; danger?: boolean; run: () => Promise<unknown> }) {
  const { setSheet } = useApp()
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  return <Sheet label={title} onClose={() => setSheet(undefined)}>
    <h2 class="h">{title}</h2>
    <div class="rows on-page" style="margin:16px 0">{rows.map(([a, b]) => <div class="r"><span>{a}</span><span>{b}</span></div>)}</div>
    {err && <p class="err" role="alert" style="margin:0 0 16px">{err}</p>}
    <button class={danger ? 'btn wide stop-btn' : 'btn wide'} disabled={busy} onClick={() => { setBusy(true); run().then(() => setSheet(undefined), (e) => { setBusy(false); setErr(t(whyNot(e))) }) }}>{title}</button>
  </Sheet>
}

function OnlineCopy() {
  const { setSheet, toast } = useApp()
  const me = useLive(async () => (await db.link.get('me')) ?? null), left = useLive(() => db.outbox.count())
  const online = useOnline()
  if (me === undefined) return null
  if (!me?.email) return <>
    <button class="btn wide" disabled={!online} onClick={() => setSheet(<SignIn title={t('Online backup')} onClose={() => setSheet(undefined)} onUp={() => { setSheet(undefined); toast(t('Online backup is on')) }} />)}><Icon d={icons.cloud} size={20} />{t('Turn on online backup')}</button>
    {!online && <p class="quiet center-text">{t('Needs internet')}</p>}
  </>
  return <div class="rows">
    <div class="r"><span>{t('Online copy')}</span>{!me.on ? <span class="danger">{t('Waiting for internet')}</span> : <span>{t(left ? 'Saving' : 'Up to date')}</span>}</div>
    {me.sale && <div class="r"><span>{t('Last sale saved')}</span><span>{when(me.sale)}</span></div>}
    <div class="r signed"><span>{t('Signed in as')}</span><span class="clip">{me.email}</span></div>
  </div>
}
function LeaveOnline() {
  const { setSheet, toast, tills, shop } = useApp()
  const others = tills.filter((d) => d.name !== here.till).map((d) => tillName(shop, d.name!))
  const signed = useLive(async () => !!(await db.link.get('me'))?.email)
  if (!signed) return null
  const stay: [string, string] = [t('Sales on this device'), t('Stay here')]
  return <div class="rows">
    <button class="r" onClick={() => setSheet(<Sure title={t('Sign out')} rows={[others.length ? [t('This till'), t('Stops sharing')] : [t('Online copy'), t('Stops updating')], ...others.map((n): [string, string] => [n, t('Keeps working')]), stay]} run={() => signOut().then(() => toast(t('Signed out')))} />)}><span>{t('Sign out')}</span><Icon d={icons.next} size={18} /></button>
    <button class="r danger" onClick={() => setSheet(<Sure danger title={t('Delete the online copy')} rows={[[t('Online copy'), t('Deleted')], ...others.map((n): [string, string] => [n, t('Has to sign in again')]), stay]} run={() => wipe().then(() => toast(t('Online copy deleted')))} />)}><span>{t('Delete the online copy')}</span></button>
  </div>
}

function BackupPane() {
  const { shop, setShop, toast } = useApp()
  const last = useLive(async () => (await lastBackup()) ?? 0)
  return <>
    <OnlineCopy />
    <h3 class="sec">{t('On this device')}</h3>
    <div class="rows">
      <div class="r"><span>{t('Last backup')}</span><span class={last === 0 ? 'danger' : ''}>{last === undefined ? '' : last ? when(last) : t('Never')}</span></div>
      <Toggle label={t('Every time you close the day')} on={shop.autoBackup ?? true} onChange={(autoBackup) => setShop({ autoBackup })} />
    </div>
    <button class="btn wide soft" onClick={() => saveBackup().then(() => toast(t('Backed up')), () => {})}>{t('Back up now')}</button>
    <div class="rows">
      <OpenBackup class="r">{t('Open a backup')}</OpenBackup>
      <button class="r" onClick={saveSales}><span>{t('All sales as a spreadsheet')}</span><Icon d={icons.next} size={18} /></button>
    </div>
    <LeaveOnline />
  </>
}

function LookPane() {
  const [mode, set] = useState(getMode)
  return <Pick four label={t('Look')} list={modes} value={mode} onPick={(m) => { setMode(m); set(m) }} />
}

const panes: Record<Section, () => preact.JSX.Element | null> = { shop: ShopPane, pay: PayPane, coupons: CouponsPane, print: PrintPane, devices: DevicesPane, tables: TablesPane, people: PeoplePane, backup: BackupPane, look: LookPane }

// A list of sections and the one that is open; on a phone one after the other. There is no Save button.
export function Settings() {
  const { shop, setTab, section, setSection } = useApp()
  const phone = usePhone()
  const last = useLive(async () => (await lastBackup()) ?? 0)
  const people = peopleOf(shop).map((p) => p.name).join(', ')
  const coupons = useLive(() => db.coupons.filter((c) => !c.stopped).count())
  const devices = useLive(async () => { const me = await db.link.get('me'); return screensOf(me).length + Math.max(1, me?.email ? tillsOf(me).length : 1) })
  const groups: [Section, string, string, string][][] = [[
    ['shop', 'Your shop', icons.shop, t(nameOf(kinds, shop.kind))],
    ['pay', 'Payments', icons.cash, t('{n}% tax', { n: shop.taxRate })],
    ['coupons', 'Coupons', icons.tag, String(coupons ?? '')],
    ['print', 'Printing', icons.print, t(nameOf(printers, shop.printer))],
    ['devices', 'Devices', icons.dev, String(devices ?? '')],
    ...(shop.kind === 'restaurant' ? [['tables', 'Tables', icons.tables, String(seats(floorsOf(shop)).length)] as [Section, string, string, string]] : []),
    ['people', shop.kind === 'salon' ? 'People and hours' : 'People', icons.people, people],
  ], [
    ['backup', 'Backup', icons.box, last === undefined ? '' : last ? when(last) : t('Never')],
    ['look', 'Look', icons.look, t(nameOf(modes, getMode()))],
  ]]
  const open = groups.flat().find(([k]) => k === section) ?? (phone ? undefined : groups[0][0])
  const Pane = open && panes[open[0]]
  return (
    <main class="page">
      <Top title={t(phone && open ? open[1] : 'Settings')} onBack={phone ? () => (open ? setSection(undefined) : setTab('Menu')) : undefined} />
      <div class="set">
        {!(phone && open) && <div class="set-list">{groups.map((g) => <div class="rows">{g.map(([k, name, d, v]) => (
          <button class="r" aria-label={t(name)} aria-current={!phone && open?.[0] === k ? 'true' : undefined} onClick={() => setSection(k)}><Icon d={d} size={20} /><span class="n">{t(name)}</span><span class="v">{v}</span><Icon d={icons.next} size={18} /></button>
        ))}</div>)}</div>}
        {Pane && <section class="pane" key={open[0]} aria-label={t(open[1])}>{!phone && <h2 class="h">{t(open[1])}</h2>}<Pane /></section>}
      </div>
    </main>
  )
}
