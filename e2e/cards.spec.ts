import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import { b, check, device, mail, nav, noErrors, part, pay, phone, settings, setUp, sheet, small, sold, tap, typeCode, watch } from './helpers'

const STRIPE = 'http://localhost:4198'
type Seen = { id: string; label: string; metadata: { till?: string }; due?: number; tip?: number }

test.describe('server', () => {
  test.skip(({ viewport }) => viewport?.width !== 1440)
  const open = async (request: APIRequestContext) => {
    const ip = `10.1.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`, headers = { 'cf-connecting-ip': ip }, email = mail()
    const post = async (path: string, data: object, key?: string) => request.post(`/api/${path}`, { headers: { ...headers, ...(key && { authorization: `Bearer ${key}` }) }, data })
    const { code } = await (await post('mail', { email })).json(), { pass } = await (await post('sign', { email, code })).json()
    const { shop, key } = await (await post('enter', { pass, start: true })).json()
    const cards = async (act: string, data: object = {}, k = key) => { const r = await post(`shop/${shop}/cards/${act}`, data, k); return { status: r.status(), ...await r.json() } }
    return { shop, key, cards, post }
  }
  const ready = async (request: APIRequestContext) => {
    const s = await open(request)
    await request.get((await s.cards('start')).url)
    const address = { line1: '1 Main St', city: 'Brooklyn', state: 'NY', postal_code: '11201' }
    const { readers } = await s.cards('add', { code: 'simulated-wpe', name: 'Counter', shop: 'Corner', address })
    const reader = readers[0].id as string, does = (what: string, tip = 0) => request.post(`${STRIPE}/test/${reader}/${what}?tip=${tip}`)
    const pay = (id: string, more: object = {}) => s.cards('charge', { id, order: `o-${id}`, amount: 1394, tip: 1280, reader, ...more })
    return { ...s, reader, does, pay }
  }

  test('only a signed-in till gets at the cards, and each shop at its own', async ({ request }) => {
    const { shop, key, cards, post } = await open(request)
    expect(await cards('info')).toMatchObject({ account: 'none', readers: [] })
    expect((await cards('info', {}, 'x'.repeat(64))).status).toBe(401)
    expect((await cards('charge', { id: 'a', order: 'o', amount: 500, tip: 0, reader: 'tmr_1' })).status).toBe(404)
    const { code } = await (await post(`shop/${shop}/code`, {}, key)).json(), kitchen = await (await request.post(`/api/join?code=${code}`)).json()
    expect((await cards('info', {}, kitchen.key)).status).toBe(401)
    const other = await ready(request)
    await request.get((await cards('start')).url)
    expect((await cards('charge', { id: 'a', order: 'o', amount: 500, tip: 0, reader: other.reader })).status).toBe(422) // not their reader
    expect((await cards('info')).readers).toEqual([])
  })
  test('one payment, however often it is asked for', async ({ request }) => {
    const { pay, does, cards } = await ready(request), id = crypto.randomUUID()
    for (const bad of [{ amount: 49 }, { amount: 10.5 }, { amount: -5 }, { amount: '500' }, { reader: '../accounts' }, { tip: -1 }]) expect((await pay(id, bad)).status, JSON.stringify(bad)).toBe(400)
    expect((await Promise.all([pay(id), pay(id), pay(id)])).map((x) => x.state)).toEqual(['wait', 'wait', 'wait'])
    expect((await pay('other', { order: `o-${id}` })).status).toBe(409) // the same order on another till
    expect((await pay(id, { amount: 1000 })).status).toBe(400)
    await does('card')
    expect((await cards('cancel', { id })).state).toBe('check') // the card is in: too late to say
    await does('bad')
    expect((await cards('look', { id })).state).toBe('declined')
    expect((await pay(id)).state).toBe('wait')
    await does('good', 230)
    const end = { state: 'done', amount: 1624, brand: 'visa', last4: '4242', app: 'VISA CREDIT' }
    expect(await cards('look', { id })).toMatchObject(end)
    expect(await cards('cancel', { id })).toMatchObject(end)
    expect(await pay(id)).toMatchObject(end)
  })
  test('cancelled is only said when it can no longer be charged', async ({ request }) => {
    const { pay, does, cards } = await ready(request), [a, c, d, e] = Array.from({ length: 4 }, () => crypto.randomUUID())
    await pay(a)
    expect((await cards('cancel', { id: a })).state).toBe('cancelled')
    await does('good')
    expect((await cards('look', { id: a })).state).toBe('cancelled')
    expect((await cards('cancel', { id: c })).state).toBe('cancelled') // it overtook the payment itself
    expect((await pay(c)).state).toBe('cancelled')
    await pay(d); await does('leave')
    expect((await cards('look', { id: d })).state).toBe('stopped')
    await cards('cancel', { id: d })
    await does('off')
    expect((await pay(e)).state).toBe('off')
    await does('on'); await does('deaf')
    expect((await pay(e)).state).toBe('wait') // no answer from the reader, but it did get it
  })
  test('one refund, however often it is asked for, and never more than was paid', async ({ request }) => {
    const { pay, does, cards } = await ready(request), charge = crypto.randomUUID()
    await pay(charge); await does('good'); await cards('look', { id: charge })
    const back = (id: string, amount: number) => cards('refund', { id, charge, amount })
    expect((await Promise.all([back('r1', 500), back('r1', 500)])).map((x) => x.status)).toEqual([200, 200])
    expect(await back('r1', 600)).toMatchObject({ status: 409, amount: 500 })
    expect((await back('r2', 1000)).status).toBe(422)
    expect((await back('r2', 894)).status).toBe(200) // the no before it does not stick
    expect((await back('r3', 1)).status).toBe(422)
    expect((await back('r4', 0)).status).toBe(400)
  })
})

