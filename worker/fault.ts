import { faultOf, PLACE, clean, type Fault } from '../shared/fault'
import type { Env } from './index'

export type Mail = { subject: string; text: string }

// What a till says about itself is not to be trusted: anybody can send this
export function readFault(b: Record<string, unknown>): Fault | undefined {
  const text = (v: unknown, most: number) => (typeof v === 'string' ? v.slice(0, most).replace(/[^\x20-\x7e]+/g, ' ') : '')
  const what = clean(text(b.text, 400))
  if (!what) return
  return { text: what, at: Array.isArray(b.at) ? b.at.filter((p) => typeof p === 'string' && PLACE.test(p)).slice(0, 6) : [], version: /^\w{1,40}$/.exec(text(b.version, 40))?.[0], device: text(b.device, 200).replace(/https?:\S+/g, ''), shop: text(b.shop, 100) }
}

// The server's own. Never throws: what went wrong first is what matters.
export async function fault(env: Env, e: unknown, shop?: string) {
  console.error(e)
  if (/code (was|has been) updated/.test(String(e))) return // a new version went live
  try { await env.DESK.getByName('desk').fault('server', { ...faultOf(e), shop }) } catch (x) { console.error(x) }
}
