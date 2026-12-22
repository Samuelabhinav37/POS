import { useEffect, useRef, useState } from 'preact/hooks'
import { db, type Order, type Table } from './db'
import { t } from './i18n'
import { money } from './menu'
import { draftOf, emptyDraft, priceLines } from './orders'
import { PaidBar } from './pay'
import { Field } from './setup'
import { FLOOR, fits, joinOrders, moveOrder, newTable, startTables } from './tables'
import { Sheet, Top, useApp, useKeys, useLive, useWide } from './ui'

const pct = (n: number, of: number) => `${(n / of) * 100}%`

export function Tables() {
  const { shop, setShop, setDraft, go, moving, setMoving, setSheet, toast } = useApp()
  const wide = useWide()
  const open = useLive(() => db.orders.where('status').equals('open').filter((o) => o.type === 'table').sortBy('createdAt')) ?? []
  const [edit, setEdit] = useState(false)
  const [drag, setDrag] = useState<Table>()
  const from = useRef({ x: 0, y: 0, unit: 1, moved: false })
  const [now, setNow] = useState(Date.now)
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 20_000); return () => clearInterval(i) }, [])
  useKeys((e) => { if (e.key === 'Escape') setMoving(undefined) })
  const tables = shop.tables ?? startTables
  const at = (name: string) => open.filter((o) => o.table === name)
  const stateOf = (list: Order[]) => (!list.length ? 'free' : list.every((o) => o.billAt) ? 'bill' : 'busy')
  const save = (list: Table[]) => setShop({ ...shop, tables: list })
  const others = (name: string) => tables.filter((x) => x.name !== name)
  const place = (tb: Table) => { if (fits(tb, others(tb.name))) save(tables.map((x) => (x.name === tb.name ? tb : x))) }

  const tap = async (tb: Table) => {
    const list = at(tb.name)
    toast('')
    if (edit) {
      if (!from.current.moved) setSheet(<TableSheet table={tb} busy={list.length > 0} />)
      from.current.moved = false
    } else if (moving) {
      setMoving(undefined)
      try {
        const undo = list.length ? await joinOrders(moving.id, list[0].id) : await moveOrder(moving.id, tb.name)
        toast(t(list.length ? 'Joined with table {n}' : 'Moved to table {n}', { n: tb.name }), undo)
      } catch (e) { toast(t((e as Error).message)) }
    } else if (list.length) {
      setDraft(draftOf(list[0]))
      if (!wide) go({ name: 'review' })
    } else setDraft({ ...emptyDraft(), type: 'table', table: tb.name, till: true })
  }
  const down = (e: PointerEvent, tb: Table) => {
    const el = e.currentTarget as HTMLElement
    if (!edit || getComputedStyle(el).position !== 'absolute') return // on a phone the tables are a plain list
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
  const up = () => { if (drag && from.current.moved) place(drag); setDrag(undefined) }
  const key = (e: KeyboardEvent, tb: Table) => {
    const by = ({ ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, -0.5], ArrowDown: [0, 0.5] } as Record<string, number[]>)[e.key]
    if (edit && by) { e.preventDefault(); place({ ...tb, x: tb.x + by[0], y: tb.y + by[1] }) }
  }
  const count = (s: string) => tables.filter((x) => stateOf(at(x.name)) === s).length
  const add = newTable(tables)
  return (
    <main class="page">
      <Top title={moving ? t('Move {n} to', { n: moving.table ? `${t('table')} ${moving.table}` : `#${moving.token}` }) : t(edit ? 'Layout' : 'Tables')} right={
        moving ? <button class="btn sm soft" onClick={() => setMoving(undefined)}>{t('Cancel')}</button>
        : edit ? <><button class="btn sm soft" disabled={!add} onClick={() => save([...tables, add!])}>{t('Add table')}</button><button class="btn sm" onClick={() => setEdit(false)}>{t('Done')}</button></>
        : <><button class="btn sm soft" onClick={() => setEdit(true)}>{t('Layout')}</button><button class="btn sm" onClick={() => setDraft({ ...emptyDraft(), type: 'togo', till: true })}>{t('To go')}</button></>} />
      {!edit && <div class="key">{([['free', 'Free'], ['busy', 'Eating'], ['bill', 'Bill']] as const).map(([s, name]) => <span><i data-st={s} />{t(name)} <b class="num">{count(s)}</b></span>)}</div>}
      <div class="floor"><div class="map">
        {tables.map((x) => {
          const tb = drag?.name === x.name ? drag : x, list = at(x.name), st = stateOf(list)
          const min = list.length ? Math.max(0, Math.floor((now - list[0].createdAt) / 60_000)) : 0
          const total = list.reduce((s, o) => s + priceLines(o.lines, shop, o.discount).total, 0)
          return (
            <button key={x.name} class="tb" data-st={st} data-round={!!tb.round} data-edit={edit} disabled={moving?.type === 'table' && moving.table === x.name}
              aria-label={`${t('Table')} ${x.name}${list.length ? `, ${t(st === 'bill' ? 'Bill' : 'Eating')}, ${t('{n} min', { n: min })}, ${money(total)}` : `, ${t('Free')}`}`}
              style={{ left: pct(tb.x, FLOOR.w), top: pct(tb.y, FLOOR.h), width: pct(tb.w, FLOOR.w), height: pct(tb.h, FLOOR.h) }}
              onClick={() => tap(x)} onPointerDown={(e) => down(e, x)} onPointerMove={(e) => move(e, x)} onPointerUp={up} onPointerCancel={() => setDrag(undefined)} onKeyDown={(e) => key(e, x)}>
              <b>{x.name}</b>{list.length > 0 && <><small class="num">{t('{n} min', { n: min })}</small><small class="num">{money(total)}</small></>}
            </button>
          )
        })}
      </div></div>
      <PaidBar />
    </main>
  )
}