// ---- on the screen

const row = (page: Page, name: string | RegExp) => page.locator('.pane .r').filter({ hasText: name })
// Signs in and connects Stripe with one reader, the way an owner does it
async function takeCards(page: Page, look = false) {
  watch(page)
  await setUp(page)
  if (phone()) await nav(page, 'Menu')
  await settings(page)
  await part(page, 'Payments')
  if (look) await check(page, '95-cards-off')
  await b(page, 'Take cards').click()
  await sheet(page).getByLabel('Your email').fill(mail())
  await b(page, 'Email me a code').click()
  await typeCode(page)
  await expect(b(page, 'Add your reader')).toBeVisible({ timeout: 10_000 }) // to Stripe and back
  await b(page, 'Add your reader').click()
  await page.getByLabel('Code on the reader').fill('Wrong')
  await b(page, 'Add').click()
  await expect(sheet(page)).toContainText('Type it like')
  await page.getByLabel('Shop address').fill('12 Main St, Brooklyn, NY 11201')
  await b(page, 'Add').click()
  await expect(sheet(page)).toContainText('That code does not work')
  if (look) await check(page, '95-add-reader')
  const mark = `sepia-${crypto.randomUUID().replace(/[^a-f]/g, '').slice(0, 8) || 'a'}-otter`
  await page.getByLabel('Code on the reader').fill(mark)
  await b(page, 'Add').click()
  await expect(row(page, 'Reader 1')).toContainText('Ready')
  const id = await page.evaluate(() => new Promise<string>((ok) => { const r = indexedDB.open('pos'); r.onsuccess = () => { const q = r.result.transaction('kv').objectStore('kv').get('shop'); q.onsuccess = () => { ok(q.result.value.cards.readers[0].id); r.result.close() } } }))
  const does = (what: string, tip = 0) => page.request.post(`${STRIPE}/test/${id}/${what}?tip=${tip}`)
  const seen = async () => ((await (await page.request.get(`${STRIPE}/test`)).json()) as Seen[]).find((r) => r.id === id)!
  return { does, seen, due: (n: number) => expect.poll(async () => (await seen()).due).toBe(n) }
}
const card = (page: Page) => page.locator(small() ? '.cartbar' : '.side-order').getByRole('button', { name: /^Card/ })
const total = 457 // a cappuccino with tax

