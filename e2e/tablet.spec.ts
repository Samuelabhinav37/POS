import { expect, test, type Browser, type Page } from '@playwright/test'
import { b, check, part, phone, settings, setUp, sheet, small } from './helpers'

const add = async (page: Page, name: RegExp) => { await b(page, name).first().click(); if (await sheet(page).isVisible()) await sheet(page).getByRole('button', { name: /^Add/ }).click() }
const send = async (page: Page) => { if (small()) await page.locator('.cartbar .view').click(); await b(page, 'Kitchen first, pay later').click(); await expect(page.locator('.over')).toHaveCount(0) }
const order = async (page: Page, name: RegExp) => { await b(page, 'Sell').click(); await add(page, name); await send(page) }
const card = (k: Page, n: number) => k.getByRole('article', { name: `Order ${n}`, exact: true })
const line = (page: Page, n: number) => page.locator('.app .r', { hasText: `#${n}` })
const errors: string[] = []
const watch = (p: Page) => p.on('pageerror', (e) => errors.push(e.message))

// A browser context of its own keeps its own data, like a second device
async function tablet(browser: Browser, page: Page) {
  const { viewport, hasTouch, isMobile } = test.info().project.use
  const k = await (await browser.newContext({ viewport, hasTouch, isMobile, baseURL: test.info().project.use.baseURL })).newPage()
  watch(k)
  return k
}
async function code(page: Page) {
  if (phone()) await b(page, 'Menu').click()
  await settings(page)
  await part(page, 'Devices')
  await b(page, 'Add a kitchen screen').click()
  await expect(page.locator('.pair .code')).toHaveText(/\d{3} \d{3}/)
  return (await page.locator('.pair .code').textContent())!.replace(' ', '')
}
async function pair(browser: Browser, page: Page) {
  const k = await tablet(browser, page)
  await k.goto(`/?kitchen=${await code(page)}`)
  await expect(b(k, /^To make/)).toBeVisible()
  await expect(sheet(page)).toHaveCount(0)
  return k
}
test.beforeEach(({ page }) => { errors.length = 0; watch(page) })
test.afterEach(() => expect(errors).toEqual([]))

test('tablet: type the code, orders come in, done goes back, removed', async ({ page, browser }) => {
  await setUp(page)
  await add(page, /^Flat white/); await send(page) // from before there was a tablet
  const digits = await code(page)
  await expect(page.locator('.pair')).toContainText('10 min left')
  await check(page, 'a1-code')
  const k = await tablet(browser, page)
  await k.goto('/')
  await check(k, 'a2-first')
  await b(k, 'I already have a shop').click()
  await b(k, 'This is a kitchen screen').click()
  await check(k, 'a3-type')
  const wrong = digits === '000000' ? '111111' : '000000'
  for (const n of wrong) await b(k, n).click()
  await expect(k.getByRole('alert')).toHaveText('That code does not work')
  await check(k, 'a4-wrong')
  for (const n of digits) await b(k, n).click()
  await expect(card(k, 1)).toContainText('Flat white')
  await expect(page.locator('.toast')).toContainText('Kitchen screen connected')
  await expect(page.locator('.pane')).toContainText('Connected')
  await check(page, 'a5-devices')

  await order(page, /^Cold brew/)
  await expect(card(k, 2)).toContainText('Cold brew')
  await check(k, 'a6-tablet')
  await card(k, 1).getByRole('button', { name: 'Done', exact: true }).click()
  await b(page, 'Orders').click()
  await expect(line(page, 1)).toContainText('Ready')
  await b(k, 'Undo').click()
  await expect(line(page, 1)).not.toContainText('Ready')
  await k.reload()
  await expect(card(k, 1)).toBeVisible()
  await expect(b(k, 'Close')).toHaveCount(0)

  const second = await tablet(browser, page) // a code works once
  await second.goto(`/?kitchen=${digits}`)
  await expect(second.getByRole('alert')).toHaveText('That code does not work')

  if (phone()) await b(page, 'Menu').click()
  await settings(page)
  if (!await page.locator('.pane .dev').count()) await part(page, 'Devices')
  await b(page, 'Remove Kitchen screen').click()
  await expect(k.getByRole('heading')).toHaveText('Removed by the till')
  await check(k, 'a7-removed')
  await k.reload()
  await b(k, 'Connect again').click()
  await expect(k.locator('.boxes')).toBeVisible()
  await b(k, 'Back').click()
  await expect(k.getByLabel('Shop name')).toBeVisible()
})

test('tablet: both go offline, work on, and agree when they are back', async ({ page, browser }) => {
  test.setTimeout(60_000)
  await setUp(page)
  const k = await pair(browser, page)
  await order(page, /^Flat white/)
  await expect(card(k, 1)).toBeVisible()
  await page.context().setOffline(true)
  await k.context().setOffline(true)
  await order(page, /^Cappuccino/)
  await b(page, 'Orders').click()
  await line(page, 1).click() // more on the order the kitchen is just finishing
  if (small()) await page.locator('.over').getByRole('button', { name: 'Back' }).click()
  await add(page, /^Cappuccino/); await send(page)
  await b(page, 'Orders').click()
  await expect(page.locator('.wait-line')).toHaveText('Kitchen screen offline, 2 orders waiting', { timeout: 12_000 })
  await expect(line(page, 2)).toContainText('Not in the kitchen yet')
  await check(page, 'a8-till-offline')
  await expect(k.locator('.stop')).toHaveText('No internet, new orders are not coming in', { timeout: 8000 })
  await check(k, 'a9-tablet-offline')
  await card(k, 1).getByRole('button', { name: 'Done', exact: true }).click()
  await expect(card(k, 1)).toHaveCount(0)

  await k.context().setOffline(false)
  await expect(k.locator('.stop')).toHaveText('Till is offline, new orders are not coming in', { timeout: 10_000 })
  await page.context().setOffline(false)
  await expect(card(k, 2)).toBeVisible({ timeout: 10_000 })
  await expect(card(k, 1)).toContainText('Cappuccino') // not lost, although Done was pressed
  await expect(card(k, 1).locator('.dish').first()).toHaveAttribute('aria-pressed', 'true')
  await expect(k.locator('.stop')).toHaveCount(0, { timeout: 8000 })
  await expect(page.locator('.wait-line')).toHaveCount(0, { timeout: 12_000 })
  await expect(line(page, 1)).not.toContainText('Ready')
})

test('tablet: the till says so when only the tablet is gone', async ({ page, browser }) => {
  await setUp(page)
  const k = await pair(browser, page)
  await k.context().close()
  await order(page, /^Flat white/)
  await b(page, 'Orders').click()
  await expect(page.locator('.wait-line')).toHaveText('Kitchen screen offline, 1 order waiting', { timeout: 12_000 })
})

test('tablet: a device with a shop on it does not turn into a kitchen screen', async ({ page }) => {
  await setUp(page)
  await expect(b(page, 'Orders')).toBeVisible()
  await page.goto('/?kitchen=123456')
  await expect(page.getByRole('heading')).toHaveText('This device is a till')
  await b(page, 'Go back').click()
  await expect(b(page, 'Orders')).toBeVisible()
})
