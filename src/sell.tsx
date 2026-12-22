import { useState } from 'preact/hooks'
import { db, type Item } from './db'
import { t } from './i18n'
import { money } from './menu'
import { addLine, countOf, dayOf, deleteOpen, emptyDraft, priceLines, sendToKitchen, setQty } from './orders'
import { kitchenRows } from './print/receipts'
import { Icon, icons, Sheet, Stepper, Top, useApp, useHold, useLive, useOnline } from './ui'

const itemsLabel = (n: number) => (n === 1 ? t('1 item') : t('{n} items', { n }))

function Tile({ item, qty, onTap, onHold }: { item: Item; qty: number; onTap: () => void; onHold: () => void }) {
  const hold = useHold(onTap, onHold)
  return (
    <button class={qty ? 'tile on' : 'tile'} {...hold} aria-label={`${item.name} ${money(item.price)}${qty ? `, ${qty}` : ''}`}>
      <b>{item.name}</b><span>{money(item.price)}</span>
      {qty ? <i class="qty" aria-hidden="true">{qty}</i> : null}
    </button>
  )
}

function Options({ item, onClose }: { item: Item; onClose: () => void }) {
  const { draft, setDraft } = useApp()
  const opts = item.options ?? []
  const [picks, setPicks] = useState<string[]>([])
  const [qty, setQ] = useState(1)
  const toggle = (multi: boolean | undefined, names: string[], name: string) =>
    setPicks(picks.includes(name) ? picks.filter((p) => p !== name) : [...picks.filter((p) => multi || !names.includes(p)), name])
  const unit = item.price + opts.flatMap((o) => o.choices).filter((c) => picks.includes(c.name)).reduce((s, c) => s + c.price, 0)
  return (
    <Sheet onClose={onClose} label={item.name}>
      <h2 class="title" style="font-size:18px;margin-bottom:16px">{item.name}</h2>
      {opts.map((o) => (
        <>
          <div class="sec">{t(o.name)}</div>
          <div class="pills wrap">
            {o.choices.map((c) => (
              <button class="pill" aria-pressed={picks.includes(c.name)} onClick={() => toggle(o.multi, o.choices.map((x) => x.name), c.name)}>
                {t(c.name)}{c.price ? ` ${money(c.price)}` : ''}
              </button>
            ))}
          </div>
        </>
      ))}
      <div class="row-between" style="margin-top:16px">
        <Stepper qty={qty} label={item.name} onChange={(n) => setQ(Math.max(1, n))} />
        <button class="btn" onClick={() => { setDraft({ ...draft, lines: addLine(draft.lines, item, picks, qty) }); onClose() }}>{t('Add')} {money(unit * qty)}</button>
      </div>
    </Sheet>
  )
}

export function Sell() {
  const { shop, draft, setDraft, go, setPaySheet } = useApp()
  const online = useOnline()
  const items = useLive(() => db.items.orderBy('sort').filter((i) => !i.hidden).toArray()) ?? []
  const token = useLive(async () => {
    if (draft.id) return (await db.orders.get(draft.id))?.token
    const today = await db.orders.where('day').equals(dayOf()).toArray()
    return Math.max(0, ...today.map((o) => o.token)) + 1
  }, [draft.id])
  const [group, setGroup] = useState<string | null>(null)
  const [options, setOptions] = useState<Item>()
  const groups = [...new Set(items.map((i) => i.group))]
  const qtyOf = (id: string) => draft.lines.filter((l) => l.itemId === id).reduce((s, l) => s + l.qty, 0)
  const count = countOf(draft.lines)
  const { total } = priceLines(draft.lines, shop)

  return (
    <>
      <Top title={t('Sell')} right={token ? <span class="token">{t('Order')} {token}</span> : null} />
      {!online && <div class="banner" role="status"><Icon d={icons.off} size={14} /> {t('Offline, orders are saved')}</div>}
      <main class="body">
        {groups.length > 1 && (
          <div class="pills">
            {[null, ...groups].map((g) => <button class="pill" aria-pressed={group === g} onClick={() => setGroup(g)}>{t(g ?? 'All')}</button>)}
          </div>
        )}
        <div class="grid">
          {items.filter((i) => !group || i.group === group).map((i) => (
            <Tile item={i} qty={qtyOf(i.id)} onTap={() => setDraft({ ...draft, lines: addLine(draft.lines, i) })} onHold={() => i.options?.length && setOptions(i)} />
          ))}
        </div>
      </main>
      <div class="cartbar">
        <button class="quiet linkish" disabled={!count} onClick={() => go({ name: 'review' })}>{itemsLabel(count)}</button>
        <button class="btn" disabled={!count} onClick={() => setPaySheet(true)}>{t('Charge')} {money(total)}</button>
      </div>
      {options && <Options item={options} onClose={() => setOptions(undefined)} />}
    </>
  )
}

