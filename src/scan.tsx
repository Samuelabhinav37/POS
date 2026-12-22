import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { cleanCode, lookup, type Product } from './barcode'
import { db, type Item } from './db'
import { t } from './i18n'
import { money, toCents, toStock } from './menu'
import { addLine, countStock, receiveStock } from './orders'
import { Field } from './setup'
import { setPrice as savePrice } from './sizes'
import { Icon, icons, Top, useApp, useLive } from './ui'

// A USB or Bluetooth scanner types the digits faster than a person can, then Enter.
// Catches that anywhere, puts back whatever field the digits landed in, and keeps the Enter from pressing anything.
export function useScanner(onCode: (raw: string) => void) {
  const latest = useRef(onCode)
  latest.current = onCode
  useEffect(() => {
    let digits = '', at = 0, field: Element | null = null, before = ''
    const onKey = (e: KeyboardEvent) => {
      const fast = e.timeStamp - at < 80
      at = e.timeStamp
      if (/^\d$/.test(e.key)) {
        if (!fast || !digits) {
          digits = ''
          field = document.activeElement
          before = field instanceof HTMLInputElement ? field.value : ''
        }
        digits += e.key
        return
      }
      if ((e.key === 'Enter' || e.key === 'Tab') && fast && digits.length >= 8) {
        e.preventDefault()
        e.stopImmediatePropagation()
        const el = document.activeElement
        if (el instanceof HTMLInputElement) {
          const wants = el === field && el.dataset.code !== undefined
          el.value = wants ? digits : el === field ? before : ''
          el.dispatchEvent(new Event('input', { bubbles: true }))
          if (wants) { digits = ''; setTimeout(() => el.blur()); return } // the field takes the barcode, and saves on leaving it
        }
        latest.current(digits)
      }
      digits = ''
    }
    addEventListener('keydown', onKey, true)
    return () => removeEventListener('keydown', onKey, true)
  }, [])
}

export function Camera({ onCode, qr }: { onCode: (raw: string) => void; qr?: boolean }) {
  const video = useRef<HTMLVideoElement>(null)
  const latest = useRef(onCode)
  latest.current = onCode
  const [off, setOff] = useState(false)
  useEffect(() => {
    let gone = false, stop: (() => void) | undefined
    import('./camera').then((c) => c.watch(video.current!, (raw) => latest.current(raw), () => gone, qr))
      .then((s) => { stop = s; if (gone) s() })
      .catch((e) => { console.warn('camera', e); if (!gone) setOff(true) })
    return () => { gone = true; stop?.() }
  }, [])
  return off
    ? <p class="cam-off">{t('No camera here, use a scanner or type the number')}</p>
    : <div class="cam"><video ref={video} muted playsInline aria-label={t('Camera')} /></div>
}

type Found = { code: string; item?: Item; product?: Product | null; offline?: boolean }

export function Scan({ scan }: { scan: { code?: string } }) {
  const { go, tab, toast, scanned, setDraft, setOptions } = useApp()
  const [found, setFound] = useState<Found>()
  const [busy, setBusy] = useState(false)
  const [typed, setTyped] = useState('')
  const selling = tab === 'Sell'
  const latest = useRef(scan)

  useEffect(() => {
    latest.current = scan
    if (!scan.code) return
    if (found) return toast(t('Save this one first'))
    const code = cleanCode(scan.code)
    toast('')
    if (!code) return toast(t('Not a full barcode, scan again'))
    ;(async () => {
      const item = await db.items.where('code').equals(code).first()
      if (item && selling) {
        if (item.options?.length) setOptions({ item })
        else setDraft((d) => ({ ...d, lines: addLine(d.lines, item) }))
        return toast(t('{name} added', { name: item.name }))
      }
      if (item) return setFound({ code, item })
      setBusy(true)
      const next: Found = await lookup(code).then((product) => ({ code, product }), () => ({ code, offline: true }))
      if (latest.current !== scan) return // closed or scanned something else meanwhile
      setBusy(false)
      setFound(next)
    })()
  }, [scan])
  useEffect(() => () => { latest.current = {} }, [])

  const done = (name: string, more: boolean) => {
    toast(t('{name} saved', { name }))
    if (more) { setTyped(''); setFound(undefined) } else go({ name: 'tabs' })
  }
  return (
    <div class="screen">
      <Top title={t('Scan')} onBack={() => (found ? setFound(undefined) : go({ name: 'tabs' }))} />
      {found ? <ScanForm key={found.code} found={found} onDone={done} /> : (
        <main class="body">
          {busy ? <div class="cam"><p role="status">{t('Looking it up')}</p></div> : <Camera onCode={scanned} />}
          <form class="stack" style="margin-top:16px" onSubmit={(e) => { e.preventDefault(); if (typed.trim()) scanned(typed) }}>
            <Field label={t('Barcode number')} placeholder={t('Or type the number')} value={typed} onInput={setTyped} inputMode="numeric" />
            <button class="btn wide soft" disabled={!typed.trim() || busy}>{t('Find')}</button>
          </form>
        </main>
      )}
    </div>
  )
}

