import { expect, test, type Browser, type Page } from '@playwright/test'
import { b, check, device, mail, nav, noErrors, part, pay, phone, sell, settings, setUp, sheet, small, sold, tap, turnOn, watch } from './helpers'

test.beforeEach(({ page }) => watch(page))
test.afterEach(noErrors)

const devices = async (page: Page) => { if (phone()) await nav(page, 'Menu'); await settings(page); await part(page, 'Devices') }
const code = async (page: Page) => {
  await devices(page)
  await b(page, 'Add a till').click()
  await expect(page.locator('.pair .code')).toHaveText(/\d{3} \d{3}/)
  return (await page.locator('.pair .code').textContent())!.replace(' ', '')
}
// A shop with two tills, both on the same screen
async function two(page: Page, browser: Browser, kind = 'Café') {
  await setUp(page, kind)
  await turnOn(page, mail())
  const next = await device(browser)
  await next.goto(`/?till=${await code(page)}`)
  await b(next, 'Bring it here').click()
  await expect(next.getByRole('navigation')).toBeVisible()
  await expect(sheet(page)).toHaveCount(0)
  return next
}
const row = (page: Page, no: string) => page.locator('.app .r').filter({ has: page.getByText(`#${no}`, { exact: true }) })
const save = async (page: Page) => { if (small()) await page.locator('.cartbar .view').click(); await b(page, 'More').click(); await b(page, 'Save for later').click(); await expect(page.locator('.over')).toHaveCount(0) }
const add = async (page: Page, name: RegExp) => { if (small()) await b(page, 'Back').click(); await tap(page, name) }

test('tills: a second one joins, both sell with their own numbers, and it can be removed', async ({ page, browser }) => {
  await setUp(page)
  await sell(page)
  await devices(page)
  await b(page, 'Add a till').click()
  await expect(sheet(page)).toContainText('Sales, menu, customers and staff names are kept online') // sign in first
  await b(page, 'Close').click()
  await turnOn(page, mail())
  const digits = await code(page)
  await check(page, 't1-code')
  const next = await device(browser)
  await b(next, 'I already have a shop').click()
  await check(next, 't2-existing')
  await b(next, 'Type the code from a till').click()
  await next.getByLabel('6-digit code').fill(digits === '000000' ? '111111' : '000000')
  await expect(next.getByRole('alert')).toHaveText('That code does not work')
  await next.getByLabel('6-digit code').fill(digits)
  await expect(next.getByRole('radio', { name: /^A new till, Till B/ })).toBeChecked()
  await check(next, 't3-found')
  await b(next, 'Bring it here').click()
  await expect(next.getByRole('navigation')).toBeVisible()
  await expect(page.locator('.toast')).toContainText('Till B connected')
  await expect(page.locator('.pane')).toContainText('This device')
  await check(page, 't4-devices')

  await sell(next)
  await nav(page, 'Orders')
  await expect(row(page, 'B1')).toContainText('Cappuccino')
  await expect(row(page, '1')).toHaveCount(1)
  await nav(page, 'Sell'); await sell(page)
  await nav(next, 'Orders')
  await expect(row(next, '2')).toContainText('Cappuccino')
  await check(next, 't5-orders')
  await next.getByRole('searchbox').fill('b1')
  await expect(next.locator('.app .r', { hasText: 'Cappuccino' })).toHaveCount(1)

  await devices(page)
  await page.locator('.pane .dev', { hasText: 'Till B' }).click()
  await check(page, 't6-name')
  await sheet(page).getByLabel('Name').fill('Bar')
  await b(page, 'Save').click()
  await devices(next)
  await expect(next.locator('.pane')).toContainText('Bar') // settings go along too
  await page.locator('.pane .dev', { hasText: 'Bar' }).click()
  await b(page, 'Remove this till').click()
  await expect(page.locator('.toast')).toContainText('Bar removed')
  await expect(next.locator('.mid-screen')).toContainText('This device is no longer a till')
  await check(next, 't7-removed')
  await expect(page.locator('.pane .dev', { hasText: 'Bar' })).toHaveCount(0)
})

test('tills: an order is on one screen at a time, and can be taken over', async ({ page, browser }) => {
  const next = await two(page, browser)
  await nav(page, 'Sell')
  await tap(page, /^Cappuccino/); await save(page)
  await nav(page, 'Orders'); await row(page, '1').click()
  await nav(next, 'Orders')
  await expect(row(next, '1')).toContainText('Open on Till A')
  await check(next, 't8-open')
  if (small()) await b(page, 'Back').click()
  await tap(page, /^Flat white/) // not saved yet when the other one takes it
  await row(next, '1').click()
  await check(next, 't9-take')
  await b(next, 'Take over here').click()
  await expect(page.locator('.toast')).toContainText('What you added is order #2')
  await expect(next.locator(small() ? '.over' : '.side-order')).toContainText('Cappuccino')
  await nav(page, 'Orders')
  await expect(row(page, '1')).toContainText('Changed on two tills')
  await expect(row(page, '2')).toContainText('Flat white')
})

