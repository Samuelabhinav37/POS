import { useEffect, useState } from 'preact/hooks'
import { db, type Item, type Shop } from './db'
import { t } from './i18n'
import { money, toCents, toRate } from './menu'
import { getMode, setMode, type Mode } from './mode'
import { connectPrinter, printerName } from './print/run'
import { Field, PrinterRows, ShopFields, shopError, testPrint } from './setup'
import { Icon, icons, Switch, Top, useApp, useLive } from './ui'

export function MenuTab() {
  const { go } = useApp()
  const items = useLive(() => db.items.orderBy('sort').toArray()) ?? []
  const groups = [...new Set(items.map((i) => i.group))]
  return (
    <main class="page">
      <Top title={t('Menu')} right={<>
        <button class="btn sm soft" onClick={() => go({ name: 'shop' })}>{t('Settings')}</button>
        <button class="btn sm" onClick={() => go({ name: 'item' })}>{t('Add item')}</button>
      </>} />
      <div class="body flow">
        {groups.map((g) => (
          <section>
            <h2 class="sec">{t(g)}</h2>
            <div class="rows">
              {items.filter((i) => i.group === g).map((i) => (
                <button class="r" onClick={() => go({ name: 'item', item: i })}>
                  <span class={i.hidden ? 'quiet' : ''}>{i.name}{i.hidden && <small>{t('Hidden')}</small>}</span>
                  {i.soldOut && <span class="out">{t('Sold out')}</span>}
                  <span class="num">{money(i.price)}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  )
}

export function ItemEdit({ item }: { item?: Item }) {
  const { go } = useApp()
  const groups = useLive(async () => [...new Set((await db.items.orderBy('sort').toArray()).map((i) => i.group))]) ?? []
  const [name, setName] = useState(item?.name ?? '')
  const [price, setPrice] = useState(item ? (item.price / 100).toFixed(2) : '')
  const [group, setGroup] = useState(item?.group ?? '')
  const [taxFree, setTaxFree] = useState(!!item?.taxFree)
  const [soldOut, setSoldOut] = useState(!!item?.soldOut)
  const [hidden, setHidden] = useState(!!item?.hidden)
  const cents = toCents(price)
  const ready = !!name.trim() && !!group.trim() && cents !== null
  const back = () => go({ name: 'tabs' })
  const save = async () => {
    if (!ready) return
    const sort = item?.sort ?? ((await db.items.orderBy('sort').last())?.sort ?? -1) + 1
    await db.items.put({ ...item, id: item?.id ?? crypto.randomUUID(), name: name.trim(), price: cents, group: group.trim(), taxFree, soldOut, hidden, sort })
    back()
  }
  return (
    <div class="screen">
      <Top onBack={back} title={t(item ? 'Edit item' : 'Add item')} />
      <main class="body">
        <div class="stack">
          <Field label={t('Name')} value={name} onInput={setName} />
          <Field label={t('Price')} value={price} onInput={setPrice} inputMode="decimal" before="$" />
          <Field label={t('Group')} value={group} onInput={setGroup} />
          <div class="pills wrap">{groups.map((g) => <button class="pill" aria-pressed={group === g} onClick={() => setGroup(g)}>{t(g)}</button>)}</div>
        </div>
        <div class="rows" style="margin-top:16px">
          <div class="r"><span>{t('Sold out')}</span><Switch on={soldOut} label={t('Sold out')} onChange={setSoldOut} /></div>
          <div class="r"><span>{t('Charge tax')}</span><Switch on={!taxFree} label={t('Charge tax')} onChange={(v) => setTaxFree(!v)} /></div>
          <div class="r"><span>{t('Hide from Sell')}</span><Switch on={hidden} label={t('Hide from Sell')} onChange={setHidden} /></div>
        </div>
        {/* Old bills keep their own copy of the item, so deleting never changes a paid bill */}
        {item && <button class="textbtn danger" onClick={async () => { await db.items.delete(item.id); back() }}>{t('Delete item')}</button>}
      </main>
      <div class="foot"><button class="btn wide" disabled={!ready} onClick={save}>{t('Save')}</button></div>
    </div>
  )
}

const modes: [Mode, string][] = [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark'], ['day', 'Daylight']]

export function ShopEdit() {
  const { shop, setShop, go } = useApp()
  const [s, setS] = useState<Shop>(shop)
  const [tax, setTax] = useState(String(shop.taxRate))
  const [mode, setModeState] = useState(getMode)
  const [err, setErr] = useState('')
  const [printer, setPrinter] = useState('')
  useEffect(() => { printerName().then(setPrinter) }, [])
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
        <h2 class="sec">{t('Look on this device')}</h2>
        <div class="pills wrap">{modes.map(([m, name]) => <button class="pill" aria-pressed={mode === m} onClick={() => { setMode(m); setModeState(m) }}>{t(name)}</button>)}</div>
        <h2 class="sec">{t('Print with')}</h2>
        <div class="pills wrap" style="margin-bottom:12px">
          {([['bluetooth', 'Bluetooth'], ['system', 'This device'], ['none', 'No printer']] as const).map(([p, name]) => <button class="pill" aria-pressed={s.printer === p} onClick={() => set({ printer: p })}>{t(name)}</button>)}
        </div>
        <PrinterRows shop={s} set={set} printer={printer} connect={connect} />
        {s.printer !== 'none' && <button class="btn wide soft" style="margin-top:12px" onClick={() => testPrint(s).catch(() => setErr(t('Printer not found')))}><Icon d={icons.print} size={20} />{t('Test print')}</button>}
        {err && <p class="err" role="alert">{err}</p>}
      </main>
      <div class="foot"><button class="btn wide" onClick={save}>{t('Save')}</button></div>
    </div>
  )
}
