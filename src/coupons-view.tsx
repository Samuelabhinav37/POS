import { useState } from 'preact/hooks'
import { day } from './customers-view'
import { cleanCoupon, couponUse, ended, saveCoupon, toValue } from './coupons'
import { db, type Coupon } from './db'
import { t } from './i18n'
import { money } from './menu'
import { Field } from './setup'
import { Icon, icons, Sheet, Switch, useApp, useLive } from './ui'

const dayName = (d: string) => day(new Date(`${d}T12:00`).getTime())
const off = (c: Coupon) => t('{n} off', { n: c.kind === '%' ? `${c.value}%` : money(c.value).replace('.00', '') })

export function CouponsPane() {
  const { setSheet } = useApp()
  const list = useLive(async () => Promise.all((await db.coupons.toArray()).filter((c) => !c.stopped).sort((a, b) => b.at - a.at).map(async (c) => ({ c, ...(await couponUse(c.id)) }))))
  if (!list) return null
  return <>
    {list.length > 0 && <div class="rows">{list.map(({ c, used }) => (
      <button class="r" key={c.id} onClick={() => setSheet(<EditCoupon coupon={c} />)}>
        <span class="grow"><b class="cc">{c.code}</b><small>{off(c)}{c.until && `, ${t(ended(c) ? 'ended {day}' : 'until {day}', { day: dayName(c.until) })}`}</small></span>
        <span class="quiet num">{t('Used {n}', { n: used })}</span><Icon d={icons.next} size={18} />
      </button>
    ))}</div>}
    <button class="btn wide" onClick={() => setSheet(<EditCoupon />)}><Icon d={icons.plus} size={20} />{t('New coupon')}</button>
  </>
}

function EditCoupon({ coupon: old }: { coupon?: Coupon }) {
  const { setSheet, toast } = useApp()
  const [c, setC] = useState<Coupon>(() => old ?? { id: crypto.randomUUID(), code: '', kind: '%', value: 0, at: Date.now() })
  const [text, setText] = useState(!old ? '' : old.kind === '%' ? String(old.value) : (old.value / 100).toFixed(2))
  const [max, setMax] = useState(old?.max ? String(old.max) : '')
  const [err, setErr] = useState('')
  const use = useLive(async () => (old ? couponUse(old.id) : undefined))
  const close = () => setSheet(undefined)
  const set = (p: Partial<Coupon>) => { setErr(''); setC((x) => ({ ...x, ...p })) }
  const value = toValue(c.kind, text)
  const save = async () => {
    if (c.code.length < 3 || !value) return
    if (max && !/^[1-9]\d{0,5}$/.test(max)) return setErr(t('Enter a whole number, or nothing for no limit'))
    try { await saveCoupon({ ...c, value, max: Number(max) || undefined, until: c.until || undefined }); close() } catch (e) { setErr(t((e as Error).message)) }
  }
  const stop = async () => { await db.coupons.update(c.id, { stopped: Date.now() }); close(); toast(t('{name} stopped', { name: old!.code }), () => saveCoupon(old!).catch(() => toast(t('That code is taken')))) }
  return (
    <Sheet onClose={close} label={old?.code ?? t('New coupon')}>
      <form onSubmit={(e) => { e.preventDefault(); save() }}>
        <h2 class="h">{old?.code ?? t('New coupon')}</h2>
        <div class="stack on-page" style="margin:16px 0">
          <Field focus={!old} label={t('Code')} placeholder={t('Code, like SUMMER10')} value={c.code} onInput={(v) => set({ code: cleanCoupon(v).slice(0, 20) })} autocapitalize="characters" />
          <div class="choose">{(['%', '$'] as const).map((k) => <button type="button" aria-pressed={c.kind === k} onClick={() => { if (k !== c.kind) { set({ kind: k }); setText('') } }}>{t(k === '%' ? 'Percent' : 'Dollars')}</button>)}</div>
          <Field label={t('Amount off')} value={text} onInput={(v) => { setText(v); setErr('') }} inputMode="decimal" before={c.kind === '$' ? '$' : undefined} after={c.kind === '%' ? '%' : undefined} />
          <div class="rows on-page">
            <label class="r"><span>{t('Last day')}</span><input class="tm" type="date" aria-label={t('Last day')} value={c.until ?? ''} onInput={(e) => set({ until: e.currentTarget.value })} /></label>
            <div class="r"><span>{t('Once per customer')}</span><Switch on={!!c.once} label={t('Once per customer')} onChange={(once) => set({ once })} /></div>
            <label class="r"><span>{t('How many in all')}</span><input class="in" aria-label={t('How many in all')} placeholder={t('No limit')} inputMode="numeric" value={max} onInput={(e) => { setMax(e.currentTarget.value.trim()); setErr('') }} /></label>
            {use && <><div class="r"><span>{t('Used')}</span><span class="num">{use.used}</span></div><div class="r"><span>{t('Taken off')}</span><span class="num">{money(use.took)}</span></div></>}
          </div>
        </div>
        {err && <p class="err" role="alert" style="margin-bottom:16px">{err}</p>}
        <button class="btn wide" disabled={c.code.length < 3 || !value}>{t('Save')}</button>
        {old && <button type="button" class="textbtn danger" onClick={stop}>{t('Stop this coupon')}</button>}
      </form>
    </Sheet>
  )
}
