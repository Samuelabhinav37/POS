import { useEffect, useRef, useState } from 'preact/hooks'
import { undoPaid } from './cards'
import { useCardPay } from './cards-view'
import type { Order, SplitBy } from './db'
import { t } from './i18n'
import { money, toCents } from './menu'
import { giftOf, paidOf, priceLines } from './orders'
import { how, partRows, rowsToText } from './print/receipts'
import { PayCard, useCards } from './gift-view'
import { hasPaid, MAX, sharesOf, startSplit, unitsOf, whoOf } from './split'
import { Icon, icons, Keypad, share, Stepper, Top, useApp } from './ui'

const modes = [['even', 'Evenly'], ['item', 'By item'], ['amount', 'Amount']] as const

export function Split({ order }: { order?: Order }) {
  const { go, printJobs, shop } = useApp()
  const receipt = (o: Order, i: number) => {
    const rows = partRows(o, i, shop)
    return shop.printer === 'none' ? share(rowsToText(rows)) : printJobs([rows], { name: 'split', order: o.status === 'paid' ? o : undefined }, o.billNo)
  }
  if (!order) return <Open receipt={receipt} />
  return (
    <div class="screen split">
      <Top onBack={() => go({ name: 'tabs' })} title={`${t('Split')} ${money(order.bill!.total)}`} />
      <main class="body">
        <div class="left"><span>{t('All paid')}</span><b class="num">{money(order.bill!.total)}</b></div>
        <div class="prog"><i style="width:100%" /></div>
        <div class="rows">{order.payments!.map((p, i) => {
          const change = (p.given ?? p.amount) - p.amount
          return (
            <div class="r">
              <span>{p.guest === undefined ? how(p) : t('Guest {n}', { n: p.guest + 1 })}<small>{[...(p.guest === undefined ? [] : [how(p)]), ...(p.tip ? [`${t('Tip')} ${money(p.tip)}`] : []), ...(change ? [`${t('Change')} ${money(change)}`] : [])].join(', ')}</small></span>
              <span class="price num">{money(p.amount)}</span>
              <button class="btn sm soft" onClick={() => receipt(order, i)}>{t('Receipt')}</button>
            </div>
          )
        })}</div>
      </main>
      <div class="foot">
        <button class="btn wide" data-focus onClick={() => go({ name: 'tabs' })}>{t('Done')}</button>
        <button class="textbtn" onClick={() => go({ name: 'bill', order })}>{t('One receipt for all')}</button>
      </div>
    </div>
  )
}