function ScanForm({ found: { code, item, product, offline }, onDone }: { found: Found; onDone: (name: string, more: boolean) => void }) {
  const { tab, setDraft, approve } = useApp()
  const groups = useLive(async () => [...new Set((await db.items.orderBy('sort').toArray()).map((i) => i.group))]) ?? []
  const [name, setName] = useState(item?.name ?? product?.name ?? '')
  const [price, setPrice] = useState(item ? (item.price / 100).toFixed(2) : '')
  const [stock, setStock] = useState('')
  const [group, setGroup] = useState(item?.group ?? product?.group ?? 'Snacks')
  const [photo, setPhoto] = useState(true)
  const first = useRef<HTMLFormElement>(null)
  const selling = tab === 'Sell'
  useLayoutEffect(() => { first.current?.querySelector<HTMLInputElement>(name ? '.price-in input' : 'input')?.focus() }, [])

  const cents = toCents(price), n = toStock(stock)
  const ready = !!name.trim() && !!group.trim() && cents !== null && n !== null
  const save = (more: boolean) => { if (ready) approve(t('Owner PIN to add a new item'), () => write(more)) }
  const write = async (more: boolean) => {
    if (cents === null || n === null) return
    let row: Item
    if (item) {
      await savePrice(item, cents)
      if (n) await receiveStock([{ id: item.id, n }])
      row = { ...item, price: cents }
    } else {
      const sort = ((await db.items.orderBy('sort').last())?.sort ?? -1) + 1
      row = { id: crypto.randomUUID(), code, name: name.trim(), price: cents, group: group.trim(), sort, cal: product?.cal, ingredients: product?.ingredients, allergens: product?.allergens, typical: product ? true : undefined }
      await db.items.add(row)
      await countStock(row.id, n)
    }
    if (selling) setDraft((d) => ({ ...d, lines: addLine(d.lines, row) }))
    onDone(row.name, more)
  }
  const facts = item ?? product
  return (
    <form class="form" ref={first} onSubmit={(e) => { e.preventDefault(); save(!selling) }}>
      <main class="body">
        {facts ? (
          <div class="found">
            {photo && product?.image && <img src={product.image} alt="" referrerpolicy="no-referrer" onError={() => setPhoto(false)} />}
            <div><div class="h">{facts.name}</div>{product?.size && <small>{product.size}</small>}<small class="num">{code}</small></div>
          </div>
        ) : <>
          <p style="margin-bottom:16px">{t(offline ? 'Could not look it up, name it once and it is saved' : 'New barcode, name it once and it is saved')}</p>
          <Field label={t('Name')} value={name} onInput={setName} />
        </>}
        <div class="duo" style="margin-top:10px">
          <div class="price-in"><span class="lab">{t('Price')}</span><Field label={t('Price')} placeholder="0.00" value={price} onInput={setPrice} inputMode="decimal" before="$" /></div>
          <div><span class="lab">{t(item ? 'Add to stock' : 'In stock')}</span><Field label={t(item ? 'Add to stock' : 'In stock')} placeholder={t(item?.stock !== undefined ? '{n} now' : 'Not counted', { n: item?.stock ?? 0 })} value={stock} onInput={setStock} inputMode="numeric" /></div>
        </div>
        {!item && <div style="margin-top:14px"><span class="lab">{t('Group')}</span><Field label={t('Group')} value={group} onInput={setGroup} options={groups} /></div>}
        {facts && (facts.allergens?.length || facts.ingredients) && (
          <div class="rows" style="margin-top:16px">
            {!!facts.allergens?.length && <div class="r"><span>{t('Allergens')}</span><b>{facts.allergens.map((a) => t(a)).join(', ')}</b></div>}
            {facts.ingredients && <div class="r"><span class="grow"><small>{t('Ingredients')}</small>{facts.ingredients}</span></div>}
          </div>
        )}
        {product && <p class="hint" style="margin-top:12px">{t('Details from')} <a href={`https://world.openfoodfacts.org/product/${code}`} target="_blank" rel="noreferrer">Open Food Facts</a>, {t('check them against the pack')}</p>}
      </main>
      <div class="foot">
        <button class="btn wide" disabled={!ready}>{selling ? <>{t('Add to order')}{cents !== null && ` ${money(cents)}`}</> : t('Save and scan next')}</button>
        {!selling && <button type="button" class="textbtn" disabled={!ready} onClick={() => save(false)}>{t('Save')}</button>}
      </div>
    </form>
  )
}

export const ScanButton = ({ label }: { label?: boolean }) => {
  const { go } = useApp()
  return label
    ? <button class="btn sm soft" onClick={() => go({ name: 'scan' })}><Icon d={icons.scan} size={20} />{t('Scan')}</button>
    : <button class="iconbtn paper" aria-label={t('Scan')} onClick={() => go({ name: 'scan' })}><Icon d={icons.scan} /></button>
}
