import type { Shop } from './db'
import { t } from './i18n'

// Which till this device is. The first one is A, also in a shop that never had a second; its numbers have no letter in front.
// many = there are others, so what is on this screen matters to them
// by = who is at it, once staff have PINs
export const here: { till: string; many: boolean; by?: string } = { till: 'A', many: false }
export const setHere = (till = 'A', many = false) => { here.till = till; here.many = many }
export const mine = () => (here.till === 'A' ? undefined : here.till) // as it is written down: nothing for the first
export const tillOf = (x: { till?: string }) => x.till ?? 'A'
export const noOf = (o: { till?: string; token: number }) => `${o.till ?? ''}${o.token}`
export const tillOfBill = (billNo = '') => /^[A-Z]/.exec(billNo)?.[0] ?? 'A' // the till that took the last of the money
export const tillName = (shop: Pick<Shop, 'tills'>, till: string) => shop.tills?.[till] || t('Till {name}', { name: till })
