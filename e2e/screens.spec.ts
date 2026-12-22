import { expect, test, type Page } from '@playwright/test'

// Every control on the top layer: on screen, not covered, not cut off, not overlapping, big enough to tap
async function check(page: Page, name: string) {
  await page.waitForTimeout(80) // live queries and the grid measure settle
  await page.screenshot({ path: `test-results/shots/${test.info().project.name}-${name}.png` })
  const problems = await page.evaluate((width) => {
    const out: string[] = []
    if (innerWidth !== width) out.push(`page is ${innerWidth}px wide on a ${width}px screen`)
    const layer = ['.sheet', '.pop', '.over .screen', '.setup', '.app'].map((s) => document.querySelector<HTMLElement>(s)).find(Boolean)!
    const label = (e: Element) => (e.getAttribute('aria-label') || e.textContent || e.className).slice(0, 30)
    if (document.documentElement.scrollWidth > innerWidth) out.push('page scrolls sideways')
    const scroller = (e: Element) => { for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflow)) return p }
    const seen = [...layer.querySelectorAll<HTMLElement>('button, input')].filter((e) => {
      const r = e.getBoundingClientRect()
      if (!r.width || getComputedStyle(e).visibility === 'hidden') return false
      const s = scroller(e)?.getBoundingClientRect()
      return !s || (r.top >= s.top - 1 && r.bottom <= s.bottom + 1 && r.left >= s.left && r.right <= s.right) // scrolled away is fine
    })
    const box = seen.map((e) => e.getBoundingClientRect())
    seen.forEach((e, i) => {
      const r = box[i]
      if (r.left < -0.5 || r.right > innerWidth + 0.5 || r.top < -0.5 || r.bottom > innerHeight + 0.5) out.push(`off screen: ${label(e)}`)
      if (r.height < 44 && !e.classList.contains('sw') && !e.closest('.field, .search')) out.push(`too small (${Math.round(r.height)}px): ${label(e)}`)
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      if (!hit || !(e.contains(hit) || hit.contains(e))) out.push(`covered: ${label(e)}`)
      if (e.tagName === 'BUTTON' && e.scrollWidth > e.clientWidth + 1) out.push(`text cut: ${label(e)}`)
      box.slice(i + 1).forEach((q, j) => {
        const f = seen[i + 1 + j]
        if (!e.contains(f) && !f.contains(e) && Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1) out.push(`overlap: ${label(e)} / ${label(f)}`)
      })
    })
    return out
  }, page.viewportSize()!.width)
  expect.soft(problems, name).toEqual([])
}

const b = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })

async function setUp(page: Page, kind = 'Café', tax = '8.875', look = false) {
  await page.goto('/')
  await page.getByRole('radio', { name: kind }).click()
  await page.getByLabel('Shop name').fill('Corner Café')
  await page.getByLabel('Sales tax').fill(tax)
  await page.getByLabel('Payment link').fill('https://venmo.com/u/corner')
  if (look) await check(page, '01-setup')
  await b(page, 'Continue').click()
  if (look) await check(page, '02-setup-menu')
  await b(page, 'Continue').click()
  if (look) await check(page, '03-setup-printer')
  await b(page, 'Start selling').click()
}
const small = () => test.info().project.use.viewport!.width < 1080
const phone = () => test.info().project.use.viewport!.width < 760
const charge = (page: Page) => page.locator(small() ? '.cartbar' : '.side-order').getByRole('button', { name: /^Charge/ })

