import { useState } from 'preact/hooks'
import { db, type Tax } from './db'
import { t } from './i18n'
import { toRate } from './menu'
import { servesFood } from './orders'
import { Field } from './setup'
import { putOn } from './tax'
import { Icon, icons, Sheet, Switch, useApp, useLive } from './ui'

export function TaxRows() {
  const { shop, setSheet } = useApp()
  const row = (name: string, rate: number, open: preact.JSX.Element) => <button class="r" onClick={() => setSheet(open)}><span class="grow clip">{name}</span><span class="num">{rate}%</span><Icon d={icons.next} size={18} /></button>
  return <>
    <div class="rows">
      {row(t('Sales tax'), shop.taxRate, <TaxSheet />)}
      {shop.taxes?.map((x) => row(x.name, x.rate, <TaxSheet key={x.id} tax={x} />))}
    </div>
    <button class="btn wide soft" onClick={() => setSheet(<TaxSheet tax={{ id: '', name: '', rate: NaN }} />)}><Icon d={icons.plus} size={20} />{t('Add a tax')}</button>
  </>
}

// One tax. Without `tax` it is the usual one, which has no name of its own and cannot go; an empty id is a new one.
function TaxSheet({ tax }: { tax?: Tax }) {
  const { shop, setShop, setSheet, toast } = useApp()
  const [name, setName] = useState(tax?.name ?? '')
  const [text, setText] = useState(tax ? (tax.id ? String(tax.rate) : '') : String(shop.taxRate))
  const [here, setHere] = useState(!!(tax ? tax.here : shop.taxHere))
  const [turned, setTurned] = useState<Record<string, boolean>>({}) // items switched on or off, saved together with the rest
  const [picking, setPicking] = useState(false)
  const [err, setErr] = useState('')
  const items = useLive(() => db.items.orderBy('sort').filter((i) => !i.of).toArray())
  const close = () => setSheet(undefined)
  if (!items) return null
  const known = (id?: string) => shop.taxes?.find((x) => x.id === id)?.id
  const was = (i: (typeof items)[number]) => !i.taxFree && (tax ? !!tax.id && i.tax === tax.id : !known(i.tax))
  const on = items.filter((i) => turned[i.id] ?? was(i))
  const title = tax ? tax.name || t('New tax') : t('Sales tax')
  const save = async () => {
    const rate = toRate(text), n = name.trim()
    if (tax && !n) return setErr(t('Enter a name'))
    if (tax && [t('Sales tax'), ...(shop.taxes ?? []).filter((x) => x.id !== tax.id).map((x) => x.name)].some((x) => x.toLowerCase() === n.toLowerCase())) return setErr(t('That name is taken'))
    if (rate === null) return setErr(t('Enter a rate, 0 if none'))
    const next: Tax = { id: tax?.id || crypto.randomUUID(), name: n, rate, here: here || undefined }
    const change = (to: boolean) => items.filter((i) => turned[i.id] === to && was(i) !== to).map((i) => i.id)
    await setShop((s) => (tax ? { taxes: tax.id ? s.taxes?.map((x) => (x.id === tax.id ? next : x)) : [...s.taxes ?? [], next] } : { taxRate: rate, taxHere: here || undefined }))
    await putOn(change(true), tax ? next.id : undefined)
    await putOn(change(false), tax ? undefined : false) // off a tax of its own is back to the usual one, off the usual one is no tax
    close()
  }
  const remove = async () => {
    await setShop((s) => ({ taxes: s.taxes?.filter((x) => x.id !== tax!.id) })) // its items have the usual tax now
    close()
    toast(t('{name} removed', { name: tax!.name }), () => setShop((s) => ({ taxes: [...s.taxes ?? [], tax!] })))
  }
  if (picking) return (
    <Sheet onClose={() => setPicking(false)} label={t('Items')}>
      <h2 class="h">{t('Items')}</h2>
      <div class="rows on-page" style="margin:16px 0">{items.map((i) => <div class="r" key={i.id}><span>{i.name}</span><Switch on={on.includes(i)} label={i.name} onChange={(v) => setTurned({ ...turned, [i.id]: v })} /></div>)}</div>
      <button class="btn wide" onClick={() => setPicking(false)}>{t('Done')}</button>
    </Sheet>
  )
  return (
    <Sheet onClose={close} label={title}>
      <form onSubmit={(e) => { e.preventDefault(); save() }}>
        <h2 class="h">{title}</h2>
        <div class="stack on-page" style="margin:16px 0">
          {tax && <div><span class="lab">{t('Name')}</span><Field focus={!tax.id} label={t('Name')} placeholder={t('Alcohol')} value={name} onInput={(v) => { setName(v); setErr('') }} maxLength={30} /></div>}
          <div><span class="lab">{t('Rate')}</span><Field label={t('Rate')} placeholder="" value={text} onInput={(v) => { setText(v); setErr('') }} inputMode="decimal" after="%" /></div>
          <div class="rows on-page">
            <button type="button" class="r" onClick={() => setPicking(true)}><span class="grow">{t('Items')}</span><span class="num">{on.length}</span><Icon d={icons.next} size={18} /></button>
            {servesFood(shop) && <div class="r"><span>{t('Charge on to go orders')}</span><Switch on={!here} label={t('Charge on to go orders')} onChange={(v) => setHere(!v)} /></div>}
          </div>
        </div>
        {err && <p class="err" role="alert" style="margin-bottom:16px">{err}</p>}
        <button class="btn wide">{t('Save')}</button>
        {tax?.id && <button type="button" class="textbtn danger" onClick={remove}>{t('Delete tax')}</button>}
      </form>
    </Sheet>
  )
}
