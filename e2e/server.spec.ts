import { expect, test } from '@playwright/test'

// What a stranger could try. One size is enough: there is no screen here.
test.skip(({ viewport }) => viewport?.width !== 1440)
const post = (request: import('@playwright/test').APIRequestContext, path: string, key?: string, ip = '10.0.0.1') => request.post(`/api/${path}`, { headers: { 'cf-connecting-ip': ip, ...(key && { authorization: `Bearer ${key}` }) } })

test('server: only the till hands out codes and removes screens, and a removed key is dead', async ({ request, page }) => {
  const { shop, key } = await (await post(request, 'shop')).json()
  expect((await post(request, `shop/${shop}/code`)).status()).toBe(401)
  expect((await post(request, `shop/${shop}/code`, 'x'.repeat(64))).status()).toBe(401)
  expect((await post(request, 'shop/nonsense/code', key)).status()).toBe(404)
  const { code } = await (await post(request, `shop/${shop}/code`, key)).json()
  const got = await (await post(request, `join?code=${code}`)).json()
  expect(got.shop).toBe(shop)
  expect((await post(request, `shop/${shop}/code`, got.key)).status()).toBe(401)
  expect((await post(request, `shop/${shop}/remove?device=x`, got.key)).status()).toBe(401)

  await page.goto('/')
  // Opens a connection, says something, and tells what came back
  const talk = (k: string, say: unknown[]) => page.evaluate(([shop, k, say]) => new Promise<{ heard: { t: string }[]; code?: number }>((done) => {
    const ws = new WebSocket(`${location.origin.replace('http', 'ws')}/api/shop/${shop}/live?since=0`, ['pos', k as string]), heard: { t: string }[] = []
    ws.onmessage = (e) => { const m = JSON.parse(e.data); heard.push(m); if (m.t === 'ready') { for (const s of say as unknown[]) ws.send(typeof s === 'string' ? s : JSON.stringify(s)); setTimeout(() => { done({ heard }); ws.close() }, 400) } }
    ws.onclose = (e) => done({ heard, code: e.code })
  }), [shop, k, say] as const)
  const body = JSON.stringify({ token: 1, type: 'here', at: 1, items: [{ id: 'i', name: 'Soup', picks: [], qty: 1 }] })
  expect((await talk('0'.repeat(64), [])).code).toBe(4001)
  const kinds = async (k: string, say: unknown[]) => (await talk(k, say)).heard.map((m) => m.t).filter((t) => t !== 'devices' && t !== 'ready')
  expect(await kinds(got.key, [{ t: 'put', id: 'a', body }, { t: 'mark', id: 'a', n: 1, patch: { end: null } }])).toEqual(['gone']) // a tablet cannot make up orders
  expect(await kinds(key, [{ t: 'put', id: 'a', body: '{"items":1}' }, { t: 'put', id: 'a', body }])).toEqual(['row'])
  expect(await kinds(got.key, [{ t: 'mark', id: 'a', n: 1, patch: { done: { i: 'yes' } } }, { t: 'drop', id: 'a' }])).toEqual(['row']) // only what it was given at the start
  expect((await talk(key, ['not json'])).code).toBe(1003)

  const list = (await talk(key, [])).heard.find((m) => m.t === 'devices') as unknown as { list: { id: string; role: string }[] }
  await post(request, `shop/${shop}/remove?device=${list.list.find((d) => d.role === 'kitchen')!.id}`, key)
  expect((await talk(got.key, [])).code).toBe(4001)
})

test('server: guessing codes stops after ten tries', async ({ request }) => {
  const ip = '10.9.9.9', seen: number[] = []
  for (let i = 0; i < 11; i++) seen.push((await post(request, 'join?code=abc', undefined, ip)).status())
  expect(seen).toEqual([...Array(10).fill(404), 429])
})
