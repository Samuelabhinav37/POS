import { useEffect, useRef, useState } from 'preact/hooks'
import { db, type Item, type Kind, type Option, type Shop } from './db'
import { t } from './i18n'
import { ALLERGENS, SETS } from './library'
import { choicesText, parseChoices, toCents, toRate, toStock } from './menu'
import { getMode, setMode, type Mode } from './mode'
import { connectPrinter, printerName } from './print/run'
import { Field, PrinterRows, ShopFields, shopError, testPrint } from './setup'
import { countStock, isLow } from './orders'
import { ScanButton } from './scan'
import { StockCell, StockSheet } from './stock'
import { listOf, removeItem, saveItem, setPrice, stockOf } from './sizes'
import { SizesSheet } from './sizes-view'
import { EditCell, Icon, icons, Switch, Top, useApp, useLive } from './ui'

export function MenuTab() {
  const { shop, go, toast, setSheet } = useApp()
  const items = useLive(() => db.items.orderBy('sort').toArray()) ?? []
  const [onlyLow, setOnlyLow] = useState(false)
  const low = items.filter((i) => !i.hidden && isLow(i))
  const kids = (i: Item) => items.filter((x) => x.of === i.id)
  const openSizes = (i: Item) => setSheet(<SizesSheet id={i.of ?? i.id} />)
  const [pick, setGroup] = useState<string | null>(null)
  const groups = [...new Set(items.map((i) => i.group))]
  const group = pick !== null && groups.includes(pick) ? pick : null // the last item of a group may just have gone
  const showLow = onlyLow && low.length > 0
  const remove = async (i: Item) => toast(t('{name} removed', { name: i.name }), await removeItem(i))
  return (
    <main class="page">
      <Top title={t('Menu')} right={<>
        <button class="iconbtn phone-only" aria-label={t('Settings')} onClick={() => go({ name: 'shop' })}><span class="av">{shop.name.trim()[0]}</span></button>
        <span class="phone-only"><ScanButton /></span>
        <span class="wide-only"><ScanButton label /></span>
        <button class="btn sm" onClick={() => go({ name: shop.kind === 'salon' ? 'item' : 'add' })}>{t(shop.kind === 'salon' ? 'Add item' : 'Add items')}</button>
      </>} />
      {(groups.length > 1 || low.length > 0) && <div class="pills groups">
        {low.length > 0 && <button class="pill" aria-pressed={showLow} onClick={() => setOnlyLow(!showLow)}>{t('Running low')}<span class="low-n num">{low.length}</span></button>}
        {[null, ...groups].map((g) => <button class="pill" aria-pressed={!showLow && group === g} onClick={() => { setOnlyLow(false); setGroup(g) }}>{t(g ?? 'All')}</button>)}
      </div>}
      <div class="body">
        <div class="list">
          <div class="it hd" aria-hidden="true"><span>{t('Item')}</span><span>{t('In stock')}</span><span>{t('Price')}</span></div>
          {(showLow ? low : items.filter((i) => !i.of && (!group || i.group === group))).map((i) => (
            <div class="it" key={i.id}>
              <button class="nm" aria-label={`${t('Edit')} ${i.name}`} onClick={() => (i.of ? openSizes(i) : go({ name: 'item', item: i }))}>
                <span class={i.hidden ? 'quiet' : ''}>{i.name}</span>
                {i.hidden && <small>{t('Hidden')}</small>}
              </button>
              <div class="stock">{i.soldOut ? <button class="out" aria-label={`${t('Back on sale')} ${i.name}`} onClick={() => (i.of ? db.items.update(i.id, { soldOut: false }) : saveItem({ ...i, soldOut: false }))}>{t('Sold out')}</button>
                : i.sizes ? <button class="count-it" aria-label={`${t('Sizes')} ${i.name}`} onClick={() => openSizes(i)}>{stockOf(kids(i)) === undefined ? t('Not counted') : t('{n} in {m} sizes', { n: stockOf(kids(i))!, m: kids(i).length })}</button> : <StockCell item={i} />}
                {i.stock !== undefined && <button class="iconbtn quiet" aria-label={`${t('Delivery or waste')} ${i.name}`} onClick={() => setSheet(<StockSheet id={i.id} />)}><Icon d={icons.box} size={20} /></button>}</div>
              <EditCell value={(i.price / 100).toFixed(2)} label={`${i.name} ${t('Price')}`} before="$" inputMode="decimal" save={(v) => { const p = toCents(v); return p !== null && setPrice(i, p) }} />
              {i.of ? <span /> : <button class="iconbtn quiet" aria-label={`${t('Remove')} ${i.name}`} onClick={() => remove(i)}><Icon d={icons.x} size={18} /></button>}
            </div>
          ))}
          {!items.length && <p class="empty">{t('Nothing here yet')}</p>}
        </div>
        {low.length > 0 && <button class={showLow ? 'btn wide' : 'btn wide soft'} style="margin-top:16px" onClick={() => go({ name: 'list' })}>{t('Shopping list')}</button>}
      </div>
    </main>
  )
}

