import { expect, test, type Page } from '@playwright/test'
import { b, check, pay, phone, setUp, sheet, tap } from './helpers'

const over = (page: Page) => page.locator('.over')
const isOpen = async (page: Page, title: RegExp) => { await expect(over(page).getByRole('heading', { level: 1 })).toHaveText(title); await expect(over(page).getByRole('button', { name: 'Back' })).toBeInViewport() }

test('every window closes with its button, Escape, Back of the browser and a click outside', async ({ page }) => {
  await setUp(page)
  await tap(page, /^Flat white/)
  const ways: (() => Promise<unknown>)[] = [() => b(page, 'Back').click(), () => page.keyboard.press('Escape'), () => page.goBack()]
  if (!phone()) ways.push(() => page.mouse.click(8, 8))
  for (const out of ways) {
    await pay(page, 'Cash').click()
    await isOpen(page, /^Cash/)
    await out()
    await expect(over(page)).toHaveCount(0)
  }
  await b(page, /^Flat white.*\$/).first().click() // a sheet, on the same back button
  await expect(sheet(page)).toHaveCount(1)
  await page.goBack()
  await expect(sheet(page)).toHaveCount(0)
  await pay(page, 'Cash').click()
  await b(page, /^Exact/).click()

  await b(page, 'Orders').first().click()
  const row = page.locator('.page .rows button').last()
  for (const out of ways) {
    await row.click()
    await isOpen(page, /^Receipt/)
    await b(page, 'Refund').click()
    await isOpen(page, /^Refund/)
    await out() // one step: back on the receipt
    await isOpen(page, /^Receipt/)
    await out()
    await expect(over(page)).toHaveCount(0)
  }
})

test('a refund by mistake can be taken back', async ({ page }) => {
  await setUp(page)
  await tap(page, /^Flat white/)
  await pay(page, 'Cash').click()
  await b(page, /^Exact/).click()
  await b(page, 'Orders').first().click()
  await page.locator('.page .rows button').last().click()
  await b(page, 'Refund').click()
  await b(page, 'All').click()
  await over(page).locator('.foot').getByRole('button').click()
  await isOpen(page, /^Receipt/)
  await expect(b(page, 'Refunded')).toBeDisabled()
  await check(page, '90-refunded')
  await b(page, /^Undo refund/).click()
  await expect(b(page, 'Refund')).toBeEnabled()
  await expect(b(page, /^Undo refund/)).toHaveCount(0)
})

test('a window that breaks still has a way out', async ({ page }) => {
  await setUp(page)
  await tap(page, /^Flat white/)
  await pay(page, 'Cash').click()
  await b(page, /^Exact/).click()
  await page.evaluate(() => new Promise<void>((done) => { // an order damaged on the disk
    const open = indexedDB.open('pos')
    open.onsuccess = () => {
      const tx = open.result.transaction('orders', 'readwrite'), all = tx.objectStore('orders').openCursor()
      all.onsuccess = () => { const c = all.result; if (c) { c.update({ ...c.value, bill: { ...c.value.bill, lines: undefined } }); c.continue() } }
      tx.oncomplete = () => { open.result.close(); done() }
    }
  }))
  await page.reload()
  await b(page, 'Orders').first().click()
  await page.locator('.page .rows button').last().click()
  await expect(over(page)).toContainText('This did not open')
  await b(page, 'Go back').click()
  await expect(over(page)).toHaveCount(0)
})
