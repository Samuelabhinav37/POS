import { useState } from 'preact/hooks'
import { OpenBackup } from './backup-view'
import { blankShop as blank, db, saveShop, type Item, type Kind, type Shop } from './db'
import { t } from './i18n'
import { starterMenu, toCents, toRate, validQr } from './menu'
import { servesFood } from './orders'
import { connectPrinter, hasBluetooth, printRows } from './print/run'
import { Existing } from './sign-view'
import { saveItem } from './sizes'
import { Icon, icons, Switch, Top } from './ui'

export const kinds: [Kind, string][] = [['cafe', 'Café'], ['restaurant', 'Restaurant'], ['shop', 'Shop'], ['salon', 'Salon']]

export const Field = ({ label, value, onInput, placeholder = label, before, after, options, focus, code, ...rest }:
  { label: string; value: string; onInput: (v: string) => void; placeholder?: string; before?: string; after?: string; options?: string[]; focus?: boolean; code?: boolean; maxLength?: number; inputMode?: 'decimal' | 'numeric' | 'url' | 'tel' | 'email'; autocapitalize?: 'off' | 'characters' }) => (
  <label class="field">
    {before && <span class="quiet">{before}</span>}
    <input data-focus={focus || undefined} data-code={code || undefined} aria-label={label} placeholder={placeholder} value={value} onInput={(e) => onInput(e.currentTarget.value)} list={options && 'groups'} {...rest} />
    {options && <datalist id="groups">{options.map((o) => <option value={o} />)}</datalist>}
    {after && <span class="quiet">{after}</span>}
  </label>
)

// Name, tax, address and payment link: asked once, in setup
function ShopFields({ shop, tax, set, setTax }: { shop: Shop; tax: string; set: (p: Partial<Shop>) => void; setTax: (v: string) => void }) {
  return (
    <div class="stack">
      <Field label={t('Shop name')} value={shop.name} onInput={(name) => set({ name })} />
      <Field label={t('Sales tax')} value={tax} onInput={setTax} inputMode="decimal" after="%" />
      <Field label={t('Address')} value={shop.address} onInput={(address) => set({ address })} />
      <Field label={t('Payment link')} placeholder={t('Payment link for QR, like Venmo')} value={shop.qr} onInput={(v) => set({ qr: v.trim() })} inputMode="url" autocapitalize="off" />
    </div>
  )
}

function shopError(shop: Shop, tax: string) {
  if (!shop.name.trim()) return t('Enter a shop name')
  if (toRate(tax) === null) return t('Enter sales tax, 0 if none')
  if (shop.qr && !validQr(shop.qr)) return t('Payment link starts with https://')
  return ''
}

