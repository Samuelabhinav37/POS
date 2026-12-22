import { useEffect, useRef, useState } from 'preact/hooks'
import { db, type Floor, type Order, type Table } from './db'
import { t } from './i18n'
import { money } from './menu'
import { draftOf, emptyDraft, leftOf } from './orders'
import { PaidBar } from './pay'
import { LockBtn } from './people-view'
import { FLOOR, fits, floorsOf, joinOrders, moveOrder, newTable, reshape, SHAPES } from './tables'
import { noOf } from './till'
import { pairOf, TillLine, useOpen } from './tills-view'
import { Icon, icons, Top, useApp, useKeys, useLive, useWide } from './ui'

const pct = (n: number, of: number) => `${(n / of) * 100}%`

export function Tables() {
  const { shop, setShop, setDraft, go, moving, setMoving, toast, layout: edit, setLayout: setEdit, floor, setFloor, approve } = useApp()
  const wide = useWide(), look = useOpen()
  const open = useLive(() => db.orders.where('status').equals('open').filter((o) => o.type === 'table').sortBy('createdAt')) ?? []
  const [drag, setDrag] = useState<Table>()
  const [sel, setSel] = useState<string>()
  const [past, setPast] = useState<Floor[][]>([]), [next, setNext] = useState<Floor[][]>([])
  const from = useRef({ x: 0, y: 0, unit: 1, moved: false })
  const [now, setNow] = useState(Date.now)
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 20_000); return () => clearInterval(i) }, [])
  const floors = floorsOf(shop)
  const f = floors.length < 2 ? 0 : floor < 0 && edit ? 0 : Math.min(floor, floors.length - 1)
  const here = floors[f]?.tables ?? [], picked = edit ? here.find((x) => x.name === sel) : undefined
  const at = (name: string) => open.filter((o) => o.table === name)
  const stateOf = (list: Order[]) => (!list.length ? 'free' : list.every((o) => o.billAt) ? 'bill' : 'busy')
  const count = (list: Table[], s: string) => list.filter((x) => !x.kind && stateOf(at(x.name)) === s).length
  const others = (name: string) => here.filter((x) => x.name !== name)

  // Every change is one step back
  const change = (list: Floor[]) => { setPast([...past, floors]); setNext([]); toast(''); setShop({ floors: list }) }
  const onFloor = (tables: Table[], name = floors[f].name) => change(floors.map((x, i) => (i === f ? { name, tables } : x)))
  const put = (was: string, tb: Table) => onFloor(here.map((x) => (x.name === was ? tb : x)))
  const step = (list: Floor[][], other: Floor[][], setList: typeof setPast, setOther: typeof setPast) => {
    const to = list.at(-1)
    if (!to) return
    setList(list.slice(0, -1)); setOther([...other, floors]); setSel(undefined); toast(''); setShop({ floors: to })
  }
  const undo = () => step(past, next, setPast, setNext), redo = () => step(next, past, setNext, setPast)
  const latest = useRef(undo)
  latest.current = undo // the button on the message presses the newest one
  const add = (shape: Parameters<typeof newTable>[2]) => {
    const tb = newTable(floors, f, shape)
    if (!tb) return toast(t('No room on this floor'))
    onFloor([...here, tb]); setSel(tb.name)
  }
  const remove = () => {
    if (!picked || at(picked.name).length) return
    onFloor(others(picked.name)); setSel(undefined)
    toast(t('{n} deleted', { n: picked.kind ? picked.name : `${t('Table')} ${picked.name}` }), () => latest.current())
  }
  const shape = (to: Pick<Table, 'w' | 'h' | 'round'>) => {
    const tb = reshape(picked!, to, others(picked!.name))
    if (tb) put(tb.name, tb); else toast(t('No room for that here, move it first'))
  }
  const done = () => { setEdit(false); setSel(undefined); setPast([]); setNext([]); toast('') }
  useKeys((e) => {
    if (e.key === 'Escape') { setMoving(undefined); setSel(undefined) }
    if (!edit || (e.target as Element).matches?.('input')) return
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove() }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); (e.shiftKey ? redo : undo)() }
  })

  const tap = async (tb: Table) => {
    const list = at(tb.name)
    if (!edit) toast('')
    if (edit) setSel(tb.name)
    else if (tb.kind) return
    else if (moving) {
      setMoving(undefined)
      try {
        const undo = list.length ? await joinOrders(moving.id, list[0].id) : await moveOrder(moving.id, tb.name)
        toast(t(list.length ? 'Joined with table {n}' : 'Moved to table {n}', { n: tb.name }), undo)
      } catch (e) { toast(t((e as Error).message)) }
    } else if (list.length) {
      look(list.find((o) => pairOf(o, open)) ?? list[0], open, (o) => {
        setDraft(draftOf(o))
        if (!wide) go({ name: 'review' })
      })
    } else setDraft({ ...emptyDraft(), type: 'table', table: tb.name, started: true })
  }
  const down = (e: PointerEvent, tb: Table) => {
    if (!edit) return
    const el = e.currentTarget as HTMLElement
    el.setPointerCapture(e.pointerId)
    from.current = { x: e.clientX, y: e.clientY, unit: el.parentElement!.clientWidth / FLOOR.w, moved: false }
    setDrag(tb)
  }
  const move = (e: PointerEvent, tb: Table) => {
    if (!drag) return
    const f = from.current, half = (n: number) => Math.round((n / f.unit) * 2) / 2
    if (Math.hypot(e.clientX - f.x, e.clientY - f.y) > 6) f.moved = true
    const next = { ...tb, x: tb.x + half(e.clientX - f.x), y: tb.y + half(e.clientY - f.y) }
    if (fits(next, others(tb.name))) setDrag(next)
  }
  const up = () => { if (drag && from.current.moved) { put(drag.name, drag); setSel(drag.name) } setDrag(undefined) }
  const key = (e: KeyboardEvent, tb: Table) => {
    const by = ({ ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, -0.5], ArrowDown: [0, 0.5] } as Record<string, number[]>)[e.key]
    if (edit && by) { e.preventDefault(); const to = { ...tb, x: tb.x + by[0], y: tb.y + by[1] }; if (fits(to, others(tb.name))) put(tb.name, to) }
  }
  const map = (tables: Table[]) => (
    <div class="room" data-edit={edit} onClick={(e) => { if (e.target instanceof Element && !e.target.closest('.tb')) setSel(undefined) }}><div class="map">
      {tables.map((x) => {
        const tb = drag?.name === x.name ? drag : x, list = at(x.name), st = stateOf(list)
        const min = list.length ? Math.max(0, Math.floor((now - list[0].createdAt) / 60_000)) : 0
        const total = list.reduce((s, o) => s + leftOf(o, shop), 0)
        const style = { left: pct(tb.x, FLOOR.w), top: pct(tb.y, FLOOR.h), width: pct(tb.w, FLOOR.w), height: pct(tb.h, FLOOR.h) }
        if (x.kind && !edit) return <div key={x.name} class="tb" data-kind={x.kind} style={style}>{x.kind === 'bar' && <b>{x.name}</b>}</div>
        return (
          <button key={x.name} class="tb" data-st={st} data-round={!!tb.round} data-kind={x.kind} data-edit={edit} aria-pressed={edit ? sel === x.name : undefined} disabled={moving?.type === 'table' && moving.table === x.name}
            aria-label={x.kind ? x.name : `${t('Table')} ${x.name}${list.length ? `, ${t(st === 'bill' ? 'Bill' : 'Eating')}, ${t('{n} min', { n: min })}, ${money(total)}` : `, ${t('Free')}`}`}
            style={style} onClick={() => tap(x)} onPointerDown={(e) => down(e, x)} onPointerMove={(e) => move(e, x)} onPointerUp={up} onPointerCancel={() => setDrag(undefined)} onKeyDown={(e) => key(e, x)}>
            {x.kind !== 'wall' && <b>{x.name}</b>}{list.length > 0 && !edit && <><small class="num">{t('{n} min', { n: min })}</small><small class="num">{money(total)}</small></>}
          </button>
        )
      })}
    </div></div>
  )
  const shown = f < 0 ? floors.flatMap((x) => x.tables) : here
  const inUse = !!picked && at(picked.name).length > 0
  return (
    <main class="page">
      <Top title={moving ? t('Move {n} to', { n: moving.table ? `${t('table')} ${moving.table}` : `#${noOf(moving)}` }) : t(edit ? 'Edit' : 'Tables')} right={
        moving ? <button class="btn sm soft" onClick={() => setMoving(undefined)}>{t('Cancel')}</button>
        : edit ? <>
          <button class="iconbtn paper" aria-label={t('Undo')} disabled={!past.length} onClick={undo}><Icon d={icons.undo} /></button>
          <button class="iconbtn paper" aria-label={t('Redo')} disabled={!next.length} onClick={redo}><Icon d={icons.redo} /></button>
          <button class="btn sm" onClick={done}>{t('Done')}</button></>
        : <><button class="btn sm soft" onClick={() => approve(t('Owner PIN to change the tables'), () => setEdit(true))}>{t('Edit')}</button><button class="btn sm" onClick={() => setDraft({ ...emptyDraft(), type: 'togo', started: true })}>{t('To go')}</button><LockBtn /></>} />
      {!edit && <TillLine />}
      <div class="floors">
        {(floors.length > 1 || edit) && <div class="pills">
          {!edit && <button class="pill" aria-pressed={f < 0} onClick={() => setFloor(-1)}>{t('All')}</button>}
          {floors.map((x, i) => <button class="pill" aria-pressed={f === i} onClick={() => { setFloor(i); setSel(undefined) }}>{x.name}{!edit && <small class="num">{t('{n} free', { n: count(x.tables, 'free') })}</small>}</button>)}
          {edit && <button class="pill" onClick={() => {
            let n = floors.length + 1
            while (floors.some((x) => x.name === `${t('Floor')} ${n}`)) n++
            change([...floors, { name: `${t('Floor')} ${n}`, tables: [] }]); setFloor(floors.length); setSel(undefined)
          }}><Icon d={icons.plus} size={18} />{t('Floor')}</button>}
        </div>}
        {!edit && <div class="key">{([['free', 'Free'], ['busy', 'Eating'], ['bill', 'Bill']] as const).map(([s, name]) => <span><i data-st={s} />{t(name)} <b class="num">{count(shown, s)}</b></span>)}</div>}
      </div>
      {f < 0
        ? <div class="floor all">{floors.map((x) => <section><h2 class="sec">{x.name}</h2>{map(x.tables)}</section>)}</div>
        : <div class="floor">{map(here)}</div>}
      {edit && <div class="tools">
        {picked ? <>
          {!picked.kind && <Name key={picked.name} label={t('Name or number')} value={picked.name} max={8} disabled={inUse} onSave={(name) => {
            if (floors.some((x) => x.tables.some((y) => y.name === name))) { toast(t('Another table has that name')); return false }
            put(picked.name, { ...picked, name }); setSel(name)
          }} />}
          <div class="shapes">{picked.kind
            ? <button class="sh" onClick={() => shape({ w: picked.h, h: picked.w })}>{t('Turn')}</button>
            : SHAPES.filter((s) => !s.kind).map((s) => <ShapeBtn {...s} on={picked.w === s.w && !!picked.round === !!s.round} onClick={() => shape({ w: s.w, h: s.h, round: s.round })} />)}</div>
          <button class="sh" onClick={() => add(picked)}><Icon d={icons.copy} size={18} />{t('Copy')}</button>
          <button class="sh danger" disabled={inUse} onClick={remove}><Icon d={icons.bin} size={18} />{t(inUse ? 'In use' : 'Delete')}</button>
        </> : <>
          <Name key={f} label={t('Floor name')} value={floors[f].name} max={16} onSave={(name) => onFloor(here, name)} />
          <div class="shapes">{SHAPES.map((s) => <ShapeBtn {...s} add onClick={() => add(s)} />)}</div>
          <button class="sh danger" disabled={floors.length < 2 || here.some((x) => at(x.name).length > 0)} onClick={() => {
            change(floors.filter((_, i) => i !== f)); setFloor(0)
            toast(t('{n} deleted', { n: floors[f].name }), () => latest.current())
          }}><Icon d={icons.bin} size={18} />{t('Delete floor')}</button>
        </>}
      </div>}
      {!edit && <PaidBar />}
    </main>
  )
}

const ShapeBtn = ({ name, on, add, onClick }: { name: string; on?: boolean; add?: boolean; onClick: () => void }) => (
  <button class="sh" data-shape={name} aria-label={add ? `${t('Add')} ${t(name)}` : t(name)} aria-pressed={on} onClick={onClick}><i /><span>{t(name)}</span></button>
)

// Saved on leaving the field; an empty or taken name goes back to what it was
function Name({ label, value, max, disabled, onSave }: { label: string; value: string; max: number; disabled?: boolean; onSave: (v: string) => false | void }) {
  return <input class="name" aria-label={label} maxLength={max} disabled={disabled} defaultValue={value}
    onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
    onChange={(e) => { const v = e.currentTarget.value.trim(); if (!v || v === value || onSave(v) === false) e.currentTarget.value = value }} />
}
