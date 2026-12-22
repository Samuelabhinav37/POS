import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { clock, firstFree, fromTime, HOURS, minutesNow, saveBooking, staffOf, toTime } from './bookings'
import { db, type Booking, type Item, type Staff } from './db'
import { t } from './i18n'
import { money } from './menu'
import { addLine, dayOf, draftOf, emptyDraft } from './orders'
import { PaidBar } from './pay'
import { Field } from './setup'
import { Icon, icons, Sheet, Top, useApp, useLive, useWide } from './ui'

const HOUR = 88 // px
const MINS = 30 // until the shop says how long a service takes
const move = (day: string, by: number) => { const d = new Date(`${day}T12:00`); d.setDate(d.getDate() + by); return dayOf(d) }
const nice = (day: string) => new Date(`${day}T12:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
const phone = matchMedia('(max-width:759px)')
// Items with a time are the services; before any has one, everything can be booked
const loadServices = async () => { const all = await db.items.orderBy('sort').filter((i) => !i.hidden && !i.of).toArray(); const timed = all.filter((i) => i.mins); return timed.length ? timed : all }

export function Calendar() {
  const { shop, setDraft, setSheet } = useApp()
  const [day, setDay] = useState(() => dayOf())
  const [narrow, setNarrow] = useState(phone.matches)
  const [now, setNow] = useState(minutesNow)
  useEffect(() => {
    const i = setInterval(() => setNow(minutesNow()), 30_000), change = () => setNarrow(phone.matches)
    phone.addEventListener('change', change)
    return () => { clearInterval(i); phone.removeEventListener('change', change) }
  }, [])
  const list = useLive(async () => (await db.bookings.where('day').equals(day).toArray()).filter((b) => b.status !== 'noshow'), [day])
  const services = useLive(loadServices) ?? []
  const working = staffOf(shop).filter((p) => !p.gone)
  const people = staffOf(shop).filter((p) => !p.gone || list?.some((b) => b.staff === p.id))
  const [one, setOne] = useState<string>()
  const who = people.find((p) => p.id === one) ?? people[0]
  const shown = narrow ? [who] : people
  const today = day === dayOf()
  const [opens, closes] = shop.hours ?? HOURS
  // A booking outside opening hours stretches the day
  const from = Math.floor(Math.min(opens, ...(list ?? []).map((b) => b.at)) / 60) * 60, to = Math.ceil(Math.max(closes, ...(list ?? []).map((b) => b.at + b.mins)) / 60) * 60
  const y = (min: number) => ((min - from) / 60) * HOUR
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { if (list && box.current) box.current.scrollTop = today ? y(now) - 160 : 0 }, [day, !!list])

  const book = (b: Partial<Booking>) => setSheet(<BookingForm booking={{ day, at: opens, staff: working[0]?.id, name: '', status: 'booked', ...b }} services={services} />)
  const walkIn = async () => {
    const mins = services[0]?.mins ?? MINS
    const all = await db.bookings.where('day').equals(dayOf()).toArray()
    const free = firstFree(all, narrow && who ? [who, ...working.filter((p) => p !== who)].filter((p) => !p.gone) : working, minutesNow(), mins, 24 * 60)
    setDay(dayOf())
    book({ day: dayOf(), ...(free ?? { at: minutesNow() }), name: t('Walk-in'), status: 'here' })
  }
  return (
    <main class="page">
      <Top title={nice(day)} right={<>
        <button class="btn sm soft" onClick={() => setDraft({ ...emptyDraft(), till: true })}>{t('Sell')}</button>
        <button class="btn sm" disabled={!services.length || !working.length} onClick={walkIn}>{t('Walk-in')}</button>
      </>} />
      <div class="pills groups">
        <button class="iconbtn paper" aria-label={t('Day before')} onClick={() => setDay(move(day, -1))}><Icon d={icons.back} size={20} /></button>
        <button class="pill" aria-pressed={today} onClick={() => setDay(dayOf())}>{t('Today')}</button>
        <button class="iconbtn paper" aria-label={t('Day after')} onClick={() => setDay(move(day, 1))}><Icon d={icons.next} size={20} /></button>
        {narrow && people.length > 1 && people.map((p) => <button class="pill" aria-pressed={who === p} onClick={() => setOne(p.id)}>{p.name}</button>)}
        <button class="pill" onClick={() => setSheet(<PeopleSheet />)}>{t('People')}</button>
      </div>
      <div class="cal" ref={box}>
        <div class="cal-in" style={{ gridTemplateColumns: `64px repeat(${shown.length},minmax(${narrow ? 0 : 140}px,1fr))` }}>
          {!narrow && <><div class="who" />{shown.map((p) => <div class="who">{p.name}</div>)}</>}
          <div class="hrs" style={{ height: `${y(to)}px` }}>{Array.from({ length: (to - from) / 60 - 1 }, (_, i) => <span class="num" style={{ top: `${(i + 1) * HOUR}px` }}>{clock(from + (i + 1) * 60)}</span>)}</div>
          {shown.map((p) => (
            <div class="col" style={{ height: `${y(to)}px` }}>
              {!p.gone && Array.from({ length: (to - from) / 30 }, (_, i) => from + i * 30).map((at) => (
                <button class="slot" style={{ top: `${y(at)}px` }} aria-label={`${t('Book')} ${p.name} ${clock(at)}`} disabled={!services.length} onClick={() => book({ staff: p.id, at })} />
              ))}
              {list?.filter((b) => b.staff === p.id).map((b) => (
                <button class="ap" data-st={b.status} data-short={b.mins < 45} style={{ top: `${y(b.at) + 1}px`, height: `${Math.max(42, (b.mins / 60) * HOUR - 2)}px` }}
                  aria-label={`${b.name}, ${b.service}, ${clock(b.at)}, ${p.name}`} onClick={() => setSheet(<BookingSheet id={b.id} services={services} />)}>
                  <b>{b.name}</b><small>{b.service}</small>
                </button>
              ))}
              {today && now > from && now < to && <i class="now" style={{ top: `${y(now)}px` }} />}
            </div>
          ))}
        </div>
      </div>
      <PaidBar />
    </main>
  )
}

function BookingSheet({ id, services }: { id: string; services: Item[] }) {
  const { shop, setSheet, setDraft, go, toast } = useApp()
  const wide = useWide()
  const b = useLive(() => db.bookings.get(id), [id])
  const item = useLive(async () => b && ((await db.items.get(b.itemId)) ?? null), [b?.itemId])
  if (!b) return null
  const close = () => setSheet(undefined)
  const change = () => setSheet(<BookingForm booking={b} services={services} />)
  const charge = async () => {
    const open = await db.orders.where('status').equals('open').filter((o) => o.booking === b.id).first() // kept for later before
    if (!open && !item) return change() // the service is no longer on the menu
    setDraft(open ? draftOf(open) : { ...emptyDraft(), lines: addLine([], item!), who: b.name, booking: b.id, till: true })
    close()
    if (!wide) go({ name: 'review' })
  }
  const noShow = async () => { await db.bookings.update(id, { status: 'noshow' }); close(); toast(t('{name} did not come', { name: b.name }), () => saveBooking(b).catch(() => toast(t('That time is taken now')))) }
  const cancel = async () => { await db.bookings.delete(id); close(); toast(t('Booking cancelled'), () => saveBooking(b).catch(() => toast(t('That time is taken now')))) }
  const receipt = async () => { const order = await db.orders.get(b.orderId!); if (order) { close(); go({ name: 'bill', order }) } }
  return (
    <Sheet onClose={close} label={b.name}>
      <h2 class="h">{b.name}</h2>
      <div class="rows on-page" style="margin:16px 0">
        <div class="r"><span>{b.service}</span>{item && <span class="num">{money(item.price)}</span>}</div>
        <div class="r"><span class="num">{t('{a} to {b}', { a: clock(b.at), b: clock(b.at + b.mins) })}</span><span>{staffOf(shop).find((p) => p.id === b.staff)?.name}</span></div>
      </div>
      {b.status === 'paid' ? <button class="btn wide soft" onClick={receipt}>{t('Receipt')}</button> : <>
        <button class="btn wide" data-focus onClick={charge}>{t('Charge')}</button>
        {b.status === 'booked' && <div class="choose" style="margin-top:10px">
          <button onClick={async () => { await db.bookings.update(id, { status: 'here' }); close() }}>{t('Arrived')}</button>
          <button onClick={noShow}>{t('No show')}</button>
        </div>}
        <button class="textbtn" onClick={change}>{t('Change')}</button>
        <button class="textbtn danger" onClick={cancel}>{t('Cancel booking')}</button>
      </>}
    </Sheet>
  )
}

function BookingForm({ booking: b, services }: { booking: Partial<Booking> & Pick<Booking, 'day' | 'at' | 'status'>; services: Item[] }) {
  const { shop, setSheet } = useApp()
  const people = staffOf(shop).filter((p) => !p.gone)
  const [name, setName] = useState(b.name ?? '')
  const [staff, setStaff] = useState(b.staff ?? people[0]?.id)
  const [time, setTime] = useState(toTime(b.at))
  const [day, setDay] = useState(b.day)
  const [pick, setPick] = useState(b.itemId ?? services[0]?.id)
  const [err, setErr] = useState('')
  const close = () => setSheet(undefined)
  const save = async () => {
    const s = services.find((i) => i.id === pick), at = fromTime(time)
    if (!s || at === null || !/^\d{4}-\d\d-\d\d$/.test(day)) return setErr(t('Pick a service and a time'))
    try {
      await saveBooking({ id: b.id ?? crypto.randomUUID(), day, at, mins: s.id === b.itemId ? b.mins! : s.mins ?? MINS, staff, itemId: s.id, service: s.name, name: name.trim() || t('Walk-in'), status: b.status })
      close()
    } catch (e) {
      const m = (e as Error).message
      setErr(m === 'busy' ? t('{name} is busy then', { name: people.find((p) => p.id === staff)?.name ?? '' }) : t(m))
    }
  }
  return (
    <Sheet onClose={close} label={t('Booking')}>
      <form onSubmit={(e) => { e.preventDefault(); save() }}>
        <h2 class="h">{t(b.id ? 'Change booking' : 'New booking')}</h2>
        <div class="stack on-page" style="margin:16px 0">
          <Field focus label={t('Name')} value={name} onInput={setName} />
          <div class="duo">
            <label class="field"><input type="date" aria-label={t('Day')} value={day} onInput={(e) => setDay(e.currentTarget.value)} /></label>
            <label class="field"><input type="time" step={900} aria-label={t('Time')} value={time} onInput={(e) => setTime(e.currentTarget.value)} /></label>
          </div>
        </div>
        {people.length > 1 && <div class="choose three" style="margin-bottom:16px" role="group" aria-label={t('With')}>{people.map((p) => <button type="button" aria-pressed={staff === p.id} onClick={() => setStaff(p.id)}>{p.name}</button>)}</div>}
        <div class="pills wrap" role="group" aria-label={t('Service')}>{services.map((s) => <button type="button" class="pill" aria-pressed={pick === s.id} onClick={() => setPick(s.id)}><span class="clip">{s.name}</span><small>{t('{n} min', { n: s.mins ?? MINS })}</small></button>)}</div>
        {err && <p class="err" role="alert">{err}</p>}
        <button class="btn wide" style="margin-top:16px">{t(b.id ? 'Save' : 'Book')}</button>
      </form>
    </Sheet>
  )
}

function PeopleSheet() {
  const { shop, setShop, setSheet } = useApp()
  const [list, setList] = useState<Staff[]>(staffOf(shop))
  const [hours, setHours] = useState((shop.hours ?? HOURS).map(toTime))
  const [err, setErr] = useState('')
  const busy = useLive(async () => new Set((await db.bookings.where('day').aboveOrEqual(dayOf()).toArray()).filter((b) => b.status === 'booked' || b.status === 'here').map((b) => b.staff))) ?? new Set()
  const close = () => setSheet(undefined)
  const here = list.filter((p) => !p.gone)
  const save = async () => {
    const [a, b] = hours.map(fromTime)
    if (a === null || b === null || b - a < 60) return setErr(t('Closing time comes after opening time'))
    const staff = list.map((p) => ({ ...p, name: p.name.trim() })).filter((p) => p.name)
    if (!staff.some((p) => !p.gone)) return setErr(t('Add at least one person'))
    await setShop({ ...shop, staff, hours: [a, b] })
    close()
  }
  return (
    <Sheet onClose={close} label={t('People')}>
      <form onSubmit={(e) => { e.preventDefault(); save() }}>
        <h2 class="h">{t('People')}</h2>
        <div class="stack on-page" style="margin:16px 0">
          {here.map((p, i) => (
            <div class="person" key={p.id}>
              <Field label={`${t('Person')} ${i + 1}`} placeholder={t('Name')} value={p.name} onInput={(name) => setList(list.map((x) => (x.id === p.id ? { ...x, name } : x)))} />
              <button type="button" class="iconbtn quiet" aria-label={`${t('Remove')} ${p.name}`} disabled={busy.has(p.id)} onClick={() => setList(list.map((x) => (x.id === p.id ? { ...x, gone: true } : x)))}><Icon d={icons.x} size={18} /></button>
            </div>
          ))}
          <button type="button" class="btn sm soft" onClick={() => setList([...list, { id: crypto.randomUUID(), name: '' }])}>{t('Add person')}</button>
          <div class="duo">
            {['Open from', 'Until'].map((l, i) => <label><span class="lab">{t(l)}</span><span class="field"><input type="time" step={1800} aria-label={t(l)} value={hours[i]} onInput={(e) => setHours(hours.map((h, j) => (j === i ? e.currentTarget.value : h)))} /></span></label>)}
          </div>
        </div>
        {err && <p class="err" role="alert" style="margin:0 0 16px">{err}</p>}
        <button class="btn wide">{t('Save')}</button>
      </form>
    </Sheet>
  )
}