test('tills: changed on both without internet, then put together', async ({ page, browser, context }) => {
  const next = await two(page, browser)
  await nav(page, 'Sell')
  await tap(page, /^Cappuccino/); await save(page)
  await nav(next, 'Orders')
  await expect(row(next, '1')).toBeVisible()
  await context.setOffline(true)
  await nav(page, 'Orders')
  await expect(page.locator('.wait-line')).toContainText('No internet, other tills cannot see new orders', { timeout: 8000 })
  await check(page, 't10-offline')
  for (const [p, name] of [[page, /^Flat white/], [next, /^Iced latte/]] as const) { await nav(p, 'Orders'); await row(p, '1').click(); await add(p, name); await save(p) }
  await context.setOffline(false)
  for (const p of [page, next]) {
    await nav(p, 'Orders')
    await expect(p.locator('.wait-line')).toContainText('Order #1 was changed on two tills', { timeout: 20_000 })
  }
  await check(page, 't11-changed')
  await b(page, 'Look').click()
  await expect(sheet(page).locator('.r', { hasText: 'Cappuccino' })).toContainText('On both')
  await expect(sheet(page).locator('.r', { hasText: 'Flat white' })).toContainText('Added on Till A')
  await expect(sheet(page).locator('.r', { hasText: 'Iced latte' })).toContainText('Added on Till B')
  await check(page, 't12-look')
  await b(page, /^Put together/).click()
  for (const p of [page, next]) {
    await expect(p.locator('.wait-line')).toHaveCount(0)
    await expect(row(p, '1')).toContainText(/Cappuccino.*(Flat white.*Iced latte|Iced latte.*Flat white)/)
  }
})

test('tills: Today shows them together and apart, each closes its own drawer', async ({ page, browser }) => {
  const next = await two(page, browser)
  await nav(page, 'Sell'); await sell(page)
  await tap(next, /^Flat white/); await pay(next, 'Cash').click()
  await b(next, /^Exact/).click()
  await expect(sold(next)).toBeVisible()
  await nav(page, 'Today')
  await expect(page.locator('.kpis')).toContainText('2')
  await expect(page.locator('.app .r', { hasText: 'Till B should have' })).not.toContainText('$0.00')
  await expect(page.locator('.app .r', { hasText: 'Till A should have' })).toContainText('$0.00')
  await check(page, 't13-today')
  await b(page, 'Till B').click()
  await expect(page.locator('.app .r', { hasText: 'Started with' }).locator('input')).toHaveCount(0) // its drawer is counted there
  await check(page, 't14-till-b')
  await b(page, 'Close day').click()
  await expect(page.locator('.over .r', { hasText: 'Till B' })).toContainText('Still open')
  await b(page, '0').click()
  await check(page, 't15-close')
  await b(page, /^Close Till A/).click()
  await nav(next, 'Today')
  await b(next, 'Close day').click()
  await expect(next.locator('.over .r', { hasText: 'Till A' })).toContainText('Closed')
})

test('tills: a gift card sold on one is spent on the other, never without internet', async ({ page, browser }) => {
  const next = await two(page, browser), order = (p: Page) => p.locator('.order:visible')
  const open = async (p: Page) => { if (small() && !await order(p).count()) await p.locator('.cartbar .view').click() }
  await nav(page, 'Sell')
  await tap(page, /^Cappuccino/); await open(page)
  await order(page).getByRole('button', { name: 'Sell gift card' }).click()
  await b(page, '$25').click()
  await sheet(page).getByLabel('Printed card').fill('shop 2222 card')
  await sheet(page).getByRole('button', { name: /^Add/ }).click()
  await order(page).getByRole('button', { name: /^Cash/ }).click()
  await b(page, /^Exact/).click()
  await b(page, 'Done').click()

  await tap(next, /^Cappuccino/); await open(next)
  await order(next).getByRole('button', { name: 'Gift card', exact: true }).click()
  await sheet(next).locator('input').first().fill('shop 2222 card')
  await expect(sheet(next)).toContainText('$25.00')
  await sheet(next).getByRole('button', { name: /^Use/ }).click()
  await expect(sheet(next)).toHaveCount(0)

  await next.context().setOffline(true)
  await tap(next, /^Cappuccino/); await open(next)
  await order(next).getByRole('button', { name: 'Gift card', exact: true }).click()
  await expect(sheet(next)).toContainText('Gift cards need internet')
  await check(next, 't16-gift')
  await b(next, 'Pay another way').click()
  await expect(order(next)).toContainText('Cappuccino')
})
