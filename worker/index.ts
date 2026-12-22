import { Desk } from './desk'
import { fault, readFault } from './fault'
import { Room } from './room'
export { Desk, Room }

export type Env = { ROOM: DurableObjectNamespace<Room>; DESK: DurableObjectNamespace<Desk>; WRONG_CODES: string; NEW_SHOPS: string; MAILS: string
  EMAIL?: SendEmail; MAIL_FROM?: string
  ALERTS_TO?: string // a secret: who hears about what breaks
  STRIPE_KEY?: string // a secret; without it nobody can turn on cards
  STRIPE_URL?: string // only for a pretend Stripe on a computer of our own
  SHOW_CODES?: string // only on a computer of our own: nothing is emailed, the code comes back in the answer
}

const say = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
const no = (status: number) => say({ error: status }, status)
const newKey = () => [...crypto.getRandomValues(new Uint8Array(32))].map((n) => n.toString(16).padStart(2, '0')).join('')
// One home has a whole block of IPv6 addresses
const from = (r: Request) => { const ip = r.headers.get('cf-connecting-ip') ?? 'local'; return ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip }

// The email is only ever kept scrambled
const whoIs = async (email: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`pos ${email}`)))].map((n) => n.toString(16).padStart(2, '0')).join('')
const word = (v: unknown, most = 200) => (typeof v === 'string' && v.length <= most ? v : '')
async function said(r: Request): Promise<Record<string, unknown>> {
  try { const x = !(Number(r.headers.get('content-length') ?? NaN) <= 4000) ? null : await r.json(); return x && typeof x === 'object' ? x as Record<string, unknown> : {} } catch { return {} }
}
async function send(env: Env, to: string, code: string) {
  if (env.SHOW_CODES) return console.log(`Code for ${to}: ${code}`), true
  if (!env.EMAIL || !env.MAIL_FROM) return false
  try { await env.EMAIL.send({ to, from: env.MAIL_FROM, subject: `${code} is your sign-in code`, text: `${code}\n\nIt works for 10 minutes. If you did not ask for it, you can ignore this email.` }); return true } catch (e) {
    const { code = 'no code' } = e as { code?: string }
    if (/VALIDATION|DELIVERY|SUPPRESSED/.test(code)) console.error(code) // the address itself is no good
    else await fault(env, new Error(`sign-in email not sent, ${code}`))
    return false
  }
}

async function answer(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url), [, , a, id, act, more] = url.pathname.split('/')
  const desk = env.DESK.getByName('desk')
  if (a === 'shop' && id) {
    let room
    try { room = env.ROOM.get(env.ROOM.idFromString(id)) } catch { return no(404) }
    if (act === 'live') return request.headers.get('upgrade') === 'websocket' ? room.fetch(request) : no(426)
    if (request.method !== 'POST') return no(404)
    const key = request.headers.get('authorization')?.replace('Bearer ', '') ?? ''
    if (act === 'code') {
      const email = word((await said(request)).till)
      return await (email ? room.signedIn(key) : room.isTill(key)) ? say(await desk.newCode(id, email)) : no(401)
    }
    if (act === 'hold') { const b = await said(request), ok = await room.hold(key, word(b.card), Number(b.n)); return ok === undefined ? no(401) : ok ? say({}) : no(409) }
    if (act === 'cards') { const r = await room.cardsOf(key, more ?? '', await said(request), request.headers.get('origin') ?? url.origin); return r ? say(JSON.parse(r.json), r.status) : no(401) }
    if (act === 'signout') return await room.signOut(key) ? say({}) : no(401)
    if (act === 'wipe') { if (!await room.wipe(key)) return no(401); await desk.disown(id); return say({}) }
    if (act === 'remove') { const list = await room.remove(key, url.searchParams.get('device') ?? ''); return list ? say({ list }) : no(401) }
    return no(404)
  }
  if (request.method !== 'POST') return no(404)
  if (a === 'shop') {
    if (!await desk.allow(`new ${from(request)}`, Number(env.NEW_SHOPS))) return no(429)
    const shop = env.ROOM.newUniqueId(), key = newKey()
    await env.ROOM.get(shop).open(key)
    return say({ shop: shop.toString(), key })
  }
  if (a === 'join') {
    const code = url.searchParams.get('code') ?? word((await said(request)).code)
    const got = await desk.take(code, `code ${from(request)}`, Number(env.WRONG_CODES))
    if (!got) return no(got === null ? 429 : 404)
    const { shop, email } = got
    if (email) { const pass = await desk.passFor(shop); return pass ? say({ pass, shop, email, about: await env.ROOM.get(env.ROOM.idFromString(shop)).about() }) : no(404) }
    const key = newKey()
    return await env.ROOM.get(env.ROOM.idFromString(shop)).join(key) ? say({ shop, key }) : no(409)
  }
  if (a === 'fault') {
    if (!await desk.allow(`fault ${from(request)}`, 20)) return no(429)
    const f = readFault(await said(request))
    if (!f) return no(400)
    const mail = await desk.fault('app', { ...f, shop: f.shop && (await whoIs(f.shop)).slice(0, 12) })
    return say(env.SHOW_CODES ? { mail } : {})
  }
  if (a !== 'mail' && a !== 'sign' && a !== 'enter') return no(404)
  const body = await said(request), ip = from(request)
  if (a === 'enter') {
    const p = await desk.usePass(word(body.pass)), key = newKey()
    if (!p) return no(401)
    const at = (id: string) => { try { return env.ROOM.get(env.ROOM.idFromString(id)) } catch { return } }
    const mine = word(body.shop), old = mine && (!p.shop || p.shop === mine) ? at(mine) : undefined
    // The till that asks may already be one of this shop's, for its kitchen screen or from before it signed out
    if (old && await old.isTill(word(body.key)) && await desk.own(p.who, mine)) return say({ shop: mine, key: word(body.key), fresh: !p.shop, ...await old.share(word(body.key), word(body.till, 1)) })
    if (p.shop) { const got = await at(p.shop)!.enter(key, word(body.as) || undefined); return got ? say({ shop: p.shop, key, fresh: false, ...got }) : no(409) }
    if (!body.start) return no(404) // nothing here to begin a shop with
    if (!await desk.allow(`new ${ip}`, Number(env.NEW_SHOPS))) return no(429)
    const id = env.ROOM.newUniqueId(), room = env.ROOM.get(id)
    if (!await desk.own(p.who, id.toString())) return no(409)
    return say({ shop: id.toString(), key, fresh: true, ...await room.enter(key) })
  }
  const email = word(body.email).trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return no(400)
  const who = await whoIs(email)
  if (a === 'mail') {
    const code = await desk.mailCode(who, `mail ${ip}`, Number(env.MAILS))
    if (!code) return no(429)
    return await send(env, email, code) ? say(env.SHOW_CODES ? { code } : {}) : no(503)
  }
  const got = await desk.sign(who, word(body.code), `sign ${ip}`, Number(env.WRONG_CODES))
  if (!got) return no(got === null ? 429 : 404)
  return say({ pass: got.pass, shop: got.shop, about: got.shop && await env.ROOM.get(env.ROOM.idFromString(got.shop)).about() })
}

export default {
  async fetch(request, env) {
    try { return await answer(request, env) } catch (e) { await fault(env, e); return no(500) }
  },
} satisfies ExportedHandler<Env>