export function Setup({ onDone, onKitchen }: { onDone: (s: Shop) => void; onKitchen: () => void }) {
  const [step, setStep] = useState(0)
  const [shop, setShop] = useState(blank)
  const [tax, setTax] = useState('')
  const [items, setItems] = useState<Item[]>(() => starterMenu(blank.kind))
  const [printer, setPrinter] = useState('')
  const [err, setErr] = useState('')
  const [old, setOld] = useState(false)
  const set = (p: Partial<Shop>) => setShop({ ...shop, ...p })
  const patch = (i: number, p: Partial<Item>) => setItems(items.map((x, j) => (j === i ? { ...x, ...p } : x)))

  const finish = async (s: Shop) => {
    await db.transaction('rw', db.items, db.kv, async () => {
      for (const i of items) await saveItem(i)
      await saveShop(s)
    })
    onDone(s)
  }
  const page = (title: string, body: preact.ComponentChildren, foot: preact.ComponentChildren) => (
    <div class="setup">
      <Top title={title} onBack={step ? () => { setErr(''); setStep(step - 1) } : undefined}
        right={<span class="steps" role="img" aria-label={t('Step {n} of 3', { n: step + 1 })}>{[0, 1, 2].map((i) => <i data-on={i <= step} />)}</span>} />
      <main class="body">{body}{err && <p class="err" role="alert">{err}</p>}</main>
      <div class="foot">{foot}</div>
    </div>
  )

  if (old) return <Existing onBack={() => setOld(false)} onKitchen={onKitchen}><OpenBackup class="r" icon>{t('Open a backup file')}</OpenBackup></Existing>
  if (step === 0) {
    const next = () => {
      const e = shopError(shop, tax)
      setErr(e)
      if (e) return
      set({ taxRate: toRate(tax)! })
      setStep(1)
    }
    return page(t('What do you sell?'), <>
      <div class="kinds" role="radiogroup" aria-label={t('What do you sell?')}>
        {kinds.map(([k, name]) => (
          <button role="radio" aria-checked={shop.kind === k} onClick={() => { set({ kind: k, kitchen: servesFood({ kind: k }) }); if (k !== shop.kind) setItems(starterMenu(k)) }}><Icon d={icons[k]} />{t(name)}</button>
        ))}
      </div>
      <h2 class="h" style="margin:28px 0 12px">{t('Your shop')}</h2>
      <ShopFields shop={shop} tax={tax} set={set} setTax={setTax} />
    </>, <><button class="btn wide" onClick={next}>{t('Continue')}</button><button class="textbtn" onClick={() => setOld(true)}>{t('I already have a shop')}</button></>)
  }

  if (step === 1) return page(t('Your menu'), (
    <div class="rows">
      {items.map((it, i) => (
        <div class="r" key={it.id}>
          <input class="plain" aria-label={t('Name')} value={it.name} onInput={(e) => patch(i, { name: e.currentTarget.value })} />
          <label class="price"><span class="quiet">$</span><input class="plain num" aria-label={`${t('Price')} ${it.name}`} inputMode="decimal" value={(it.price / 100).toFixed(2)}
            onChange={(e) => { const p = toCents(e.currentTarget.value); if (p === null) e.currentTarget.value = (it.price / 100).toFixed(2); else patch(i, { price: p }) }} /></label>
          <button class="iconbtn quiet" aria-label={`${t('Remove')} ${it.name}`} onClick={() => setItems(items.filter((_, j) => j !== i))}><Icon d={icons.x} size={18} /></button>
        </div>
      ))}
    </div>
  ), <button class="btn wide" disabled={!items.some((i) => i.name.trim())} onClick={() => { setItems(items.filter((i) => i.name.trim())); setStep(2) }}>{t('Continue')}</button>)

  const connect = async () => {
    setErr('')
    try {
      setPrinter(await connectPrinter())
      set({ printer: 'bluetooth' })
    } catch {
      setErr(t('Printer not found'))
    }
  }
  return page(t('Printer'), <>
    <PrinterRows shop={shop} set={set} printer={printer} connect={connect} />
    {printer && <button class="btn wide soft" style="margin-top:16px" onClick={() => testPrint(shop).catch(() => setErr(t('Printer not found')))}><Icon d={icons.print} size={20} />{t('Test print')}</button>}
  </>, <>
    <button class="btn wide" onClick={() => finish(shop)}>{t('Start selling')}</button>
    {!printer && <p class="hint">{t('You can connect a printer later')}</p>}
  </>)
}

export const testPrint = (shop: Shop) => printRows([{ text: shop.name, center: true, bold: true, size: 2 }, { text: t('Test print'), center: true }], shop)

function PrinterRows({ shop, set, printer, connect }: { shop: Shop; set: (p: Partial<Shop>) => void; printer: string; connect: () => void }) {
  return (
    <div class="rows">
      <div class="r"><span class="with-icon"><Icon d={icons.bt} size={20} />{printer || t('Bluetooth printer')}</span>
        {printer ? <span class="tag">{t('Connected')}</span> : <button class="link" onClick={connect} disabled={!hasBluetooth()}>{t('Connect')}</button>}</div>
      <div class="r"><span>{t('Paper')}</span><span class="pills tight">{([58, 80] as const).map((p) => <button class="pill" aria-pressed={shop.paper === p} onClick={() => set({ paper: p })}>{p} mm</button>)}</span></div>
      {servesFood(shop) && <div class="r"><span>{t('Kitchen ticket')}</span><Switch on={shop.kitchen} label={t('Kitchen ticket')} onChange={(v) => set({ kitchen: v })} /></div>}
    </div>
  )
}
