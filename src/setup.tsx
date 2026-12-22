import { useState } from 'preact/hooks'
import { db, saveShop, type Item, type Shop } from './db'
import { t } from './i18n'
import { starterMenu, toCents, toRate, validQr } from './menu'
import { connectPrinter, hasBluetooth, printRows } from './print/run'
import { Icon, icons, Switch, Top } from './ui'

const blank: Shop = { name: '', address: '', qr: '', taxRate: 0, paper: 80, kitchen: true, printer: 'none' }

export function Setup({ onDone }: { onDone: (s: Shop) => void }) {
  const [step, setStep] = useState(0)
  const [shop, setShop] = useState(blank)
  const [tax, setTax] = useState('')
  const [items, setItems] = useState<Item[]>([])
  const [printer, setPrinter] = useState('')
  const [err, setErr] = useState('')
  const set = (p: Partial<Shop>) => setShop({ ...shop, ...p })
  const bar = <div class="step" aria-hidden="true">{[0, 1, 2].map((i) => <i class={i <= step ? 'on' : ''} />)}</div>

  const finish = async (s: Shop) => {
    await db.transaction('rw', db.items, db.kv, async () => {
      await db.items.bulkPut(items)
      await saveShop(s)
    })
    onDone(s)
  }

  if (step === 0) {
    const next = () => {
      const taxRate = toRate(tax)
      if (!shop.name.trim()) return setErr(t('Enter a shop name'))
      if (taxRate === null) return setErr(t('Enter sales tax, 0 if none'))
      if (shop.qr && !validQr(shop.qr)) return setErr(t('Payment link starts with https://'))
      setErr('')
      set({ taxRate })
      if (!items.length) setItems(starterMenu())
      setStep(1)
    }
    return (
      <div class="screen">
        <Top title="POS" />
        <main class="body">
          {bar}
          <h2 class="title big-title">{t('Your shop')}</h2>
          <div class="stack">
            <label class="field"><span class="sr">{t('Shop name')}</span><input placeholder={t('Shop name')} value={shop.name} onInput={(e) => set({ name: e.currentTarget.value })} /></label>
            <label class="field"><span class="sr">{t('Sales tax %')}</span><input placeholder={t('Sales tax %')} inputMode="decimal" value={tax} onInput={(e) => setTax(e.currentTarget.value)} /><span class="quiet">%</span></label>
            <label class="field"><span class="sr">{t('Address')}</span><input placeholder={t('Address')} value={shop.address} onInput={(e) => set({ address: e.currentTarget.value })} /></label>
            <label class="field"><span class="sr">{t('Payment link')}</span><input placeholder={t('Payment link for QR, like Venmo')} inputMode="url" autocapitalize="off" value={shop.qr} onInput={(e) => set({ qr: e.currentTarget.value.trim() })} /></label>
          </div>
          {err ? <p class="err" role="alert">{err}</p> : null}
        </main>
        <div class="foot"><button class="btn wide" onClick={next}>{t('Continue')}</button></div>
      </div>
    )
  }

  if (step === 1) return (
    <div class="screen">
      <Top onBack={() => setStep(0)} />
      <main class="body">
        {bar}
        <h2 class="title big-title">{t('Your menu')}</h2>
        <div class="rows">
          {items.map((it, i) => (
            <label class="r">
              <input class="plain" aria-label={t('Name')} value={it.name} onInput={(e) => setItems(items.map((x, j) => (j === i ? { ...x, name: e.currentTarget.value } : x)))} />
              <span class="price-in">$<input class="plain num" aria-label={`${t('Price')} ${it.name}`} inputMode="decimal" value={(it.price / 100).toFixed(2)}
                onChange={(e) => { const p = toCents(e.currentTarget.value); if (p !== null) setItems(items.map((x, j) => (j === i ? { ...x, price: p } : x))) }} /></span>
            </label>
          ))}
        </div>
      </main>
      <div class="foot"><button class="btn wide" disabled={!items.some((i) => i.name.trim())} onClick={() => { setItems(items.filter((i) => i.name.trim())); setStep(2) }}>{t('Continue')}</button></div>
    </div>
  )

  const connect = async () => {
    setErr('')
    try {
      setPrinter(await connectPrinter())
      set({ printer: 'bluetooth' })
    } catch {
      setErr(t('Printer not found'))
    }
  }
  return (
    <div class="screen">
      <Top onBack={() => setStep(1)} />
      <main class="body">
        {bar}
        <h2 class="title big-title">{t('Printer')}</h2>
        <div class="rows">
          <div class="r"><span><Icon d={icons.bt} size={18} /> {printer || t('Printer')}</span>
            {printer ? <span class="state ok">{t('Connected')}</span> : <button class="link" onClick={connect} disabled={!hasBluetooth()}>{t('Connect printer')}</button>}</div>
          <div class="r"><span class="quiet">{t('Paper')}</span><span class="pills tight">{([58, 80] as const).map((p) => <button class="pill" aria-pressed={shop.paper === p} onClick={() => set({ paper: p })}>{p} mm</button>)}</span></div>
          <div class="r"><span>{t('Kitchen ticket')}</span><Switch on={shop.kitchen} label={t('Kitchen ticket')} onChange={(v) => set({ kitchen: v })} /></div>
        </div>
        {printer ? <button class="btn line wide" style="margin-top:16px" onClick={() => printRows([{ text: shop.name, center: true, bold: true, size: 2 }, { text: t('Test print'), center: true }], { printer: 'bluetooth', paper: shop.paper }).catch(() => setErr(t('Printer not found')))}><Icon d={icons.print} size={18} />{t('Test print')}</button> : null}
        {err ? <p class="err" role="alert">{err}</p> : null}
      </main>
      <div class="foot">
        <button class="btn wide" onClick={() => finish(shop)}>{t('Start selling')}</button>
        {!printer && <button class="notnow" onClick={() => finish({ ...shop, printer: 'none' })}>{t('No printer')}</button>}
      </div>
    </div>
  )
}
