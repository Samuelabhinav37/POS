import { expect, test, type Page } from '@playwright/test'
import { b, check, part, pay, phone, setUp, settings, sheet, small, sold, tap } from './helpers'

const type = async (page: Page, pin: string) => { for (const k of pin) await b(page, k).click(); await page.waitForTimeout(350) } // checked just after the fourth
const nav = (page: Page, name: string) => page.getByRole('navigation').getByRole('button', { name, exact: true })
const lockBtn = (page: Page) => page.getByRole('button', { name: /^Lock, / })
const lock = async (page: Page) => { if (phone()) await nav(page, 'Sell').click(); await lockBtn(page).click() }
const enter = async (page: Page, name: string, pin: string) => { await b(page, name).click(); await type(page, pin) }

// Sam owns the shop with 1111, Maya works there with 2222. Ends in People, as Sam.
async function team(page: Page, look = false) {
  await setUp(page, 'Café', '0')
  await expect(lockBtn(page)).toHaveCount(0) // one person: nothing to see of any of this
  if (phone()) await nav(page, 'Menu').click()
  await settings(page)
  await part(page, 'People')
  if (look) await check(page, '90-people-one')
  await b(page, 'Add person').click()
  await sheet(page).getByLabel('Name').fill('Maya')
  if (look) await check(page, '91-add')
  await b(page, 'Continue').click()
  if (look) await check(page, '92-pin')
  await type(page, '2222')
  await sheet(page).getByLabel('Name').fill('Sam')
  await b(page, 'Continue').click()
  await type(page, '2222')
  await expect(page.getByRole('alert')).toHaveText('Choose another PIN')
  await type(page, '1111')
  const code = (await page.locator('.slip').getAttribute('data-code'))!
  if (look) await check(page, '93-code')
  await b(page, 'I wrote it down').click()
  await expect(b(page, 'Edit Sam')).toContainText('Owner')
  await expect(b(page, 'Edit Maya')).toContainText('Staff')
  return code
}
const sellOne = async (page: Page) => {
  await tap(page, /^Cappuccino/)
  await pay(page, 'QR').click()
  await b(page, 'Got it').click()
  await expect(sold(page)).toBeVisible()
}

test('people: set up, lock, sell as staff, the owner approves on the spot', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await team(page, true)
  await check(page, '94-people')
  await b(page, 'Edit Maya').click()
  await check(page, '95-person')
  await b(page, 'Close').click()
  await lock(page)
  await check(page, '96-lock')
  await b(page, 'Maya').click()
  await check(page, '97-lock-pin')
  await type(page, '1111') // the owner's, not Maya's
  await expect(page.getByRole('alert')).toHaveText('Wrong PIN')
  await type(page, '2222')
  await expect(lockBtn(page)).toHaveAccessibleName('Lock, Maya is selling')
  await check(page, '98-staff-sell')
  await sellOne(page)

  // Refund: the owner types their PIN right there
  await nav(page, 'Orders').click()
  await expect(page.locator('.page')).toContainText('QR, Maya')
  await page.locator('.page .r').filter({ hasText: 'Cappuccino' }).click()
  await b(page, 'Refund').click()
  await b(page, 'All').click()
  await page.locator('.over .foot').getByRole('button').click()
  await check(page, '99-approve')
  await type(page, '2222')
  await expect(page.getByRole('alert')).toHaveText('Wrong PIN')
  await type(page, '1111')
  await expect(page.locator('.over')).toContainText('Refund by Maya, approved by Sam')
  await b(page, 'Undo refund $4.20').click()
  await b(page, 'Close').click() // not without the owner
  await expect(b(page, 'Undo refund $4.20')).toBeVisible()
  await b(page, 'Back').click()

  // Sales are for the owner, and close again
  await nav(page, 'Today').click()
  await expect(page.locator('.page')).not.toContainText('$')
  await check(page, '99a-staff-today')
  await b(page, 'Close day').click()
  await expect(page.locator('.over')).not.toContainText('Should be')
  await check(page, '99b-staff-close')
  await b(page, 'Back').click()
  await b(page, 'See sales').click()
  await type(page, '1111')
  await expect(page.locator('.page')).toContainText('Sold by')
  await check(page, '99c-sold-by')
  await nav(page, 'Orders').click()
  await nav(page, 'Today').click()
  await expect(b(page, 'See sales')).toBeVisible()
  expect(errors).toEqual([])
})

