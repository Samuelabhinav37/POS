import { Desk } from './desk'
import { Room } from './room'
export { Desk, Room }

export type Env = { ROOM: DurableObjectNamespace<Room>; DESK: DurableObjectNamespace<Desk>; WRONG_CODES: string; NEW_SHOPS: string }

const say = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
const no = (status: number) => say({ error: status }, status)
const newKey = () => [...crypto.getRandomValues(new Uint8Array(32))].map((n) => n.toString(16).padStart(2, '0')).join('')
// One home has a whole block of IPv6 addresses
const from = (r: Request) => { const ip = r.headers.get('cf-connecting-ip') ?? 'local'; return ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip }

export default {
  async fetch(request, env) {
    const url = new URL(request.url), [, , a, id, act] = url.pathname.split('/')
    const desk = env.DESK.getByName('desk')
    if (a === 'shop' && id) {
      let room
      try { room = env.ROOM.get(env.ROOM.idFromString(id)) } catch { return no(404) }
      if (act === 'live') return request.headers.get('upgrade') === 'websocket' ? room.fetch(request) : no(426)
      if (request.method !== 'POST') return no(404)
      const key = request.headers.get('authorization')?.replace('Bearer ', '') ?? ''
      if (act === 'code') return await room.isTill(key) ? say(await desk.newCode(id)) : no(401)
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
      const code = url.searchParams.get('code') ?? ''
      const shop = await desk.take(code, `code ${from(request)}`, Number(env.WRONG_CODES))
      if (!shop) return no(shop === null ? 429 : 404)
      const key = newKey()
      return await env.ROOM.get(env.ROOM.idFromString(shop)).join(key) ? say({ shop, key }) : no(409)
    }
    return no(404)
  },
} satisfies ExportedHandler<Env>