test('cards: from signing up to paid with a tip', async ({ page }) => {
  const { does, due } = await takeCards(page, true)
  await check(page, '95-cards-on')
  await nav(page, 'Sell')
  await tap(page, /^Cappuccino/)
  await check(page, '95-pay')
  if (small()) { await b(page, /^View order/).click(); await check(page, '95-order'); await page.locator('.over').getByRole('button', { name: /^Card/ }).click() } else { await page.locator('.search input').blur(); await page.keyboard.press('Enter') }
  await expect(sheet(page)).toContainText('Tap, insert or swipe on Reader 1')
  await due(total)
  await check(page, '95-wait')
  await does('card')
  await expect(b(page, 'Cancel')).toBeEnabled() // until the bank is asked Stripe does not say so
  await does('bad')
  await expect(sheet(page)).toContainText('Card declined')
  await check(page, '95-declined')
  await b(page, 'Try again').click()
  await due(total)
  await does('good', 100)
  await expect(sheet(page)).toHaveCount(0)
  await expect(sold(page)).toContainText('$5.57')
  await expect(sold(page)).toContainText('Paid by card')
  await nav(page, 'Orders')
  await expect(page.locator('.page')).toContainText('Card, Visa 4242')
  await nav(page, 'Today')
  for (const [name, n] of [['Card', '$5.57'], ['Tips on cards', '$1.00'], ['Cash', '$0.00']]) await expect(page.locator('.page .r').filter({ has: page.getByText(name, { exact: true }) })).toContainText(n)
  await check(page, '95-today')
  noErrors()
})

test('cards: another way, a reader that is off, and no internet', async ({ page, context }) => {
  const { does, seen, due } = await takeCards(page)
  await nav(page, 'Sell')
  await tap(page, /^Cappuccino/)
  await card(page).click()
  await due(total)
  await b(page, 'Cancel').click()
  await expect(sheet(page)).toHaveCount(0)
  expect((await seen()).due).toBeUndefined()
  await does('off')
  await card(page).click()
  await expect(sheet(page)).toContainText('Reader is off')
  await page.waitForTimeout(3500) // it goes on asking, and does not forget why
  await check(page, '96-off')
  await does('on')
  await b(page, 'Try again').click()
  await due(total)
  await does('leave')
  await expect(sheet(page)).toContainText('Card payment stopped')
  await b(page, 'Pay another way').click()
  await expect(sheet(page)).toHaveCount(0)
  await context.setOffline(true)
  await expect(page.locator('.wait-line')).toContainText('No internet, cards do not work now')
  await card(page).click()
  await expect(sheet(page)).toContainText('Cards need internet')
  await check(page, '96-no-internet')
  await b(page, 'Pay another way').click()
  await pay(page, 'Cash').click()
  await b(page, /^Exact/).click()
  await expect(sold(page)).toContainText('Change')
  await context.setOffline(false)
  noErrors()
})

test('cards: the result is lost, the next customer goes on, and it is found again', async ({ page, context }) => {
  const { does, due } = await takeCards(page)
  await nav(page, 'Sell')
  await tap(page, /^Cappuccino/)
  await card(page).click()
  await due(total)
  await context.setOffline(true)
  await page.waitForTimeout(1500) // a question already on its way still gets its answer, and that must not be the good one
  await does('good')
  await expect(sheet(page)).toContainText('Did the card go through?', { timeout: 15_000 })
  await check(page, '97-lost')
  await b(page, 'Next customer').click()
  await tap(page, /^Cappuccino/)
  await expect(page.locator('.wait-line')).toContainText('Order #1 is waiting for its card')
  await check(page, '97-next')
  await nav(page, 'Orders')
  await expect(page.locator('.page')).toContainText('Checking the card')
  await check(page, '97-orders')
  await page.locator('.r').filter({ hasText: 'Checking the card' }).click()
  await expect(sheet(page)).toContainText('Did the card go through?')
  await b(page, 'Next customer').click()
  await nav(page, 'Orders')
  await context.setOffline(false)
  await expect(page.locator('section').filter({ hasText: 'Paid today' })).toContainText('Card, Visa 4242', { timeout: 15_000 })
  noErrors()
})

