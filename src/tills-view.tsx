import { useState } from 'preact/hooks'
import { readerOf } from './cards'
import { db, type Order } from './db'
import { t } from './i18n'
import { isLost } from './link'
import { money } from './menu'
import { leftOf, priceLines, servesFood } from './orders'
import { personName } from './people'
import { where } from './print/receipts'
import { beyond, plus } from './settle'
import { keepBoth, putTogether } from './tables'
import { here, noOf, tillName, tillOf } from './till'
import { Icon, icons, Sheet, useApp, useLive, useNow, useOnline } from './ui'

// The two halves of an order that was changed on two tills, as long as nobody has said what to do with them
export type Pair = { o: Order; extra: Order }
export function pairOf(o: Order, open: Order[]): Pair | undefined {
  const extra = o.clash ? o : open.find((x) => x.clash === o.id), first = extra && open.find((x) => x.id === extra.clash)
  return extra && first && { o: first, extra }
}
const nameOf = (o: Order) => (o.type === 'table' && o.table ? where(o) : t('Order #{n}', { n: noOf(o) }))

// Taps on an order that waits: straight to it, unless another till has it or it was changed on two
export function useOpen() {
  const { tills, setSheet } = useApp()
  return (o: Order, open: Order[], then: (o: Order) => unknown) => {
    const pair = pairOf(o, open)
    if (pair) setSheet(<Changed {...pair} />)
    else if (tills.length && o.on && o.on !== here.till) setSheet(<TakeOver o={o} then={then} />)
    else then(o)
  }
}

function TakeOver({ o, then }: { o: Order; then: (o: Order) => unknown }) {
  const { shop, setSheet, me } = useApp()
  const close = () => setSheet(undefined), name = personName(shop, o.onBy), title = t('Order #{n}', { n: noOf(o) })
  const take = async () => {
    await db.orders.update(o.id, { on: here.till, onBy: me?.id })
    const now = await db.orders.get(o.id)
    close()
    if (now?.status === 'open') then(now)
  }
  return (
    <Sheet label={title} onClose={close}>
      <h2 class="h">{title}</h2>
      <div class="rows on-page" style="margin:16px 0">
        <div class="r"><span>{t('Open on')}</span><span>{tillName(shop, o.on!)}</span></div>
        {name && <div class="r"><span>{t('Selling')}</span><span>{name}</span></div>}
        <div class="r"><span>{servesFood(shop) ? where(o) : o.who ?? t('To pay')}</span><span class="num">{money(leftOf(o, shop))}</span></div>
      </div>
      <button class="btn wide" data-focus onClick={take}>{t('Take over here')}</button>
    </Sheet>
  )
}

export function Changed({ o, extra }: Pair) {
  const { shop, setSheet } = useApp()
  const [err, setErr] = useState('')
  const close = () => setSheet(undefined), title = t('{name}, changed on two tills', { name: nameOf(o) })
  const added = extra.added?.lines ?? [], both = beyond(o.lines, added), theirs = beyond(o.lines, both)
  const total = priceLines(beyond(plus(o.lines, extra.lines), extra.less), shop, o.discount, o.type).total
  const locked = !!(o.payments?.length || extra.payments?.length || o.charge || extra.charge)
  const act = (run: () => Promise<unknown>) => run().then(close, (e) => setErr(t((e as Error).message)))
  const rows = (lines: Order['lines'], note: string, own = true) => lines.map((l) => (
    <div class="r"><b class="num">{l.qty}</b><span class="grow">{l.name}<small class={own ? 'ready' : ''}>{note}</small></span><span class="num">{money(l.price * l.qty)}</span></div>
  ))
  return (
    <Sheet label={title} onClose={close}>
      <h2 class="h">{title}</h2>
      <div class="rows on-page" style="margin:16px 0">
        {rows(both, t('On both'), false)}
        {rows(theirs, t('Added on {till}', { till: tillName(shop, extra.added?.till ?? tillOf(o)) }))}
        {rows(extra.lines, t('Added on {till}', { till: tillName(shop, tillOf(extra)) }))}
        {rows(extra.less ?? [], t('Taken off on {till}', { till: tillName(shop, tillOf(extra)) }))}
      </div>
      {err && <p class="err" role="alert" style="margin:0 0 16px">{err}</p>}
      {!locked && <button class="btn wide" data-focus onClick={() => act(() => putTogether(extra.id))}>{t('Put together, {n}', { n: money(total) })}</button>}
      <button class="btn wide soft" style="margin-top:8px" onClick={() => act(() => keepBoth(extra.id))}>{t('Keep as two orders')}</button>
    </Sheet>
  )
}

// What matters when there are more tills: this one is cut off, or an order needs a decision
export function TillLine() {
  const { tills, setSheet, shop, draft } = useApp()
  const now = useNow(1000), online = useOnline()
  const me = useLive(() => db.link.get('me'))
  const open = useLive(() => db.orders.where('status').equals('open').toArray()) ?? []
  const waits = useLive(() => db.charges.toArray())?.filter((c) => c.orderId !== draft.id) ?? []
  const late = open.find((o) => waits.some((c) => c.orderId === o.id)), cards = !!me?.email && !!readerOf(shop)
  if (late) return <div class="wait-line" role="status"><Icon d={icons.card} size={20} /><span>{t(waits.length > 1 ? '{n} orders are waiting for their card' : 'Order #{no} is waiting for its card', { n: waits.length, no: noOf(late) })}</span></div>
  if ((tills.length || cards) && (isLost(me, now) || (cards && !online))) return <div class="wait-line" role="status"><Icon d={cards ? icons.noWifi : icons.off} size={20} /><span>{t(!cards ? 'No internet, other tills cannot see new orders' : tills.length ? 'No internet for cards and other tills' : 'No internet, cards do not work now')}</span></div>
  const pair = open.map((o) => o.clash && pairOf(o, open)).find(Boolean) as Pair | undefined
  return pair ? <div class="wait-line" role="status"><Icon d={icons.copy} size={20} /><span class="grow">{t('{name} was changed on two tills', { name: nameOf(pair.o) })}</span><button onClick={() => setSheet(<Changed {...pair} />)}>{t('Look')}</button></div> : null
}
