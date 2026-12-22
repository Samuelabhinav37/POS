import type { About } from '../shared/rows'
import { changeShop, db } from './db'
import { ask, Refused } from './link'
import { begin } from './rows'

export type Pass = { pass: string; shop?: string; about?: About; email: string }
// The code comes back only from a server that is not online yet, where no email is sent
export const mailCode = (email: string) => ask<{ code?: string }>('mail', undefined, { email })
export const sign = async (email: string, code: string): Promise<Pass> => ({ ...await ask<Omit<Pass, 'email'>>('sign', undefined, { email, code }), email: email.trim().toLowerCase() })
// The code from another till
export const joinTill = (code: string) => ask<Pass>('join', undefined, { code })
// `as` = the till this device takes over from
export async function enter(p: Pass, as?: string) {
  const me = await db.link.get('me'), start = !!await db.kv.get('shop')
  await begin({ ...await ask<{ shop: string; key: string; fresh: boolean; orders: number; name: string; bill: number }>('enter', undefined, { pass: p.pass, as, start, shop: me?.shop, key: me?.key, till: me?.till }), email: p.email })
}
const here = async (act: 'signout' | 'wipe', lose: object) => {
  const me = (await db.link.get('me'))!
  if (await db.charges.count()) throw new Refused(423) // nobody could ask about it any more
  await ask(`shop/${me.shop}/${act}`, me.key)
  await db.link.update('me', { email: undefined, sale: undefined, ...lose })
}
export const signOut = () => here('signout', {})
export const wipe = async () => { await here('wipe', { data: undefined }); await changeShop({ cards: undefined }) }

export const whyNot = (e: unknown) => (!(e instanceof Refused) ? 'No connection' : e.status === 429 ? 'Too many tries, wait a while' : e.status === 400 ? 'That is not an email address' : e.status === 503 ? 'Emails cannot be sent right now' : e.status === 423 ? 'A card is not finished yet' : e.status === 409 ? 'This shop has too many devices' : 'That did not work, try again')
