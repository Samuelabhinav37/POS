import { useRef, useState } from 'preact/hooks'
import { about, makeBackup, noteBackup, readBackup, restoreBackup, type Backup } from './backup'
import { db, getShop } from './db'
import { t } from './i18n'
import { dayOf } from './orders'
import { personName } from './people'
import { dayCsv } from './print/receipts'
import { Icon, icons, saveFile, Sheet, useLive } from './ui'

export const when = (at: number) => new Date(at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

// Throws when the file was not saved: the share sheet on an iPhone or iPad can be closed
export async function saveBackup() {
  const b = await makeBackup()
  await saveFile(new File([JSON.stringify(b)], `pos-backup-${dayOf()}.json`, { type: 'application/json' }))
  await noteBackup(b.at)
}

export async function saveSales() {
  const [shop, paid, refunds] = await Promise.all([getShop(), db.orders.where('status').equals('paid').sortBy('paidAt'), db.refunds.orderBy('day').toArray()])
  await saveFile(new File(['\ufeff' + dayCsv(paid, refunds, (id) => personName(shop!, id))], `sales-to-${dayOf()}.csv`, { type: 'text/csv' })).catch(() => {})
}

// Picks a file, shows what is in it, and only then replaces what is here
export function OpenBackup({ children, class: cls, icon }: { children: string; class: string; icon?: boolean }) {
  const input = useRef<HTMLInputElement>(null)
  const [found, setFound] = useState<Backup>()
  const [err, setErr] = useState('')
  const here = useLive(() => db.orders.count()) ?? 0
  const read = async (f?: File) => {
    if (!f) return
    setErr('')
    try { setFound(readBackup(await f.text())) } catch (e) { setErr(t((e as Error).message)) }
    input.current!.value = '' // the same file can be picked again
  }
  const use = async () => {
    try { await restoreBackup(found!); location.reload() } catch { setFound(undefined); setErr(t('This backup is damaged')) }
  }
  const a = found && about(found)
  return <>
    <button class={cls} onClick={() => input.current!.click()}>{icon && <Icon d={icons.box} size={20} />}<span class={icon ? 'grow' : ''}>{children}</span>{cls === 'r' && <Icon d={icons.next} size={18} />}</button>
    <input ref={input} type="file" accept=".json,application/json" hidden aria-label={children} onChange={(e) => read(e.currentTarget.files?.[0])} />
    {err && <p class="err" role="alert">{err}</p>}
    {a && <Sheet onClose={() => setFound(undefined)} label={a.name}>
      <h2 class="h">{a.name}</h2>
      <div class="rows on-page" style="margin:16px 0">
        <div class="r"><span>{t('Saved')}</span><span>{when(a.at)}</span></div>
        <div class="r"><span>{t('Items')}</span><span class="num">{a.items}</span></div>
        <div class="r"><span>{t('Orders')}</span><span class="num">{a.orders}</span></div>
      </div>
      {here > 0 && <p class="danger" style="margin-bottom:16px">{t(here === 1 ? 'Replaces everything here, with its 1 order' : 'Replaces everything here, with its {n} orders', { n: here })}</p>}
      <button class="btn wide" onClick={use}>{t('Use this backup')}</button>
    </Sheet>}
  </>
}
