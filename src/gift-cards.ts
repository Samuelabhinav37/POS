import { db, type CardMove, type OrderLine } from './db'
import { addCash } from './orders'
import { newId } from './outbox'
import { LETTERS } from './people'

export const LEAST = 500, MOST = 50_000 // what a card is sold for, in cents
export const FREE = 1500 // less than this left is paid out by anyone; California asks for it under $15
export const cleanCard = (s: string) => s.toUpperCase().replace(/[^0-9A-Z]/g, '')
export const niceCard = (code: string) => code.match(/.{1,4}/g)!.join(' ')
export const tail = (code = '') => code.slice(-4)
// The last one is a letter, so a scanner's Enter never makes the end of it look like a barcode
export const newCard = () => [...crypto.getRandomValues(new Uint8Array(12))].map((n, i) => (i < 11 ? LETTERS[n % 32] : LETTERS[8 + (n % 24)])).join('')

export const giftLine = (price: number, card?: string): OrderLine => ({ key: `gift:${crypto.randomUUID()}`, itemId: '', name: 'Gift card', price, qty: 1, picks: [], taxFree: true, gift: true, card })

type More = Pick<CardMove, 'orderId' | 'by' | 'ok'>
const write = (card: string, kind: CardMove['kind'], n: number, left: number, day: string, now: Date, more: More) => db.cardMoves.add({ ...more, id: newId(), card, kind, n, left, day, at: now.getTime() })

// The one place a balance changes, inside the caller's transaction. Returns what is left.
export async function moveCard(card: string, kind: CardMove['kind'], n: number, day: string, now: Date, more: More = {}) {
  const c = await db.cards.get(card)
  if (!c) throw new Error('No such gift card')
  const left = c.balance + n
  if (!Number.isSafeInteger(left) || left < 0) throw new Error('Not enough on the gift card')
  await db.cards.update(card, { balance: left })
  await write(card, kind, n, left, day, now, more)
  return left
}
export async function issueCard(card: string, amount: number, day: string, now: Date, more: More) {
  if (await db.cards.get(card)) throw new Error('That gift card is already sold')
  await db.cards.add({ id: card, amount, balance: amount, at: now.getTime() })
  await write(card, 'sold', amount, amount, day, now, more)
}

// What is left, in cash. It leaves the drawer, so the drawer has to know.
export const payOut = (card: string, day: string, now = new Date(), who: Pick<CardMove, 'by' | 'ok'> = {}) => db.transaction('rw', db.cards, db.cardMoves, db.cash, async () => {
  const n = (await db.cards.get(card))?.balance ?? 0
  if (!n) throw new Error('Nothing left on the gift card')
  await moveCard(card, 'cash', -n, day, now, who)
  await addCash(-n, 'Gift card paid out', now, who)
  return n
})