type Row = { name: string; text: string; multi?: boolean; usual?: string; halves?: boolean; when?: string }
const rowOf = (o: Option): Row => ({ name: o.name, text: choicesText(o), multi: o.multi, usual: o.usual, halves: o.halves, when: o.when })
const presets: Record<Kind, string[]> = {
  cafe: ['Size', 'Milk', 'Ice', 'Sugar', 'Extras', 'Warmed', 'Spread', 'Side'],
  restaurant: ['Size', 'Cooked', 'Side', 'Egg', 'Sauce', 'Ice', 'Pizza size', 'Crust', 'Toppings'],
  shop: [],
  salon: [],
}

export function ItemEdit({ item, title }: { item?: Item; title?: string }) {
  const { shop, go, toast, setSheet } = useApp()
  const groups = useLive(async () => [...new Set((await db.items.orderBy('sort').toArray()).map((i) => i.group))]) ?? []
  const [name, setName] = useState(item?.name ?? title ?? '')
  const [price, setPrice] = useState(item ? (item.price / 100).toFixed(2) : '')
  const [cost, setCost] = useState(item?.cost === undefined ? '' : (item.cost / 100).toFixed(2))
  const [stock, setStock] = useState(String(item?.stock ?? ''))
  const [group, setGroup] = useState(item?.group ?? '')
  const [cols, setCols] = useState(item?.sizes?.cols.join(', ') ?? '')
  const [colors, setColors] = useState(item?.sizes?.rows.join(', ') ?? '')
  const [mins, setMins] = useState(String(item?.mins ?? ''))
  const [rows, setRows] = useState<Row[]>(() => (item?.options ?? []).map(rowOf))
  const [cal, setCal] = useState(String(item?.cal ?? ''))
  const [ingredients, setIngredients] = useState(item?.ingredients ?? '')
  const [allergens, setAllergens] = useState(item?.allergens ?? [])
  const [typical, setTypical] = useState(item?.typical)
  const [taxFree, setTaxFree] = useState(!!item?.taxFree)
  const [soldOut, setSoldOut] = useState(!!item?.soldOut)
  const [hidden, setHidden] = useState(!!item?.hidden)
  const paid = cost.trim() ? toCents(cost) : undefined
  const cents = toCents(price), count = toStock(stock), kcal = toStock(cal), time = toStock(mins)
  const sizes = listOf(cols).length ? { rows: listOf(colors), cols: listOf(cols) } : undefined
  const options = rows.map((r): Option => {
    const choices = parseChoices(r.text)
    return { name: r.name.trim(), choices, multi: r.multi || undefined, usual: !r.multi && choices.some((c) => c.name === r.usual) ? r.usual : undefined, halves: (r.multi && r.halves) || undefined, when: r.when || undefined }
  })
  const others = (i: number) => options.flatMap((o, j) => (j === i ? [] : o.choices.map((c) => c.name)))
  const names = options.flatMap((o) => o.choices.map((c) => c.name))
  const err = options.some((o) => !o.name || !o.choices.length) ? t('Give each choice a name and at least one option')
    : new Set(names).size < names.length ? t('Two options have the same name')
    : options.some((o, i) => o.when && !others(i).includes(o.when)) ? t('Pick again when to ask {name}', { name: options.find((o, i) => o.when && !others(i).includes(o.when))!.name })
    : (sizes ? sizes.cols.length * Math.max(1, sizes.rows.length) : 0) > 100 ? t('That is more than 100 sizes') : colors.trim() && !sizes ? t('Colors need at least one size') : ''
  const ready = !!name.trim() && !!group.trim() && cents !== null && paid !== null && count !== null && kcal !== null && (kcal ?? 0) >= 0 && time !== null && (time === undefined || (time >= 5 && time <= 720)) && !err
  const back = () => go({ name: 'tabs' })
  const patch = (at: number, p: Partial<Row>) => setRows(rows.map((r, i) => (i === at ? { ...r, ...p } : r)))
  const save = async () => {
    if (!ready) return
    const sort = item?.sort ?? ((await db.items.orderBy('sort').last())?.sort ?? -1) + 1
    const id = item?.id ?? crypto.randomUUID()
    await saveItem({
      ...item, id, cost: paid, name: name.trim(), price: cents, group: group.trim(), taxFree, soldOut, hidden, sort, stock: item ? item.stock : count,
      options: options.length ? options : undefined, cal: kcal, ingredients: ingredients.trim() || undefined, allergens, typical, sizes, mins: time,
    })
    if (item && !sizes) await countStock(id, count) // through the history
    back()
    if (sizes && JSON.stringify(sizes) !== JSON.stringify(item?.sizes)) setSheet(<SizesSheet id={id} />) // new sizes still need a count
  }
  const sets = presets[shop.kind].filter((s) => !rows.some((r) => r.name === s))
  const food = shop.kind !== 'salon'
  return (
    <div class={food ? 'screen ed' : 'screen'}>
      <Top onBack={back} title={item ? item.name : t('New item')} />
      <main class="body">
        <div class={food ? 'edit' : ''}>
          <div class="grp">
            <div><span class="lab">{t('Name')}</span><Field label={t('Name')} placeholder="" value={name} onInput={setName} /></div>
            <div class="duo">
              <div><span class="lab">{t('Price')}</span><Field label={t('Price')} placeholder="0.00" value={price} onInput={setPrice} inputMode="decimal" before="$" /></div>
              <div><span class="lab">{t('Costs you')}</span><Field label={t('Costs you')} placeholder="0.00" value={cost} onInput={setCost} inputMode="decimal" before="$" /></div>
              <div><span class="lab">{t('Group')}</span><Field label={t('Group')} placeholder="" value={group} onInput={setGroup} options={groups} /></div>
              {!sizes && <div><span class="lab">{t('In stock')}</span><Field label={t('In stock')} placeholder={t('Not counted')} value={stock} onInput={setStock} inputMode="numeric" /></div>}
              {shop.kind === 'salon' && <div><span class="lab">{t('Minutes')}</span><Field label={t('Minutes')} placeholder={t('Not booked')} value={mins} onInput={setMins} inputMode="numeric" /></div>}
            </div>
            {(shop.kind === 'shop' || item?.sizes) && <div class="duo">
              <div><span class="lab">{t('Sizes')}</span><Field label={t('Sizes')} placeholder="S, M, L" value={cols} onInput={setCols} /></div>
              <div><span class="lab">{t('Colors')}</span><Field label={t('Colors')} placeholder={t('Black, White')} value={colors} onInput={setColors} /></div>
            </div>}
            <div>
              <span class="lab">{t('Customers can choose')}</span>
              {rows.map((r, i) => (
                <div class="choice">
                  <div class="between">
                    <input class="plain" aria-label={t('Choice name')} placeholder={t('Name, like Topping')} value={r.name} onInput={(e) => patch(i, { name: e.currentTarget.value })} />
                    <button class="pill" aria-pressed={!!r.multi} onClick={() => patch(i, { multi: !r.multi })}>{t('Pick several')}</button>
                    <button class="iconbtn quiet" aria-label={`${t('Remove')} ${r.name}`} onClick={() => setRows(rows.filter((_, j) => j !== i))}><Icon d={icons.x} size={18} /></button>
                  </div>
                  <input class="plain" aria-label={`${r.name} ${t('options')}`} placeholder={t('Cheese, Bacon +1.50')} value={r.text} onInput={(e) => patch(i, { text: e.currentTarget.value })} />
                  {(r.multi || others(i).length > 0) && <div class="pills tight wrap more-row">
                    {r.multi && <button class="pill" aria-pressed={!!r.halves} onClick={() => patch(i, { halves: !r.halves })}>{t('Left and right half')}</button>}
                    {others(i).length > 0 && <select class="pill" aria-label={`${t('When to ask')} ${r.name}`} value={r.when ?? ''} onChange={(e) => patch(i, { when: e.currentTarget.value || undefined })}>
                      <option value="">{t('Always ask')}</option>
                      {[...new Set([...others(i), ...(r.when ? [r.when] : [])])].map((n) => <option value={n}>{t('Only with {n}', { n })}</option>)}
                    </select>}
                  </div>}
                </div>
              ))}
              <div class="pills wrap">
                {sets.map((s) => <button class="pill" aria-label={`${t('Add')} ${s}`} onClick={() => setRows([...rows, rowOf(SETS[s]), ...(s === 'Crust' ? [rowOf(SETS['Stuffed with'])] : [])])}><Icon d={icons.plus} size={16} />{t(s)}</button>)}
                <button class="pill" onClick={() => setRows([...rows, { name: '', text: '' }])}><Icon d={icons.plus} size={16} />{t('Your own')}</button>
              </div>
              {err && <p class="err" role="alert">{err}</p>}
            </div>
          </div>
          <div class="grp">
            {food && <>
              <div><span class="lab">{t('Calories')}</span><Field label={t('Calories')} placeholder="" value={cal} onInput={setCal} inputMode="numeric" /></div>
              <label><span class="lab">{t('Ingredients')}</span><textarea rows={4} value={ingredients} onInput={(e) => setIngredients(e.currentTarget.value)} /></label>
              <div role="group" aria-label={t('Allergens')}><span class="lab">{t('Allergens')}</span>
                <div class="pills wrap tight">{ALLERGENS.map((a) => <button class="pill" aria-pressed={allergens.includes(a)} onClick={() => setAllergens(allergens.includes(a) ? allergens.filter((x) => x !== a) : [...allergens, a])}>{t(a)}</button>)}</div></div>
              {typical && <div class="rows"><div class="r"><span>{t(item?.code ? 'From a public list, check the pack' : 'Typical values, check your recipe')}</span><button class="btn sm soft" onClick={() => setTypical(undefined)}>{t('Checked')}</button></div></div>}
            </>}
            <div class="rows">
              <div class="r"><span>{t('Sold out')}</span><Switch on={soldOut} label={t('Sold out')} onChange={setSoldOut} /></div>
              <div class="r"><span>{t('Charge tax')}</span><Switch on={!taxFree} label={t('Charge tax')} onChange={(v) => setTaxFree(!v)} /></div>
              <div class="r"><span>{t('Hide from Sell')}</span><Switch on={hidden} label={t('Hide from Sell')} onChange={setHidden} /></div>
            </div>
            {/* Old bills keep their own copy of the item, so deleting never changes a paid bill */}
            {item && <button class="textbtn danger" onClick={async () => { toast(t('{name} removed', { name: item.name }), await removeItem(item)); back() }}>{t('Delete item')}</button>}
          </div>
        </div>
      </main>
      <div class="foot"><button class="btn wide" disabled={!ready} onClick={save}>{t('Save')}</button></div>
    </div>
  )
}

