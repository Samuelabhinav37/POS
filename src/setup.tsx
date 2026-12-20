import { useState } from 'preact/hooks'
import { db, saveShop, type Item, type Shop } from './db'
import { setLang, t } from './i18n'
import { starterMenu, toPaise } from './menu'
import { connectPrinter, hasBluetooth, printRows } from './print/run'
import { Icon, icons, Switch, Top } from './ui'
import { validUpi } from './upi'

const blank: Shop = { name: '', address: '', upi: '', gstin: '', gst: false, lang: 'en', paper: 58, kitchen: true, printer: 'none' }
export const validGstin = (s: string) => /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(s)

export function Setup({ onDone }: { onDone: (s: Shop) => void }) {
  const [step, setStep] = useState(0)
  const [shop, setShop] = useState(blank)
  const [items, setItems] = useState<Item[]>([])
  const [printer, setPrinter] = useState('')
  const [err, setErr] = useState('')
  const set = (p: Partial<Shop>) => setShop({ ...shop, ...p })
  const bar = <div class="step" aria-hidden="true">{[0, 1, 2, 3].map((i) => <i class={i <= step ? 'on' : ''} />)}</div>

  const finish = async (s: Shop) => {
    await db.transaction('rw', db.items, db.kv, async () => {
      await db.items.bulkPut(items)
      await saveShop(s)
    })
    onDone(s)
  }

  if (step === 0) return (
    <div class="screen center">
      <div class="logo">POS</div>
      <div class="stack" style="margin-top:48px" role="radiogroup" aria-label="Language">
        {([['hi', 'हिन्दी'], ['en', 'English']] as const).map(([l, name]) => (
          <button class={shop.lang === l ? 'opt main' : 'opt'} role="radio" aria-checked={shop.lang === l} onClick={() => { setLang(l); set({ lang: l }) }}>
            <b>{name}</b>{shop.lang === l && <Icon d={icons.check} size={18} />}
          </button>
        ))}
      </div>
      <div class="foot"><button class="btn wide" onClick={() => setStep(1)}>{t('Continue')}</button></div>
    </div>
  )

  if (step === 1) {
    const next = () => {
      if (!shop.name.trim()) return setErr(t('Cafe name'))
      if (shop.upi && !validUpi(shop.upi)) return setErr(t('Enter a valid UPI ID'))
      if (shop.gstin && !validGstin(shop.gstin)) return setErr(t('GST number'))
      setErr('')
      if (!items.length) setItems(starterMenu(shop.lang))
      setStep(2)
    }
    return (
      <div class="screen">
        <Top onBack={() => setStep(0)} />
        <main class="body">
          {bar}
          <h2 class="title big-title">{t('Your cafe')}</h2>
          <div class="stack">
            <label class="field"><span class="sr">{t('Cafe name')}</span><input placeholder={t('Cafe name')} value={shop.name} onInput={(e) => set({ name: e.currentTarget.value })} /></label>
            <label class="field"><span class="sr">{t('UPI ID')}</span><input placeholder="name@okaxis" inputMode="email" autocapitalize="off" value={shop.upi} onInput={(e) => set({ upi: e.currentTarget.value.trim() })} /></label>
            <label class="field"><span class="sr">{t('Address')}</span><input placeholder={t('Address')} value={shop.address} onInput={(e) => set({ address: e.currentTarget.value })} /></label>
            <label class="field"><span class="sr">{t('GST number')}</span><input placeholder={t('GST number')} autocapitalize="characters" value={shop.gstin} onInput={(e) => { const g = e.currentTarget.value.toUpperCase().trim(); set({ gstin: g, gst: !!g }) }} /></label>
          </div>
          {err ? <p class="err" role="alert">{err}</p> : null}
        </main>
        <div class="foot"><button class="btn wide" onClick={next}>{t('Continue')}</button></div>
      </div>
    )
  }

  if (step === 2) return (
    <div class="screen">
      <Top onBack={() => setStep(1)} />
      <main class="body">
        {bar}
        <h2 class="title big-title">{t('Your menu')}</h2>
        <div class="rows">
          {items.map((it, i) => (
            <label class="r">
              <input class="plain" aria-label={t('Name')} value={it.name} onInput={(e) => setItems(items.map((x, j) => (j === i ? { ...x, name: e.currentTarget.value } : x)))} />
              <span class="price-in">₹<input class="plain num" aria-label={`${t('Price')} ${it.name}`} inputMode="decimal" value={it.price / 100}
                onChange={(e) => { const p = toPaise(e.currentTarget.value); if (p !== null) setItems(items.map((x, j) => (j === i ? { ...x, price: p } : x))) }} /></span>
            </label>
          ))}
        </div>
      </main>
      <div class="foot"><button class="btn wide" disabled={!items.some((i) => i.name.trim())} onClick={() => { setItems(items.filter((i) => i.name.trim())); setStep(3) }}>{t('Continue')}</button></div>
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
      <Top onBack={() => setStep(2)} />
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
