import { useEffect, useState } from 'preact/hooks'
import { db, type Item, type Shop } from './db'
import { setLang, t } from './i18n'
import { rupees, toPaise } from './menu'
import { connectPrinter, hasBluetooth, printerName, printRows } from './print/run'
import { validGstin } from './setup'
import { Icon, icons, Switch, Top, useApp, useLive } from './ui'
import { validUpi } from './upi'

export function MenuTab() {
  const { go } = useApp()
  const items = useLive(() => db.items.orderBy('sort').toArray()) ?? []
  const groups = [...new Set(items.map((i) => i.group))]
  return (
    <>
      <Top title={t('Menu')} right={<button class="link" onClick={() => go({ name: 'shop' })}>{t('Shop')}</button>} />
      <main class="body">
        {groups.map((g) => <>
          <h2 class="sec">{t(g)}</h2>
          <div class="rows">
            {items.filter((i) => i.group === g).map((i) => (
              <button class="r" onClick={() => go({ name: 'item', item: i })}>
                <span class={i.hidden ? 'quiet' : ''}>{i.name}</span><span class="num">{rupees(i.price)}</span>
              </button>
            ))}
          </div>
        </>)}
        <div class="rows" style="margin-top:16px"><button class="r" onClick={() => go({ name: 'item' })}><span class="quiet">{t('Add item')}</span><span class="acc">+</span></button></div>
      </main>
    </>
  )
}

export function ItemEdit({ item }: { item?: Item }) {
  const { go } = useApp()
  const groups = useLive(async () => [...new Set((await db.items.toArray()).map((i) => i.group))]) ?? []
  const [name, setName] = useState(item?.name ?? '')
  const [price, setPrice] = useState(item ? String(item.price / 100) : '')
  const [group, setGroup] = useState(item?.group ?? 'Snacks')
  const [rate, setRate] = useState(item?.rate ?? 5)
  const [hidden, setHidden] = useState(!!item?.hidden)
  const paise = toPaise(price)
  const back = () => go({ name: 'tabs' })
  const save = async () => {
    if (!name.trim() || paise === null) return
    const sort = item?.sort ?? (await db.items.count())
    await db.items.put({ ...item, id: item?.id ?? crypto.randomUUID(), name: name.trim(), price: paise, group: group.trim() || 'Snacks', rate, hidden, sort })
    back()
  }
  return (
    <div class="screen">
      <Top onBack={back} />
      <main class="body stack">
        <label class="field"><span class="sr">{t('Name')}</span><input placeholder={t('Name')} value={name} onInput={(e) => setName(e.currentTarget.value)} /></label>
        <label class="field"><span class="quiet">₹</span><span class="sr">{t('Price')}</span><input placeholder={t('Price')} inputMode="decimal" value={price} onInput={(e) => setPrice(e.currentTarget.value)} /></label>
        <h2 class="sec">{t('Group')}</h2>
        <div class="pills wrap">{groups.map((g) => <button class="pill" aria-pressed={group === g} onClick={() => setGroup(g)}>{t(g)}</button>)}</div>
        <label class="field"><span class="sr">{t('Group')}</span><input placeholder={t('Group')} value={group} onInput={(e) => setGroup(e.currentTarget.value)} /></label>
        <h2 class="sec">{t('GST %')}</h2>
        <div class="pills">{[0, 5, 12, 18].map((r) => <button class="pill" aria-pressed={rate === r} onClick={() => setRate(r)}>{r}%</button>)}</div>
        <div class="rows"><div class="r"><span>{t('Hide from Sell')}</span><Switch on={hidden} label={t('Hide from Sell')} onChange={setHidden} /></div></div>
        {/* Old bills keep their own copy of the item, so deleting never changes a paid bill */}
        {item && <button class="notnow danger" onClick={async () => { await db.items.delete(item.id); back() }}>{t('Delete')}</button>}
      </main>
      <div class="foot"><button class="btn wide" disabled={!name.trim() || paise === null} onClick={save}>{t('Save')}</button></div>
    </div>
  )
}