const shapes: [string, number, number, boolean][] = [['Round', 2, 2, true], ['Square', 2, 2, false], ['Long', 3, 2, false], ['Large', 4, 2, false]]

function TableSheet({ table, busy }: { table: Table; busy: boolean }) {
  const { shop, setShop, setSheet } = useApp()
  const all = shop.tables ?? startTables, rest = all.filter((x) => x.name !== table.name)
  const [name, setName] = useState(table.name)
  const [shape, setShape] = useState(() => shapes.find(([, w, , round]) => w === table.w && round === !!table.round)?.[0])
  const [err, setErr] = useState('')
  const close = () => setSheet(undefined)
  const save = async () => {
    const to = shapes.find(([s]) => s === shape), next = { ...table, name: name.trim(), ...(to && { w: to[1], h: to[2], round: to[3] }) }
    next.x = Math.min(next.x, FLOOR.w - next.w)
    if (!next.name) return setErr(t('Give it a name or number'))
    if (rest.some((x) => x.name === next.name)) return setErr(t('Another table has that name'))
    if (!fits(next, rest)) return setErr(t('No room for that here, move it first'))
    await setShop({ ...shop, tables: all.map((x) => (x.name === table.name ? next : x)) })
    close()
  }
  return (
    <Sheet onClose={close} label={`${t('Table')} ${table.name}`}>
      <form onSubmit={(e) => { e.preventDefault(); save() }}>
        <h2 class="h">{t('Table')} {table.name}</h2>
        <div class="on-page" style="margin:16px 0 10px">{busy ? <p class="quiet">{t('In use, so it keeps its name')}</p> : <Field label={t('Name or number')} value={name} onInput={(v) => setName(v.slice(0, 8))} />}</div>
        <div class="choose" style="margin-bottom:16px">{shapes.map(([s]) => <button type="button" aria-pressed={shape === s} onClick={() => setShape(s)}>{t(s)}</button>)}</div>
        {err && <p class="err" role="alert" style="margin:0 0 16px">{err}</p>}
        <button class="btn wide">{t('Save')}</button>
        {!busy && <button type="button" class="textbtn danger" onClick={async () => { await setShop({ ...shop, tables: rest }); close() }}>{t('Remove table')}</button>}
      </form>
    </Sheet>
  )
}