test('sell with options, pay by cash and QR', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await setUp(page, 'Café', '8.875', true)
  await check(page, '04-sell-empty')

  await b(page, /^Flat white/).click()
  await b(page, /^Flat white/).click()
  await b(page, /^Cappuccino/).click()
  await b(page, /^Iced latte/).click({ delay: 600 }) // hold for options
  await b(page, /^Large/).click()
  await b(page, 'Oat').click()
  await check(page, '05-options')
  await page.locator('.sheet').getByRole('button', { name: /^Add/ }).click()
  await check(page, '06-sell')
  if (small()) { await page.locator('.cartbar .view').click(); await check(page, '07-order') }
  const order = page.locator('.order:visible')
  await expect(order).toContainText('Large, Oat')
  await expect(order.locator('.total')).toContainText('$20.69') // 9.00 + 4.20 + 5.80 = 19.00, tax 1.69
  await b(page, 'More').click()
  await check(page, '08-more')
  await page.keyboard.press('Escape')
  if (small()) await b(page, 'Back').click()

  await charge(page).click()
  await check(page, '09-pay')
  await b(page, /^Cash/).click()
  await b(page, '2').click(); await b(page, '0').click()
  await expect(page.locator('.over')).toContainText('Still to pay')
  await expect(b(page, /^Done/)).toBeDisabled()
  await check(page, '10-cash-short')
  await b(page, '$25').click()
  await expect(page.locator('.over')).toContainText('$4.31')
  await check(page, '11-cash')
  await b(page, /^Done/).click()
  await check(page, '12-done')
  await b(page, /^New order/).click()

  await b(page, /^Flat white/).click()
  await charge(page).click()
  await b(page, /^QR/).click()
  await check(page, '13-qr')
  await b(page, /^Got it/).click()
  await b(page, /^New order/).click()
  expect(errors).toEqual([])
})

