import { expect, test, type Browser, type Page } from '@playwright/test'
import { b, check, part, pay, phone, settings, setUp, sheet, sold, tap } from './helpers'

const errors: string[] = []
const watch = (p: Page) => p.on('pageerror', (e) => errors.push(e.message))
test.beforeEach(({ page }) => { errors.length = 0; watch(page) })
test.afterEach(() => expect(errors).toEqual([]))

async function device(browser: Browser) {
  const { viewport, hasTouch, isMobile } = test.info().project.use
  const p = await (await browser.newContext({ viewport, hasTouch, isMobile, baseURL: test.info().project.use.baseURL })).newPage()
  watch(p)
  await p.goto('/')
  return p
}
const mail = () => `owner-${crypto.randomUUID()}@example.com`
const nav = (page: Page, name: string) => page.getByRole('navigation').getByRole('button', { name, exact: true }).click()
const sell = async (page: Page) => { await tap(page, /^Cappuccino/); await pay(page, 'QR').click(); await b(page, 'Got it').click(); await expect(sold(page)).toBeVisible() }
const backup = async (page: Page) => { if (phone()) await nav(page, 'Menu'); await settings(page); await part(page, 'Backup') }
const typeCode = async (page: Page) => page.getByLabel('6-digit code').fill((await page.locator('[data-code]').getAttribute('data-code'))!)
const signIn = async (page: Page, email: string) => {
  await sheet(page).getByLabel('Your email').fill(email)
  await b(page, 'Email me a code').click()
  await typeCode(page)
}
const turnOn = async (page: Page, email: string) => {
  await backup(page)
  await b(page, 'Turn on online backup').click()
  await signIn(page, email)
  await expect(page.locator('.pane')).toContainText('Up to date')
}
const existing = async (page: Page) => { await b(page, 'I already have a shop').click(); await b(page, 'Sign in with email').click() }

test('online: turn it on, lose the till, get the shop back on a new one', async ({ page, browser }) => {
  const email = mail()
  await setUp(page)
  await sell(page)
  await backup(page)
  await check(page, 'o1-off')
  await b(page, 'Turn on online backup').click()
  await check(page, 'o2-email')
  await sheet(page).getByLabel('Your email').fill('nonsense')
  await b(page, 'Email me a code').click()
  await expect(page.getByRole('alert')).toHaveText('That is not an email address')
  await sheet(page).getByLabel('Your email').fill(email)
  await b(page, 'Email me a code').click()
  const code = (await page.locator('[data-code]').getAttribute('data-code'))!
  await page.getByLabel('6-digit code').fill(code === '000000' ? '111111' : '000000')
  await expect(page.getByRole('alert')).toHaveText('That code does not work')
  await check(page, 'o3-code')
  await page.getByLabel('6-digit code').fill(code)
  await expect(page.locator('.toast')).toContainText('Online backup is on')
  await expect(page.locator('.pane')).toContainText('Up to date')
  await expect(page.locator('.pane')).toContainText(email)
  await check(page, 'o4-on')
  await nav(page, 'Sell')
  await sell(page)
  await backup(page)
  await expect(page.locator('.pane')).toContainText('Up to date')

  const next = await device(browser)
  await b(next, 'I already have a shop').click()
  await check(next, 'o5-existing')
  await b(next, 'Sign in with email').click()
  await signIn(next, email)
  await expect(sheet(next)).toContainText('Corner Café')
  await expect(sheet(next).locator('.r', { hasText: 'Orders' })).toContainText('2')
  await check(next, 'o6-found')
  await b(next, 'Bring it here').click()
  await expect(next.getByRole('navigation')).toBeVisible()
  await nav(next, 'Orders')
  await expect(next.locator('.app .r', { hasText: 'Cappuccino' })).toHaveCount(2)
  await expect(page.locator('.mid-screen')).toContainText('This till is on another device now')
  await check(page, 'o7-moved')
  await nav(next, 'Sell')
  await sell(next)
  await nav(next, 'Orders')
  await next.locator('.app .r', { hasText: '#3' }).click()
  await expect(next.locator('.over')).toContainText('3')
  await next.reload()
  await expect(next.getByRole('navigation')).toBeVisible() // starts as a till, not as a new device
})

test('online: sales without internet go up later; the copy can be deleted', async ({ page, browser, context }) => {
  const email = mail()
  await setUp(page)
  await turnOn(page, email)
  await context.setOffline(true)
  await expect(page.locator('.pane')).toContainText('Waiting for internet')
  await check(page, 'o8-offline')
  await nav(page, 'Sell')
  await sell(page)
  await context.setOffline(false)
  await backup(page)
  await expect(page.locator('.pane')).toContainText('Up to date', { timeout: 20_000 })
  await expect(page.locator('.pane')).toContainText('Last sale saved')

  await b(page, 'Delete the online copy').first().click()
  await check(page, 'o9-delete')
  await sheet(page).getByRole('button', { name: 'Delete the online copy' }).click()
  await expect(b(page, 'Turn on online backup')).toBeVisible()
  await nav(page, 'Orders')
  await expect(page.locator('.app .r', { hasText: 'Cappuccino' })).toHaveCount(1)
  const next = await device(browser)
  await existing(next)
  await signIn(next, email)
  await expect(next.getByRole('alert')).toHaveText('No shop with that email yet')
})

test('online: sign out and in again; another shop only takes the place of this one when asked', async ({ page, browser }) => {
  const email = mail()
  await setUp(page)
  await sell(page)
  await turnOn(page, email)
  await b(page, 'Sign out').click()
  await sheet(page).getByRole('button', { name: 'Sign out' }).click()
  await nav(page, 'Sell')
  await sell(page)
  await turnOn(page, email)
  const next = await device(browser)
  await setUp(next, 'Shop')
  await backup(next)
  await b(next, 'Turn on online backup').click()
  await signIn(next, email)
  await expect(sheet(next).locator('.r', { hasText: 'Orders' })).toContainText('2') // both of them, also the one from while it was signed out
  await expect(sheet(next)).toContainText('Replaces everything here')
  await check(next, 'o10-replace')
  await b(next, 'Close').click()
  await expect(b(next, 'Turn on online backup')).toBeVisible()
})

test('online: a forgotten owner PIN is reset with the email', async ({ page }) => {
  await setUp(page)
  await turnOn(page, mail())
  const type = async (pin: string) => { for (const k of pin) await b(page, k).click(); await page.waitForTimeout(350) }
  await part(page, 'People')
  await b(page, 'Add person').click()
  await sheet(page).getByLabel('Name').fill('Maya')
  await b(page, 'Continue').click()
  await type('2222')
  await sheet(page).getByLabel('Name').fill('Sam')
  await b(page, 'Continue').click()
  await type('1111')
  await b(page, 'I wrote it down').click()
  await page.reload()
  await b(page, 'Sam').click()
  await b(page, 'Forgot PIN').click()
  await b(page, 'Email me a code instead').click()
  await check(page, 'o11-pin')
  await typeCode(page)
  await type('3333')
  await b(page, 'I wrote it down').click()
  await expect(page.getByRole('navigation')).toBeVisible()
})