test('cards: the app closes while the card is asked', async ({ page }) => {
  const { does, due } = await takeCards(page)
  await nav(page, 'Sell')
  await tap(page, /^Cappuccino/)
  await card(page).click()
  await due(total)
  await page.goto('about:blank')
  await does('good')
  await page.goto('/')
  await nav(page, 'Orders')
  await expect(page.locator('.page')).toContainText('Card, Visa 4242', { timeout: 10_000 })
  noErrors()
})

test('cards: two guests, one by card, undone, and a refund to the card', async ({ page }) => {
  const { does, due } = await takeCards(page)
  await nav(page, 'Sell')
  await tap(page, /^Cappuccino/)
  await tap(page, /^Cappuccino/)
  if (small()) await b(page, /^View order/).click()
  await b(page, 'Split').click()
  await check(page, '98-split')
  const over = page.locator('.over')
  await over.getByRole('button', { name: /^Card/ }).click()
  await due(458)
  await does('good')
  await expect(over).toContainText('Left to pay')
  await over.getByRole('button', { name: /^Guest 1, Paid/ }).click()
  await b(page, 'Undo payment').click()
  await expect(over.getByRole('button', { name: /^Guest 1, Paid/ })).toHaveCount(0)
  for (const n of [458, 457]) { await over.getByRole('button', { name: /^Card/ }).click(); await due(n); await does('good'); await expect(sheet(page)).toHaveCount(0) }
  await expect(over).toContainText('All paid')
  await b(page, 'Done').click()
  await nav(page, 'Orders')
  await page.locator('.r').filter({ hasText: 'Card, Visa 4242' }).click()
  await b(page, 'Refund').click()
  await expect(b(page, 'Visa 4242')).toHaveCount(2)
  await b(page, 'All').click()
  await expect(over).toContainText('Only $4.58 can go back to Visa 4242')
  await b(page, /^Less Cappuccino/).click()
  await check(page, '98-refund')
  await b(page, 'Refund $4.58').click()
  await expect(page.locator('.receipt')).toHaveAttribute('alt', /Back on Visa 4242/)
  await expect(b(page, /^Undo refund/)).toHaveCount(0)
  const money = await (await page.request.get(`${STRIPE}/test/money`)).json() as { back: number }[]
  expect(money.filter((m) => m.back === 458).length).toBeGreaterThanOrEqual(2)
  noErrors()
})

test('cards: another till takes the order over with its card still open', async ({ page, browser }) => {
  test.skip(!['computer', 'phone'].includes(test.info().project.name))
  const { does, due } = await takeCards(page)
  await part(page, 'Devices')
  await b(page, 'Add a till').click()
  const two = await device(browser), code = (await page.locator('.code').innerText()).replace(/\D/g, '')
  await b(two, 'I already have a shop').click()
  await b(two, 'Type the code from a till').click()
  await two.getByLabel('6-digit code').fill(code)
  await b(two, 'Bring it here').click()
  await expect(two.getByRole('navigation')).toBeVisible({ timeout: 10_000 })
  await nav(page, 'Sell')
  await tap(page, /^Cappuccino/)
  await card(page).click()
  await due(total)
  await nav(two, 'Orders')
  await two.locator('.r').filter({ hasText: 'Open on' }).click()
  await b(two, 'Take over here').click()
  await expect(sheet(two)).toContainText('Tap, insert or swipe')
  await does('good')
  for (const p of [page, two]) { await expect(sheet(p)).toHaveCount(0, { timeout: 10_000 }); await nav(p, 'Today'); await expect(p.locator('.page .r').filter({ has: p.getByText('Card', { exact: true }) })).toContainText('$4.57'); await expect(p.locator('.kpis')).toContainText('1') }
  noErrors()
})