export function ShopEdit() {
  const { shop, setShop, go } = useApp()
  const [s, setS] = useState<Shop>(shop)
  const [err, setErr] = useState('')
  const [printer, setPrinter] = useState('')
  useEffect(() => { printerName().then(setPrinter) }, [])
  const set = (p: Partial<Shop>) => setS({ ...s, ...p })
  const save = async () => {
    if (!s.name.trim()) return setErr(t('Cafe name'))
    if (s.upi && !validUpi(s.upi)) return setErr(t('Enter a valid UPI ID'))
    if (s.gstin && !validGstin(s.gstin)) return setErr(t('GST number'))
    setLang(s.lang)
    await setShop(s)
    go({ name: 'tabs' })
  }
  const connect = async () => {
    try { setPrinter(await connectPrinter()); set({ printer: 'bluetooth' }) } catch { setErr(t('Printer not found')) }
  }
  return (
    <div class="screen">
      <Top onBack={() => go({ name: 'tabs' })} title={t('Shop')} />
      <main class="body stack">
        <label class="field"><span class="sr">{t('Cafe name')}</span><input placeholder={t('Cafe name')} value={s.name} onInput={(e) => set({ name: e.currentTarget.value })} /></label>
        <label class="field"><span class="sr">{t('UPI ID')}</span><input placeholder={t('UPI ID')} autocapitalize="off" value={s.upi} onInput={(e) => set({ upi: e.currentTarget.value.trim() })} /></label>
        <label class="field"><span class="sr">{t('Address')}</span><input placeholder={t('Address')} value={s.address} onInput={(e) => set({ address: e.currentTarget.value })} /></label>
        <label class="field"><span class="sr">{t('GST number')}</span><input placeholder={t('GST number')} autocapitalize="characters" value={s.gstin} onInput={(e) => set({ gstin: e.currentTarget.value.toUpperCase().trim() })} /></label>
        <div class="rows">
          <div class="r"><span>{t('Charge GST')}</span><Switch on={s.gst} label={t('Charge GST')} onChange={(v) => set({ gst: v })} /></div>
          <div class="r"><span>{t('Language')}</span><span class="pills tight">{([['hi', 'हिन्दी'], ['en', 'English']] as const).map(([l, n]) => <button class="pill" aria-pressed={s.lang === l} onClick={() => set({ lang: l })}>{n}</button>)}</span></div>
        </div>
        <h2 class="sec">{t('Printer')}</h2>
        <div class="rows">
          <div class="r"><span>{t('Printer')}</span><span class="pills tight">
            {(['bluetooth', 'system', 'none'] as const).map((p) => <button class="pill" aria-pressed={s.printer === p} onClick={() => set({ printer: p })}>{p === 'bluetooth' ? 'Bluetooth' : p === 'system' ? 'Phone' : t('No printer')}</button>)}
          </span></div>
          {s.printer === 'bluetooth' && <div class="r"><span><Icon d={icons.bt} size={18} /> {printer || t('Printer')}</span>
            {printer ? <span class="state ok">{t('Connected')}</span> : <button class="link" disabled={!hasBluetooth()} onClick={connect}>{t('Connect printer')}</button>}</div>}
          <div class="r"><span class="quiet">{t('Paper')}</span><span class="pills tight">{([58, 80] as const).map((p) => <button class="pill" aria-pressed={s.paper === p} onClick={() => set({ paper: p })}>{p} mm</button>)}</span></div>
          <div class="r"><span>{t('Kitchen ticket')}</span><Switch on={s.kitchen} label={t('Kitchen ticket')} onChange={(v) => set({ kitchen: v })} /></div>
        </div>
        {s.printer !== 'none' && <button class="btn line wide" onClick={() => printRows([{ text: s.name, center: true, bold: true, size: 2 }, { text: t('Test print'), center: true }], s).catch(() => setErr(t('Printer not found')))}><Icon d={icons.print} size={18} />{t('Test print')}</button>}
        {err && <p class="err" role="alert">{err}</p>}
      </main>
      <div class="foot"><button class="btn wide" onClick={save}>{t('Save')}</button></div>
    </div>
  )
}
