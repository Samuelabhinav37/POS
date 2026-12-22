import { expect, test, type Page } from '@playwright/test'
import { b, check, part, phone, settings, setUp, sheet, small } from './helpers'

const add = async (page: Page, name: RegExp) => { await b(page, name).first().click(); if (await sheet(page).isVisible()) await sheet(page).getByRole('button', { name: /^Add/ }).click() }
const openOrder = async (page: Page) => { if (small()) await page.locator('.cartbar .view').click() }
const send = async (page: Page) => { await openOrder(page); await b(page, 'Kitchen first, pay later').click(); await expect(page.locator('.over')).toHaveCount(0) }
const card = (page: Page, n: number) => page.getByRole('article', { name: `Order ${n}`, exact: true })
// A computer opens the kitchen in a window of its own, everything else in place
async function open(page: Page) {
  await page.getByRole('navigation').getByRole('button', { name: 'Orders', exact: true }).click()
  if (small() || test.info().project.use.hasTouch) { await b(page, 'Kitchen screen').click(); return page }
  const [w] = await Promise.all([page.waitForEvent('popup'), b(page, 'Kitchen screen').click()])
  await w.setViewportSize(page.viewportSize()!)
  return w
}
const back = async (page: Page, k: Page) => { await b(k, 'Close').click(); if (k !== page) await expect.poll(() => k.isClosed()).toBe(true) }

test('kitchen: send, tick off, done, undo, ready, bring back', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await setUp(page)
  await add(page, /^Flat white/); await add(page, /^Flat white/); await send(page)
  await add(page, /^Cold brew/); await send(page)
  await page.getByRole('navigation').getByRole('button', { name: 'Orders', exact: true }).click()
  await check(page, '91-orders-kitchen')
  const k = await open(page)
  k.on('pageerror', (e) => errors.push(e.message))
  await expect(card(k, 1)).toContainText('Flat white')
  await expect(b(k, 'To make 2')).toBeVisible()
  await check(k, '92-kitchen')
  await card(k, 1).locator('.dish').click()
  await expect(card(k, 1).locator('.dish')).toHaveAttribute('aria-pressed', 'true')
  await k.reload() // the screen comes back as it was
  await expect(card(k, 1).locator('.dish')).toHaveAttribute('aria-pressed', 'true')

  await card(k, 1).getByRole('button', { name: 'Done', exact: true }).dblclick() // the next ticket slides under the finger and must survive
  await expect(card(k, 1)).toHaveCount(0)
  await expect(card(k, 2)).toBeVisible()
  await check(k, '93-kitchen-undo')
  await b(k, 'Undo').click()
  await expect(card(k, 1)).toBeVisible()
  await k.waitForTimeout(500)
  await card(k, 1).getByRole('button', { name: 'Done', exact: true }).click()
  await expect(card(k, 1)).toHaveCount(0)
  await k.locator('.pill', { hasText: 'Done' }).click()
  await check(k, '94-kitchen-done')

  await back(page, k)
  await page.getByRole('navigation').getByRole('button', { name: 'Orders', exact: true }).click()
  await expect(page.locator('.app .r', { hasText: '#1' })).toContainText('Ready')
  await expect(page.locator('.app .r', { hasText: '#2' })).not.toContainText('Ready')
  const again = await open(page)
  await again.locator('.pill', { hasText: 'Done' }).click()
  await b(again, 'Bring back').click()
  await expect(card(again, 1)).toBeVisible()
  expect(errors).toEqual([])
})

test('kitchen: a changed order shows what is new and what is gone, late orders stand out', async ({ page }) => {
  await setUp(page)
  await add(page, /^Flat white/); await add(page, /^Cold brew/); await send(page)
  await page.getByRole('navigation').getByRole('button', { name: 'Orders', exact: true }).click()
  await page.locator('.app .r', { hasText: '#1' }).click()
  const panel = page.locator(small() ? '.over' : '.side-order')
  if (small() && !await panel.count()) await page.locator('.cartbar .view').click()
  await panel.getByRole('button', { name: 'Less Cold brew' }).click()
  if (small()) await b(page, 'Back').click()
  await add(page, /^Cappuccino/)
  await openOrder(page)
  await b(page, 'Note').click()
  await sheet(page).locator('input, textarea').first().fill('Nut allergy')
  await sheet(page).locator('.btn').last().click()
  await b(page, 'Kitchen first, pay later').click()
  await page.evaluate(async () => { // twelve minutes go by
    const d = await new Promise<IDBDatabase>((ok) => { const r = indexedDB.open('pos'); r.onsuccess = () => ok(r.result) })
    const s = d.transaction('tickets', 'readwrite').objectStore('tickets')
    await new Promise<void>((ok) => { s.openCursor().onsuccess = (e) => { const c = (e.target as IDBRequest<IDBCursorWithValue>).result; if (!c) return ok(); c.update({ ...c.value, at: c.value.at - 12 * 60_000 }) ; c.continue() } })
    d.close()
  })
  const k = await open(page)
  await expect(card(k, 1).locator('[data-gone=true]')).toContainText('Cold brew')
  await expect(card(k, 1).locator('.dish', { hasText: 'Cappuccino' })).toContainText('New')
  await expect(card(k, 1)).toContainText('Nut allergy')
  await expect(card(k, 1)).toHaveAttribute('data-mood', 'late')
  await expect(card(k, 1)).toContainText('12 min')
  await check(k, '95-kitchen-changed')
})

test('kitchen: a new order arrives by itself, with a sound, and many orders scroll', async ({ page, context }) => {
  await context.addInitScript(() => {
    const start = OscillatorNode.prototype.start
    ;(window as any).rang = 0
    OscillatorNode.prototype.start = function (...a) { (window as any).rang++; return start.apply(this, a as []) }
  })
  await setUp(page)
  const k = await context.newPage()
  await k.goto('/?kitchen')
  await expect(k.locator('.kitchen')).toContainText('No orders waiting')
  await check(k, '96-kitchen-empty')
  await k.locator('.kitchen h1').click() // any touch wakes the sound
  await expect(b(k, 'Sound')).toHaveAttribute('aria-pressed', 'true')
  await page.bringToFront()
  for (let i = 0; i < 9; i++) { await add(page, /^Flat white/); await send(page) }
  await k.bringToFront()
  await expect(b(k, 'To make 9')).toBeVisible()
  expect(await k.evaluate(() => (window as any).rang)).toBeGreaterThan(0)
  if (phone()) await expect(b(k, /^\d more$/)).toBeVisible()
  await check(k, '97-kitchen-many')
  await b(k, 'Sound').click()
  await expect(b(k, 'Sound')).toHaveAttribute('aria-pressed', 'false')
  await k.reload()
  await k.locator('.kitchen h1').click()
  await expect(b(k, 'Sound')).toHaveAttribute('aria-pressed', 'false')
})

test('kitchen: switched off in Settings, the button is gone; the browser Back leaves the screen', async ({ page }) => {
  await setUp(page)
  if (test.info().project.use.hasTouch) {
    await open(page)
    await expect(page.locator('.kitchen')).toBeVisible()
    await page.goBack()
    await expect(page.locator('.app')).toBeVisible()
  }
  if (phone()) await b(page, 'Menu').click()
  await settings(page)
  await part(page, 'Printing')
  await page.getByRole('switch', { name: 'Send orders to the kitchen' }).click()
  await page.getByRole('navigation').getByRole('button', { name: 'Orders', exact: true }).click()
  await expect(b(page, 'Kitchen screen')).toHaveCount(0)
})
