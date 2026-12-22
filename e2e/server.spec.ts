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

test('server: the online copy is for signed-in tills only', async ({ request, page }) => {
  const say = async (path: string, data: object, ip = '10.0.0.7') => request.post(`/api/${path}`, { headers: { 'cf-connecting-ip': ip }, data })
  const email = `x-${crypto.randomUUID()}@example.com`
  expect((await say('mail', { email: 'nonsense' })).status()).toBe(400)
  expect((await say('enter', { pass: 'nonsense', start: true })).status()).toBe(401)
  const { code } = await (await say('mail', { email })).json(), wrong = code === '000000' ? '111111' : '000000'
  expect((await say('sign', { email: `other-${email}`, code })).status()).toBe(404) // somebody else's code
  for (let i = 0; i < 4; i++) expect((await say('sign', { email, code: wrong })).status()).toBe(404)
  expect((await say('sign', { email, code: wrong })).status()).toBe(429)
  expect((await say('sign', { email, code })).status()).not.toBe(200) // five tries, also for the right one

  const fresh = async () => (await (await say('sign', { email, code: (await (await say('mail', { email })).json()).code }, '10.0.0.8')).json())
  const { pass, shop: none } = await fresh()
  expect(none).toBeUndefined()
  const till = await (await say('enter', { pass, start: true })).json()
  expect((await say('enter', { pass, start: true })).status()).toBe(401) // a pass works once
  const link = await (await post(request, `shop/${till.shop}/code`, till.key)).json()
  const kitchen = await (await post(request, `join?code=${link.code}`)).json()

  await page.goto('/')
  const talk = (k: string, say: unknown[]) => page.evaluate(([shop, k, say]) => new Promise<{ t: string; rows?: string[][]; code?: number }[]>((done) => {
    const ws = new WebSocket(`${location.origin.replace('http', 'ws')}/api/shop/${shop}/live?since=0`, ['pos', k as string]), heard: { t: string; code?: number }[] = []
    ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.t === 'ready') { for (const s of say as unknown[]) ws.send(JSON.stringify(s)); setTimeout(() => { done(heard); ws.close() }, 400) } else if (m.t !== 'devices') heard.push(m) }
    ws.onclose = (e) => done([...heard, { t: 'closed', code: e.code }])
  }), [till.shop, k, say] as const)
  const row = ['items', '"a"', '{"id":"a"}', 5]
  expect((await talk(till.key, [{ t: 'rows', n: 1, rows: [row] }, { t: 'pull', since: 0 }])).map((m) => m.rows?.[0]?.[2] ?? m.t)).toEqual(['took', '{"id":"a"}'])
  expect((await talk(till.key, [{ t: 'rows', n: 1, rows: [['passwords', '"a"', '{}', 5]] }]))[0]).toEqual({ t: 'closed', code: 1003 })
  expect(await talk(kitchen.key, [{ t: 'pull', since: 0 }, { t: 'rows', n: 1, rows: [row] }])).toEqual([]) // a screen on the wall sees no sales
  expect((await post(request, `shop/${till.shop}/wipe`, kitchen.key)).status()).toBe(401)
  expect((await post(request, `shop/${till.shop}/signout`, till.key)).status()).toBe(200)
  expect(await talk(till.key, [{ t: 'pull', since: 0 }])).toEqual([])

  // A new device takes the old one's place, whose key is dead from then on
  const back = await fresh()
  expect(back.about).toMatchObject({ orders: 0, items: 1, tills: [] })
  const second = await (await say('enter', { pass: back.pass })).json()
  const again = await fresh()
  const third = await (await say('enter', { pass: again.pass, as: again.about.tills[0].id })).json()
  expect(third).toMatchObject({ shop: till.shop, name: 'A', fresh: false })
  expect((await talk(second.key, []))[0]).toEqual({ t: 'closed', code: 4001 })
})

test('server: five emails an hour to one address, however many ask', async ({ request }) => {
  const email = `y-${crypto.randomUUID()}@example.com`, seen: number[] = []
  for (let i = 0; i < 6; i++) seen.push((await request.post('/api/mail', { headers: { 'cf-connecting-ip': `10.1.0.${i}` }, data: { email } })).status())
  expect(seen).toEqual([200, 200, 200, 200, 200, 429])
})

