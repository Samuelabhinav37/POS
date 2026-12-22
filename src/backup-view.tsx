import { useRef, useState } from 'preact/hooks'
import { about, lastBackup, makeBackup, noteBackup, readBackup, restoreBackup, type Backup } from './backup'
import { db } from './db'
import { t } from './i18n'
import { dayOf } from './orders'
import { dayCsv } from './print/receipts'
import { Icon, icons, saveFile, Sheet, Switch, Top, useApp, useLive } from './ui'

const when = (at: number) => new Date(at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

// Throws when the file was not saved: the share sheet on an iPhone or iPad can be closed
export async function saveBackup() {
  const b = await makeBackup()
  await saveFile(new File([JSON.stringify(b)], `pos-backup-${dayOf()}.json`, { type: 'application/json' }))
  await noteBackup(b.at)
}

// Picks a file, shows what is in it, and only then replaces what is here
export function OpenBackup({ children, class: cls }: { children: string; class: string }) {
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
    <button class={cls} onClick={() => input.current!.click()}><span>{children}</span>{cls === 'r' && <Icon d={icons.next} size={18} />}</button>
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

export function BackupView() {
  const { shop, setShop, go } = useApp()
  const last = useLive(async () => (await lastBackup()) ?? 0)
  const [done, setDone] = useState(false)
  const all = async () => {
    const [paid, refunds] = await Promise.all([db.orders.where('status').equals('paid').sortBy('paidAt'), db.refunds.orderBy('day').toArray()])
    saveFile(new File(['\ufeff' + dayCsv(paid, refunds)], `sales-to-${dayOf()}.csv`, { type: 'text/csv' })).catch(() => {})
  }
  return (
    <div class="screen">
      <Top onBack={() => go({ name: 'tabs' })} title={t('Backup')} />
      <main class="body">
        <div class="rows">
          <div class="r"><span>{t('Last backup')}</span><span class={last ? '' : 'danger'}>{last === undefined ? '' : last ? when(last) : t('Never')}</span></div>
          <div class="r"><span>{t('Every time you close the day')}</span><Switch on={shop.autoBackup ?? true} label={t('Every time you close the day')} onChange={(autoBackup) => setShop({ ...shop, autoBackup })} /></div>
        </div>
        <h2 class="sec">{t('New device')}</h2>
        <div class="rows"><OpenBackup class="r">{t('Open a backup')}</OpenBackup></div>
        <h2 class="sec">{t('For your accountant')}</h2>
        <div class="rows"><button class="r" onClick={all}><span>{t('All sales as a spreadsheet')}</span><Icon d={icons.next} size={18} /></button></div>
      </main>
      <div class="foot"><button class="btn wide" onClick={() => saveBackup().then(() => setDone(true), () => {})}>{t(done ? 'Backed up' : 'Back up now')}</button></div>
    </div>
  )
}