test('kitchen first, orders, receipt, today and close day', async ({ page }) => {
  await setUp(page)
  await b(page, /^Flat white/).click()
  await charge(page).click()
  await b(page, /^Cash/).click()
  await b(page, 'Exact').click()
  await b(page, /^Done/).click()
  await b(page, /^New order/).click()

  // to the kitchen first, then start another order and come back: neither is lost
  await b(page, /^Flat white/).click()
  if (small()) await page.locator('.cartbar .view').click()
  await b(page, 'Table').click()
  await page.getByLabel('Table number').fill('12')
  await check(page, '14-table')
  await b(page, 'Kitchen first, pay later').click()
  await b(page, /^Cappuccino/).click()
  await b(page, 'Orders').click()
  await check(page, '15-orders')
  await b(page, /Table 12/).click()
  await expect(page.locator('.order:visible .token')).toHaveText('#2')
  if (small()) await b(page, 'Back').click()
  await b(page, 'Orders').click()
  await expect(b(page, /^#3 Cappuccino/)).toBeVisible()
  await b(page, /^#1 /).click()
  await check(page, '16-receipt')
  await b(page, 'Back').click()

  await b(page, 'Today').click()
  await expect(page.locator('.page')).toContainText('$4.90')
  await check(page, '17-today')
  await b(page, 'Close day').click()
  await b(page, '4').click()
  await expect(page.locator('.over')).toContainText('Short')
  await check(page, '18-close')
  await page.locator('.over').getByRole('button', { name: /^Close day/ }).click()
  await expect(page.locator('.page')).toContainText('Counted at close')
})

test('menu, sold out, settings and looks', async ({ page }) => {
  await setUp(page)

  await b(page, 'Menu').click()
  await check(page, '19-menu')
  await b(page, /^Cappuccino/).click()
  await page.getByRole('switch', { name: 'Sold out' }).click()
  await check(page, '20-item')
  await b(page, 'Save').click()
  await b(page, 'Settings').click()
  await check(page, '21-settings')
  await b(page, 'Dark').click()
  await b(page, 'Save').click()
  await page.getByRole('navigation').getByRole('button', { name: /^Sell/ }).click()
  await expect(b(page, /^Cappuccino Sold out/)).toBeDisabled()
  await check(page, '22-dark')
  await page.evaluate(() => { document.documentElement.dataset.mode = 'day' })
  await check(page, '23-daylight')
  await page.reload()
  await expect(b(page, /^Flat white/)).toBeVisible()
})

test('a salon has no Here or To go, long names and many items still fit', async ({ page }) => {
  await setUp(page, 'Salon', '0')
  await page.evaluate(() => new Promise<void>((done, fail) => {
    const open = indexedDB.open('pos')
    open.onsuccess = () => {
      const tx = open.result.transaction('items', 'readwrite')
      for (let i = 0; i < 40; i++) tx.objectStore('items').put({ id: `x${i}`, name: i % 3 ? `Treatment ${i}` : `Deep conditioning treatment with scalp massage ${i}`, price: 123450, group: `Group number ${i % 14}`, sort: 100 + i })
      tx.oncomplete = () => done(); tx.onerror = () => fail(tx.error)
    }
  }))
  await page.reload()
  await check(page, '30-many')
  await b(page, 'Next page').click()
  await check(page, '31-page-two')
  for (const t of await page.locator('.tile').all()) await t.click()
  await check(page, '32-long-order')
  if (small()) { await page.locator('.cartbar .view').click(); await check(page, '33-long-order-open') }
  await expect(b(page, 'To go')).toHaveCount(0)
  await expect(page.locator('.order:visible')).not.toContainText('Tax')
})

test('search finds an item', async ({ page }) => {
  await setUp(page)
  if (phone()) await b(page, 'Search items').click()
  await page.getByRole('searchbox').fill('muf')
  await expect(page.locator('.tile')).toHaveCount(1)
  await check(page, '40-search')
  await page.getByRole('searchbox').fill('zzz')
  await expect(page.getByText('Nothing found')).toBeVisible()
})

test('computer keyboard: type, Enter, Enter, pay, Enter', async ({ page }) => {
  test.skip(test.info().project.name !== 'computer')
  await setUp(page)
  await b(page, /^Bagel/).click()
  await page.keyboard.type('muf')
  await page.keyboard.press('Enter')
  await expect(page.locator('.line')).toHaveCount(2)
  await page.keyboard.press('Enter')
  await page.keyboard.press('2')
  await expect(page.locator('.over')).toContainText('Still to pay')
  await page.keyboard.type('20.5')
  await page.keyboard.press('Enter')
  await expect(page.locator('.over')).toContainText('New order')
  await expect(page.locator('.over .huge')).toHaveText('$13.21') // 6.70 + 0.59 tax = 7.29
  await page.keyboard.press('Enter')
  await expect(page.locator('.over')).toHaveCount(0)
  await expect(page.locator('.line')).toHaveCount(0)
})

test('works offline after the first visit', async ({ page, context }) => {
  test.skip(test.info().project.name !== 'computer')
  await setUp(page)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await context.setOffline(true)
  await page.reload()
  await b(page, /^Bagel/).click()
  await expect(page.getByText('Offline, orders are saved')).toBeVisible()
  expect(await page.evaluate(() => document.fonts.load('16px "Noto Sans"').then((f) => f.length))).toBe(1)
})

test('text can be read in every look', async ({ page }) => {
  test.skip(test.info().project.name !== 'computer')
  await page.goto('/')
  const low = await page.evaluate(() => {
    const out: string[] = [], root = document.documentElement
    const lum = (hex: string) => {
      const h = hex.length === 4 ? hex.replace(/[^#]/g, '$&$&') : hex
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    for (const mode of ['light', 'dark', 'day']) {
      root.dataset.mode = mode
      const v = (n: string) => getComputedStyle(root).getPropertyValue(n).trim()
      for (const [a, b] of [['--ink', '--page'], ['--quiet', '--page'], ['--quiet', '--paper'], ['--quiet', '--fill'], ['--quiet', '--tint0'], ['--quiet', '--tint1'], ['--quiet', '--tint2'], ['--quiet', '--tint3'], ['--danger', '--page'], ['--danger', '--paper'], ['--on-ink', '--ink']]) {
        const [x, y] = [lum(v(a)), lum(v(b))].sort((p, q) => q - p)
        const c = (x + 0.05) / (y + 0.05)
        if (c < 4.5) out.push(`${mode} ${a} on ${b}: ${c.toFixed(2)}`)
      }
    }
    return out
  })
  expect(low).toEqual([])
})