test('server: a gift card is spent once, a till code opens the shop once, and a removed till is out', async ({ request, page }) => {
  const say = async (path: string, data: object, key?: string) => request.post(`/api/${path}`, { headers: { 'cf-connecting-ip': '10.0.0.21', ...(key && { authorization: `Bearer ${key}` }) }, data })
  const email = `y-${crypto.randomUUID()}@example.com`
  const { code } = await (await say('mail', { email })).json(), { pass } = await (await say('sign', { email, code })).json()
  const a = await (await say('enter', { pass, start: true })).json()
  expect(a.name).toBe('A')
  const kitchen = await (await say('join', { code: (await (await say(`shop/${a.shop}/code`, {}, a.key)).json()).code })).json()
  expect(kitchen.pass).toBeUndefined() // the code for a kitchen screen never opens the shop
  expect((await say(`shop/${a.shop}/code`, { till: email }, kitchen.key)).status()).toBe(401)
  const link = await (await say(`shop/${a.shop}/code`, { till: email }, a.key)).json()
  const got = await (await say('join', { code: link.code })).json()
  expect((await say('join', { code: link.code })).status()).toBe(404)
  const other = await (await say('enter', { pass: got.pass })).json()
  expect(other.name).toBe('B')

  await page.goto('/')
  const talk = (k: string, m?: unknown) => page.evaluate(([shop, k, m]) => new Promise<number | undefined>((done) => {
    const ws = new WebSocket(`${location.origin.replace('http', 'ws')}/api/shop/${shop}/live?since=0`, ['pos', k as string])
    ws.onmessage = (e) => { if (JSON.parse(e.data).t === 'ready') { if (m) ws.send(JSON.stringify(m)); setTimeout(() => { done(undefined); ws.close() }, 300) } }
    ws.onclose = (e) => done(e.code)
  }), [a.shop, k, m] as const)
  await talk(a.key, { t: 'rows', n: 1, rows: [['cardMoves', '"m"', '{"id":"m","card":"GIFT","n":2500}', 5]] })
  const hold = async (key: string, n: number) => (await say(`shop/${a.shop}/hold`, { card: 'GIFT', n }, key)).status()
  expect(await hold(kitchen.key, 100)).toBe(401)
  expect(await hold(a.key, 2000)).toBe(200)
  expect(await hold(other.key, 2000)).toBe(409) // the other till is about to take it
  expect(await hold(other.key, 500)).toBe(200)
  expect(await hold(a.key, -5)).toBe(401)

  const list = await (await request.post(`/api/shop/${a.shop}/remove?device=x`, { headers: { authorization: `Bearer ${a.key}` } })).json()
  await request.post(`/api/shop/${a.shop}/remove?device=${list.list.find((d: { name?: string }) => d.name === 'B').id}`, { headers: { authorization: `Bearer ${a.key}` } })
  expect(await talk(other.key)).toBe(4001)
  expect(await hold(other.key, 100)).toBe(401)
})

test('server: a fault is emailed once, cleaned again, and nobody can flood the inbox', async ({ request }) => {
  const id = () => crypto.randomUUID().replace(/[\d-]/g, '')
  const tell = (data: unknown, ip: string) => request.post('/api/fault', { headers: { 'cf-connecting-ip': ip }, data: data as object })
  expect((await tell({}, '10.0.0.30')).status()).toBe(400)
  expect((await tell({ text: id(), at: 'x'.repeat(5000) }, '10.0.0.30')).status()).toBe(400)
  const f = { text: `Error: ${id()} for maria@example.com\nBcc: x`, at: ['index.js:1:2', 'see http://bad.example', 7], version: 'a b', device: 'Tablet', shop: 'the-shop' }
  const { mail } = await (await tell(f, '10.0.0.31')).json()
  expect(mail.subject).not.toMatch(/\n|maria/)
  expect(mail.text).toContain('Times: 1\nShops: 1\nDevice: Tablet\n\nWhere:\nindex.js:1:2')
  expect(mail.text).not.toMatch(/maria|bad\.example|the-shop|Version/)
  expect(await (await tell(f, '10.0.0.32')).json()).toEqual({})
  const seen: number[] = []
  let mails = 0
  for (let i = 0; i < 25; i++) { const r = await tell({ text: id() }, `10.0.0.${i < 21 ? 33 : 34}`); seen.push(r.status()); if (r.ok() && (await r.json()).mail) mails++ }
  expect(seen.slice(0, 21)).toEqual([...Array(20).fill(200), 429])
  expect(mails).toBeLessThan(20)
})