function Open({ receipt }: { receipt: (o: Order, i: number) => unknown }) {
  const { shop, draft, setDraft, go, approve, setSheet } = useApp()
  const cards = useCards() && !giftOf(draft.lines)
  const last = draft.payments?.at(-1), change = last ? (last.given ?? last.amount) - last.amount : 0
  const s = draft.split ?? startSplit, payments = draft.payments ?? [], any = payments.length > 0
  const fixed = payments.some((p) => p.guest !== undefined || p.method !== 'gift') // a gift card before the split does not decide how to split
  const { total } = priceLines(draft.lines, shop, draft.discount, draft.type), left = total - paidOf(draft)
  const shares = sharesOf(draft, s, shop, left)
  const [tapped, setSel] = useState<number>()
  const [typed, setTyped] = useState('')
  const [err, setErr] = useState('')
  const had = useRef(payments.length)
  useEffect(() => { if (payments.length > had.current) { setSel(undefined); setTyped('') } had.current = payments.length }, [payments.length]) // paid by card, right here: on to the next guest
  const free = shares.findIndex((_, g) => !hasPaid(draft, g))
  const byAmount = s.mode === 'amount'
  const sel = tapped ?? (byAmount ? -1 : Math.max(0, free))
  // In payments: the one that is picked, or -1
  const at = byAmount ? sel : payments.findIndex((p) => p.guest === sel)
  const set = (p: Partial<SplitBy>) => { setErr(''); setDraft({ ...draft, split: { ...s, ...p } }) }
  const due = byAmount ? Math.min(toCents(typed) ?? 0, left) : at < 0 ? shares[sel] ?? 0 : 0
  const pay = (name: 'cash' | 'qr') => go({ name, part: { amount: due, guest: byAmount ? undefined : sel } })
  const card = useCardPay(due, { amount: due, guest: byAmount ? undefined : sel })
  const undo = async () => {
    try { setDraft({ ...draft, payments: (await undoPaid(draft.id!, at)).payments }); setErr(''); if (byAmount) setSel(undefined) } catch (e) { setErr(t((e as Error).message)) }
  }
  const guests = (add?: boolean) => (
    <div class="guests" role="group" aria-label={t('Guests')}>
      {byAmount
        ? payments.map((p, i) => <button data-paid aria-pressed={sel === i} onClick={() => setSel(sel === i ? undefined : i)}><small>{t('Paid')}</small><b class="num">{money(p.amount - (p.tip ?? 0))}</b></button>)
        : shares.map((n, g) => {
          const p = payments.find((x) => x.guest === g)
          return <button data-paid={!!p} aria-pressed={sel === g} aria-label={`${t('Guest {n}', { n: g + 1 })}${p ? `, ${t('Paid')}` : ''}, ${money(p ? p.amount - (p.tip ?? 0) : n)}`} onClick={() => { setErr(''); setSel(g) }}><small>{p ? t('Paid') : t('Guest {n}', { n: g + 1 })}</small><b class="num">{money(p ? p.amount - (p.tip ?? 0) : n)}</b></button>
        })}
      {add && s.guests < MAX && <button class="more" aria-label={t('Add guest')} onClick={() => { set({ guests: s.guests + 1 }); setSel(s.guests) }}><Icon d={icons.plus} /></button>}
    </div>
  )
  return (
    <div class="screen split">
      <Top onBack={() => go({ name: 'tabs' })} title={`${t('Split')} ${money(total)}`} />
      <main class="body">
        <div class="left"><span>{t('Left to pay')}</span><b class="num">{money(left)}</b></div>
        <div class="prog"><i style={{ width: `${total ? (paidOf(draft) / total) * 100 : 0}%` }} /></div>
        {change > 0 && <div class="left" role="status"><span>{last!.guest === undefined ? t('Change') : t('Change for guest {n}', { n: last!.guest + 1 })}</span><b class="num">{money(change)}</b></div>}
        <div class="choose three" style="margin-bottom:12px">{modes.map(([k, name]) => <button aria-pressed={s.mode === k} disabled={fixed && s.mode !== k} onClick={() => { set({ mode: k }); setSel(undefined) }}>{t(name)}</button>)}</div>
        {s.mode === 'even' && <>
          <div class="rows"><div class="r"><span>{t('Guests')}</span>{fixed ? <span class="num">{s.guests}</span> : <Stepper qty={s.guests} label={t('Guests')} onChange={(n) => { set({ guests: Math.min(MAX, Math.max(2, n)) }); setSel(undefined) }} />}</div></div>
          {guests()}
        </>}
        {s.mode === 'item' && <>
          {guests(true)}
          <div class="rows">{unitsOf(draft.lines).map((u) => {
            const who = whoOf(s, u.id)
            return (
              <button class="r" key={u.id} aria-pressed={who.includes(sel)} disabled={at >= 0 || who.some((g) => hasPaid(draft, g))}
                onClick={() => set({ who: { ...s.who, [u.id]: who.includes(sel) ? who.filter((g) => g !== sel) : [...who, sel].sort() } })}>
                <span>{u.name}{u.picks.length > 0 && <small>{u.picks.map((p) => t(p)).join(', ')}</small>}</span>
                <span class="eat">{who.map((g) => <i data-on={g === sel}>{g + 1}</i>)}</span>
                <span class="price num">{money(u.price)}</span>
              </button>
            )
          })}</div>
        </>}
        {byAmount && <>
          {any && guests()}
          {at < 0 && <>
            <div class="amount" aria-live="polite"><div class="huge">${typed || '0'}</div></div>
            <div class="choose three" style="margin-bottom:12px">{([['Half', Math.round(left / 2)], ['A third', Math.round(left / 3)], ['The rest', left]] as const).map(([name, n]) => <button onClick={() => setTyped((n / 100).toFixed(2))}>{t(name)}</button>)}</div>
            <Keypad value={typed} onChange={setTyped} onEnter={() => { if (due) card ? card.start() : pay('cash') }} />
          </>}
        </>}
        {err && <p class="err" role="alert">{err}</p>}
      </main>
      <div class="foot">
      {card && at < 0 && <button class="btn wide" disabled={card.off} onClick={card.start}><Icon d={icons.card} size={20} />{t('Card')}{due > 0 && ` ${money(due)}`}</button>}
      <div class="ways">
        {at >= 0 ? <>
          <button class="btn soft" onClick={() => receipt({ ...draft, status: 'open' } as Order, at)}>{t('Receipt')}</button>
          <button class="btn soft" onClick={() => approve(t('Owner PIN to undo the payment'), undo)}>{t('Undo payment')}</button>
        </> : <>
          {shop.qr && <button class="btn soft" disabled={!due} onClick={() => pay('qr')}><Icon d={icons.qr} size={20} />QR</button>}
          {cards && <button class="btn soft" disabled={!due} aria-label={t('Gift card')} onClick={() => setSheet(<PayCard part={{ amount: due, guest: byAmount ? undefined : sel }} />)}><Icon d={icons.gift} size={20} /><span class="wide-only">{t('Gift card')}</span></button>}
          <button class={card ? 'btn soft' : 'btn'} disabled={!due} onClick={() => pay('cash')}><Icon d={icons.cash} size={20} />{t('Cash')}{due > 0 && !card && ` ${money(due)}`}</button>
        </>}
      </div></div>
    </div>
  )
}