export function Review() {
  const { shop, draft, setDraft, go, setPaySheet, printJobs } = useApp()
  const token = useLive(async () => (draft.id ? (await db.orders.get(draft.id))?.token : undefined), [draft.id])
  const { taxable, tax, total } = priceLines(draft.lines, shop)
  const back = () => go({ name: 'tabs' })

  const kitchen = async () => {
    const { order, delta } = await sendToKitchen(draft)
    setDraft(emptyDraft())
    await printJobs(shop.kitchen && delta.length ? [kitchenRows(order, delta)] : [], { name: 'tabs' })
  }
  return (
    <div class="screen">
      <Top onBack={back} right={token ? <span class="token">{t('Order')} {token}</span> : null} />
      <main class="body">
        <div class="rows">
          {draft.lines.map((l) => (
            <div class="ln">
              <div class="a"><span>{l.name}</span><span class="num">{money(l.price * l.qty)}</span></div>
              <div class="b"><span>{l.picks.map((p) => t(p)).join(', ')}</span><Stepper qty={l.qty} label={l.name} onChange={(n) => setDraft({ ...draft, lines: setQty(draft.lines, l.key, n) })} /></div>
            </div>
          ))}
        </div>
        <div class="pills" style="margin-top:16px">
          {([['here', 'Here'], ['togo', 'To go'], ['table', 'Table']] as const).map(([k, name]) => (
            <button class="pill" aria-pressed={draft.type === k} onClick={() => setDraft({ ...draft, type: k })}>{t(name)}</button>
          ))}
        </div>
        {draft.type === 'table' && (
          <label class="field"><span class="sr">{t('Table number')}</span><input placeholder={t('Table number')} inputMode="numeric" maxLength={6} value={draft.table ?? ''} onInput={(e) => setDraft({ ...draft, table: e.currentTarget.value })} /></label>
        )}
        {tax > 0 && <>
          <div class="row-between quiet" style="margin-top:24px"><span>{t('Subtotal')}</span><span class="num">{money(taxable)}</span></div>
          <div class="row-between quiet" style="margin-top:8px"><span>{t('Tax')}</span><span class="num">{money(tax)}</span></div>
        </>}
        <div class="row-between" style="margin-top:24px"><span class="quiet">{t('Total')}</span><span class="big">{money(total)}</span></div>
        {draft.id && <button class="notnow danger" onClick={async () => { await deleteOpen(draft.id!); setDraft(emptyDraft()); back() }}>{t('Delete order')}</button>}
      </main>
      <div class="foot stack">
        <button class="btn wide line" disabled={!draft.lines.length} onClick={kitchen}><Icon d={icons.chef} size={18} />{t('Kitchen first, pay later')}</button>
        <button class="btn wide" disabled={!draft.lines.length} onClick={() => setPaySheet(true)}>{t('Charge')} {money(total)}</button>
      </div>
    </div>
  )
}