test('people: staff menu, discount, settings and sent orders', async ({ page }) => {
  await team(page)
  await lock(page)
  await enter(page, 'Maya', '2222')
  await nav(page, 'Menu').click()
  await check(page, '99d-staff-menu')
  await page.getByRole('switch', { name: 'On sale Cappuccino' }).click()
  await expect(page.locator('.r').filter({ hasText: 'Cappuccino' })).toContainText('Sold out')
  await page.getByRole('switch', { name: 'On sale Cappuccino' }).click()
  await settings(page)
  await expect(sheet(page)).toContainText('Owner PIN for Settings')
  await b(page, 'Close').click()
  await b(page, 'Change menu').click()
  await type(page, '1111')
  await expect(page.getByLabel('Edit Cappuccino')).toBeVisible()
  await nav(page, 'Sell').click()

  const order = async () => { if (small()) await page.locator('.cartbar .view').click() }
  const panel = page.locator(small() ? '.over' : '.side-order')
  await tap(page, /^Cappuccino/)
  await order()
  await panel.getByRole('button', { name: 'Discount' }).click()
  await b(page, '10%').click()
  await b(page, 'Take $0.42 off').click()
  await expect(panel).not.toContainText('-$0.42')
  await type(page, '1111')
  await expect(panel).toContainText('-$0.42')

  // Sent to the kitchen: nothing comes off, and it cannot go, without the owner
  await panel.getByRole('button', { name: 'Kitchen first, pay later' }).click()
  await nav(page, 'Orders').click()
  await page.locator('.page .r').filter({ hasText: 'Cappuccino' }).click()
  await panel.getByRole('button', { name: 'Less Cappuccino' }).click()
  await expect(sheet(page)).toContainText('Owner PIN to take off Cappuccino')
  await b(page, 'Close').click()
  await expect(panel).toContainText('Cappuccino')
  await panel.getByRole('button', { name: 'More Cappuccino' }).click()
  await panel.getByRole('button', { name: 'Less Cappuccino' }).click() // not sent yet, so it may
  await expect(sheet(page)).toHaveCount(0)
  await b(page, 'More').click()
  await b(page, 'Delete order').click()
  await type(page, '1111')
  await expect(panel.locator('.line')).toHaveCount(0)

  // The owner sees what went, who did it and who allowed it
  if (small() && await page.locator('.over').count()) await page.locator('.over').getByRole('button', { name: 'Back' }).click()
  await nav(page, 'Today').click()
  await b(page, 'See sales').click()
  await type(page, '1111')
  const off = page.locator('.r').filter({ hasText: 'deleted' })
  await expect(off).toContainText('Cappuccino')
  await expect(off).toContainText('Maya, approved by Sam')
  await off.scrollIntoViewIfNeeded()
  await check(page, '99f-taken-off')
})

test('people: five wrong tries wait, a forgotten PIN, a reload stays locked', async ({ page }) => {
  await page.clock.install()
  const code = await team(page)
  await page.reload()
  await b(page, 'Sam').click()
  for (let i = 0; i < 5; i++) await type(page, '9999')
  await expect(page.getByRole('alert')).toContainText(/Wait \d+ seconds/)
  await expect(b(page, '1')).toBeDisabled()
  await page.reload()
  await b(page, 'Sam').click()
  await expect(b(page, '1')).toBeDisabled() // a reload does not start over
  await b(page, 'Forgot PIN').click()
  await page.getByLabel('Recovery code').fill('AAAA AAAA')
  await b(page, 'Continue').click()
  await expect(page.getByRole('alert')).toHaveText('That is not the code')
  await page.getByLabel('Recovery code').fill(`${code.slice(0, 4).toLowerCase()} ${code.slice(4)}`)
  await check(page, '99e-recovery')
  await b(page, 'Continue').click()
  await type(page, '4444')
  await expect(page.locator('.slip')).not.toHaveAttribute('data-code', code)
  await b(page, 'I wrote it down').click()
  await expect(lockBtn(page)).toHaveAccessibleName('Lock, Sam is selling')

  // Left alone it locks, and the order waits
  await tap(page, /^Cappuccino/)
  await page.clock.runFor(4 * 60_000)
  await expect(lockBtn(page)).toBeVisible()
  await page.clock.runFor(70_000)
  await expect(page.locator('.lock')).toContainText('Who is selling?')
  await enter(page, 'Sam', '4444')
  await expect(page.locator(small() ? '.cartbar' : '.side-order')).toContainText('$4.20')
})

test('people: a barcode on the lock screen is not a PIN, keys work', async ({ page }) => {
  test.skip(small())
  await team(page)
  await lock(page)
  await b(page, 'Maya').click()
  await page.keyboard.type('4006381333931')
  await page.keyboard.press('Enter')
  await page.waitForTimeout(300)
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.keyboard.type('2222')
  await expect(lockBtn(page)).toHaveAccessibleName('Lock, Maya is selling')
})
