import { useState } from 'preact/hooks'
import { cleanCode } from './barcode'
import { db, type Item } from './db'
import { t } from './i18n'
import { money } from './menu'
import { addLine } from './orders'
import { pickName } from './sizes'
import { StockCell } from './stock'
import { EditCell, Sheet, useApp, useLive } from './ui'

const bySizes = (item: Item, all: Item[]) => (item.sizes!.rows.length ? item.sizes!.rows : [undefined]).map((row) => ({ row, cells: item.sizes!.cols.map((col) => ({ col, item: all.find((i) => i.pick === pickName(row, col)) })) }))

// One tap on a size puts it on the order. The number is what is left.
export function SizePick({ item, sizes, left }: { item: Item; sizes: Item[]; left: (i: Item) => number | undefined }) {
  const { setSheet, setDraft, setOptions } = useApp()
  const close = () => setSheet(undefined)
  const rows = bySizes(item, sizes)
  const table = item.sizes!.cols.length <= 4 // more than that gets a line of its own per color
  const take = (i: Item) => { close(); if (i.options?.length) setOptions({ item: i }); else setDraft((d) => ({ ...d, lines: addLine(d.lines, i) })) }
  const cell = (c: { col: string; item?: Item }, row?: string) => {
    const n = c.item && left(c.item), out = !c.item || c.item.soldOut || (n !== undefined && n <= 0)
    return (
      <button disabled={out} aria-label={`${pickName(row, c.col)}, ${out ? t('Sold out') : n === undefined ? money(item.price) : t('{n} left', { n })}`} onClick={() => take(c.item!)}>
        <b>{c.col}</b>{n !== undefined && <small class="num">{t('{n} left', { n: Math.max(0, n) })}</small>}
      </button>
    )
  }
  return (
    <Sheet onClose={close} label={item.name}>
      <h2 class="h">{item.name}</h2>
      <p class="quiet num">{money(item.price)}</p>
      {rows.map(({ row, cells }) => (
        <div class="sz" data-table={table && !!row} role="group" aria-label={row ?? t('Size')}>
          {row && <span>{row}</span>}
          <div class="sz-row" style={table ? { gridTemplateColumns: `repeat(${cells.length},minmax(0,1fr))` } : undefined}>{cells.map((c) => cell(c, row))}</div>
        </div>
      ))}
    </Sheet>
  )
}

// Stock and barcode of every size
export function SizesSheet({ id }: { id: string }) {
  const { setSheet } = useApp()
  const item = useLive(() => db.items.get(id), [id])
  const sizes = useLive(() => db.items.where('of').equals(id).toArray(), [id])
  const [err, setErr] = useState('')
  if (!item?.sizes || !sizes) return null
  const setCode = async (i: Item, v: string) => {
    setErr('')
    const code = v.trim() ? cleanCode(v) : undefined
    if (code === null) return setErr(t('Not a full barcode'))
    const other = code && await db.items.where('code').equals(code).first()
    if (other && other.id !== i.id) return setErr(t('That barcode is on {name}', { name: other.name }))
    await db.items.update(i.id, { code })
  }
  return (
    <Sheet onClose={() => setSheet(undefined)} label={`${item.name} ${t('Sizes')}`}>
      <h2 class="h">{item.name}</h2>
      {err && <p class="err" role="alert">{err}</p>}
      {bySizes(item, sizes).flatMap(({ cells }) => cells).map(({ item: i }) => i && (
        <div class="sz-edit" key={i.id}>
          <span>{i.pick}</span>
          <StockCell item={i} />
          <EditCell code value={i.code?.replace(/^0(?=\d{12}$)/, '') ?? ''} label={`${i.pick} ${t('Barcode')}`} placeholder={t('Barcode')} inputMode="numeric" save={(v) => setCode(i, v)} />
        </div>
      ))}
      <button class="btn wide" style="margin-top:20px" onClick={() => setSheet(undefined)}>{t('Done')}</button>
    </Sheet>
  )
}