const modes: [Mode, string][] = [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark'], ['day', 'Daylight']]

export function ShopEdit({ at }: { at?: 'printer' }) {
  const { shop, setShop, go } = useApp()
  const [s, setS] = useState<Shop>(shop)
  const [tax, setTax] = useState(String(shop.taxRate))
  const [mode, setModeState] = useState(getMode)
  const [err, setErr] = useState('')
  const [printer, setPrinter] = useState('')
  const printing = useRef<HTMLHeadingElement>(null)
  useEffect(() => { printerName().then(setPrinter); if (at) printing.current?.scrollIntoView() }, [])
  const set = (p: Partial<Shop>) => setS({ ...s, ...p })
  const save = async () => {
    const e = shopError(s, tax)
    setErr(e)
    if (e) return
    await setShop({ ...s, taxRate: toRate(tax)! })
    go({ name: 'tabs' })
  }
  const connect = async () => {
    try { setPrinter(await connectPrinter()); set({ printer: 'bluetooth' }) } catch { setErr(t('Printer not found')) }
  }
  return (
    <div class="screen">
      <Top onBack={() => go({ name: 'tabs' })} title={t('Settings')} />
      <main class="body">
        <ShopFields shop={s} tax={tax} set={set} setTax={setTax} />
        <div class="rows" style="margin-top:10px"><div class="r"><span>{t('Ask for a tip')}</span><Switch on={s.tips ?? s.kind !== 'shop'} label={t('Ask for a tip')} onChange={(tips) => set({ tips })} /></div></div>
        <h2 class="sec">{t('Look on this device')}</h2>
        <div class="pills wrap">{modes.map(([m, name]) => <button class="pill" aria-pressed={mode === m} onClick={() => { setMode(m); setModeState(m) }}>{t(name)}</button>)}</div>
        <h2 class="sec" ref={printing}>{t('Print with')}</h2>
        <div class="pills wrap" style="margin-bottom:12px">
          {([['bluetooth', 'Bluetooth'], ['system', 'This device'], ['none', 'No printer']] as const).map(([p, name]) => <button class="pill" aria-pressed={s.printer === p} onClick={() => set({ printer: p })}>{t(name)}</button>)}
        </div>
        <PrinterRows shop={s} set={set} printer={printer} connect={connect} />
        {s.printer !== 'none' && <button class="btn wide soft" style="margin-top:12px" onClick={() => testPrint(s).catch(() => setErr(t('Printer not found')))}><Icon d={icons.print} size={20} />{t('Test print')}</button>}
        <div class="rows phone-only" style="margin-top:20px"><button class="r" onClick={() => go({ name: 'backup' })}><span>{t('Backup')}</span><Icon d={icons.next} size={18} /></button></div>
        {err && <p class="err" role="alert">{err}</p>}
      </main>
      <div class="foot"><button class="btn wide" onClick={save}>{t('Save')}</button></div>
    </div>
  )
}
