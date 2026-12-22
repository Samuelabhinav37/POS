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
      if (!hit?.closest('.toast') && (!hit || !(e.contains(hit) || hit.contains(e)))) out.push(`covered: ${label(e)}`)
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
// Tap an item and take the usual choices
async function tap(page: Page, name: RegExp) {
  await b(page, name).click()
  await page.locator('.sheet').getByRole('button', { name: /^Add/ }).click()
}
async function settings(page: Page) {
  if (!phone()) await b(page, /Corner Café$/).click()
  await b(page, 'Settings').click()
}
const phone = () => test.info().project.use.viewport!.width < 760
const pay = (page: Page, how: 'Cash' | 'QR') => page.locator(small() ? '.cartbar' : '.side-order').getByRole('button', { name: new RegExp(`^${how}`) })
const sold = (page: Page) => page.locator(small() ? '.cartbar' : '.paid')
const sheet = (page: Page) => page.locator('.sheet')

test('sell with options, pay by cash and QR', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await setUp(page, 'Café', '8.875', true)
  await check(page, '04-sell-empty')

  await tap(page, /^Flat white/)
  await tap(page, /^Flat white/)
  await tap(page, /^Cappuccino/)
  await b(page, /^Iced latte/).click()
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

  await pay(page, 'Cash').click()
  await check(page, '09-cash')
  await b(page, '2').click(); await b(page, '0').click()
  await expect(page.locator('.over')).toContainText('Still to pay')
  await expect(b(page, /^Done/)).toBeDisabled()
  await check(page, '10-cash-short')
  await b(page, '$25').click() // two taps from order to paid
  await expect(page.locator('.over')).toHaveCount(0)
  await expect(sold(page)).toContainText('$4.31')
  await check(page, '12-paid')

  await tap(page, /^Flat white/)
  await expect(page.getByText('$4.31')).toHaveCount(0)
  await pay(page, 'QR').click()
  await b(page, 'Tip $2').click()
  await expect(page.locator('.huge')).toHaveText('$6.90')
  await check(page, '13-qr')
  await b(page, /^Got it/).click()
  await expect(sold(page)).toContainText('$6.90')
  expect(errors).toEqual([])
})

test('kitchen first, orders, receipt, today and close day', async ({ page }) => {
  await setUp(page)
  await tap(page, /^Flat white/)
  await pay(page, 'Cash').click()
  await b(page, /^Exact/).click()

  // to the kitchen first, then start another order and come back: neither is lost
  await tap(page, /^Flat white/)
  if (small()) await page.locator('.cartbar .view').click()
  await b(page, 'Table').click()
  await page.getByLabel('Table number').fill('12')
  await check(page, '14-table')
  await b(page, 'Kitchen first, pay later').click()
  await tap(page, /^Cappuccino/)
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
  await b(page, 'Edit Cappuccino').click()
  await page.getByRole('switch', { name: 'Sold out' }).click()
  await check(page, '20-item')
  await b(page, 'Save').click()
  await settings(page)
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
  for (const t of await page.locator('.tile').all()) {
    await t.click()
    if (await page.locator('.sheet').count()) await page.locator('.sheet').getByRole('button', { name: /^Add/ }).click()
  }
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
  await tap(page, /^Plain bagel/)
  await page.keyboard.type('muf')
  await page.keyboard.press('Enter')
  await expect(page.locator('.sheet')).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.locator('.line')).toHaveCount(2)
  await page.keyboard.press('Enter')
  await page.keyboard.press('2')
  await expect(page.locator('.over')).toContainText('Still to pay')
  await page.keyboard.type('0.5')
  await page.keyboard.press('Enter')
  await expect(page.locator('.paid .huge')).toHaveText('$12.61') // 7.25 + 0.64 tax = 7.89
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
  await tap(page, /^Plain bagel/)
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

const over = (page: Page, label: string) => page.locator('.over').getByLabel(label, { exact: true })
const DORITOS = '028400516464'
async function productList(page: Page) {
  await page.route('https://world.openfoodfacts.org/**', (r) => r.request().url().includes(DORITOS)
    ? r.fulfill({ json: { product: { brands: 'Doritos', product_name: 'Nacho Cheese', quantity: '9.25 oz', nutriments: { 'energy-kcal_serving': 150 }, ingredients_text: 'Corn, vegetable oil, cheddar cheese, salt, whey, monosodium glutamate, buttermilk, romano cheese', allergens_tags: ['en:milk', 'en:soybeans'] } } })
    : r.fulfill({ status: 404, json: { status: 0 } }))
}
// Sent from inside the page, a few ms apart as a real scanner does, with what the browser would do for each key
const scanner = (page: Page, code: string) => page.evaluate(async (keys) => {
  for (const key of keys) {
    const el = document.activeElement as HTMLElement
    const go = el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    if (go && key === 'Enter') el.closest('button')?.click()
    else if (go && el instanceof HTMLInputElement) { el.value += key; el.dispatchEvent(new InputEvent('input', { bubbles: true })) }
    await new Promise((r) => setTimeout(r, 3))
  }
}, [...code, 'Enter'])

test('lemonade opens its choices on one tap, and only the unusual ones are written down', async ({ page }) => {
  await setUp(page)
  if (phone()) await b(page, 'Cold drinks').click()
  await b(page, /^Lemonade/).click()
  await expect(b(page, 'Regular')).toHaveAttribute('aria-pressed', 'true')
  await b(page, 'No sugar').click()
  await check(page, '50-lemonade')
  await page.locator('.sheet').getByRole('button', { name: /^Add/ }).click()
  if (small()) await page.locator('.cartbar .view').click()
  await expect(page.locator('.order:visible .name small')).toHaveText('No sugar')
})

test('menu list: price, stock, remove and undo', async ({ page }) => {
  await setUp(page)
  await b(page, 'Menu').click()
  await b(page, 'Count Croissant').click()
  await page.getByLabel('Croissant In stock').fill('2')
  await page.getByLabel('Croissant Price').fill('4.10') // straight from one field to the next
  await page.keyboard.press('Enter')
  await expect(b(page, 'One less Croissant')).toBeVisible()
  await page.getByLabel('Plain bagel Price').fill('abc')
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Plain bagel Price')).toHaveValue('3.50')
  await b(page, 'Remove Cappuccino').click()
  await expect(b(page, 'Edit Cappuccino')).toHaveCount(0)
  await check(page, '51-menu-list')
  await b(page, 'Undo').click()
  await expect(b(page, 'Edit Cappuccino')).toBeVisible()

  await page.getByRole('navigation').getByRole('button', { name: /^Sell/ }).click()
  if (phone()) await b(page, 'Bakery').click()
  await b(page, /^Croissant \$4\.10, 2 left/).click()
  await page.locator('.sheet').getByRole('button', { name: 'More Croissant' }).click()
  await page.locator('.sheet').getByRole('button', { name: /^Add/ }).click()
  await expect(b(page, /^Croissant Sold out/)).toBeDisabled()
  await check(page, '52-stock')
  await pay(page, 'QR').click()
  await b(page, /^Got it/).click()
  await b(page, /^Menu/).click()
  await expect(page.getByLabel('Croissant In stock')).toHaveValue('0')
})

test('add ready-made items and make your own', async ({ page }) => {
  await setUp(page)
  await b(page, 'Menu').click()
  await b(page, 'Add items').click()
  await expect(b(page, /^Blueberry muffin/)).toBeDisabled() // already on the menu
  await b(page, /^Bran muffin/).click()
  await page.getByLabel('Bran muffin Price').fill('3.10')
  await page.getByLabel('Bran muffin In stock').fill('6')
  await b(page, 'Bagels').click()
  await b(page, /^Raisin bagel/).click()
  await check(page, '53-add-items')
  await b(page, 'Add 2 items').click()
  await expect(page.getByLabel('Bran muffin Price')).toHaveValue('3.10')
  await expect(page.getByLabel('Bran muffin In stock')).toHaveValue('6')

  await b(page, 'Add items').click()
  await page.getByLabel('Search ready-made items').fill('Taro bun')
  await b(page, /^Make your own/).click()
  await over(page, 'Price').fill('4')
  await over(page, 'Group').fill('Bakery')
  await b(page, 'Your own').click()
  await expect(b(page, 'Save')).toBeDisabled()
  await page.getByLabel('Choice name').fill('Filling')
  await page.getByLabel('Filling options').fill('Plain, Custard +0.75')
  await check(page, '54-own-item')
  await b(page, 'Save').click()
  await page.getByRole('navigation').getByRole('button', { name: /^Sell/ }).click()
  if (phone()) await b(page, 'Search items').click()
  await page.getByRole('searchbox').fill('taro')
  await b(page, /^Taro bun/).click()
  await b(page, /^Custard/).click()
  await expect(b(page, /^Add \$4\.75/)).toBeVisible()
})

test('edit an item: facts, allergens, choices', async ({ page }) => {
  await setUp(page)
  await b(page, 'Menu').click()
  await b(page, 'Edit Blueberry muffin').click()
  await check(page, '55-edit')
  await over(page, 'Calories').fill('410')
  await b(page, 'Soy').click()
  await b(page, 'Checked').click()
  await b(page, 'Add Spread').click()
  await b(page, 'Save').click()
  await b(page, 'Edit Blueberry muffin').click()
  await expect(over(page, 'Calories')).toHaveValue('410')
  await expect(b(page, 'Soy')).toHaveAttribute('aria-pressed', 'true')
  await expect(b(page, 'Checked')).toHaveCount(0)
  await expect(page.getByLabel('Spread options')).toHaveValue('No spread, Butter +0.50, Cream cheese +1.50')
})

test('scan a packaged product into the menu, then sell it by scanning', async ({ page }) => {
  await productList(page)
  await setUp(page)
  await b(page, 'Menu').click()
  await scanner(page, DORITOS)
  await expect(page.locator('.found')).toContainText('Doritos Nacho Cheese')
  await expect(over(page, 'Price')).toBeFocused()
  await page.keyboard.type('5.99')
  await over(page, 'In stock').fill('12')
  await check(page, '56-scan-found')
  await b(page, 'Save and scan next').click()
  await expect(page.getByText('Doritos Nacho Cheese saved')).toBeVisible()

  await scanner(page, '036000291452') // not in the list
  await expect(page.getByText('New barcode, name it once and it is saved')).toBeVisible()
  await over(page, 'Name').fill('Local chips')
  await over(page, 'Price').fill('2.50')
  await check(page, '57-scan-new')
  await b(page, 'Save').click()
  await expect(b(page, 'Edit Local chips')).toBeVisible()

  // a delivery: scanning it again adds to the count
  await scanner(page, DORITOS)
  await over(page, 'Add to stock').fill('10')
  await b(page, 'Save').click()
  await expect(page.getByLabel('Doritos Nacho Cheese In stock')).toHaveValue('22')

  await page.getByRole('navigation').getByRole('button', { name: /^Sell/ }).click()
  await scanner(page, DORITOS)
  await scanner(page, DORITOS)
  if (!phone()) await expect(page.getByRole('searchbox')).toHaveValue('')
  if (small()) await page.locator('.cartbar .view').click()
  await expect(page.locator('.order:visible .line')).toHaveCount(1)
  await expect(page.locator('.order:visible')).toContainText('$11.98')
  await scanner(page, DORITOS) // also with the order open on a phone
  await expect(page.locator('.order:visible')).toContainText('$17.97')
  if (small()) await b(page, 'Back').click()
  await b(page, 'Orders').click()
  await scanner(page, DORITOS) // and from another tab
  await expect(pay(page, 'Cash')).toBeVisible()
  await expect(page.locator(small() ? '.cartbar' : '.side-order')).toContainText('$26.09')
})

test('a scan on the cash screen never takes the payment', async ({ page }) => {
  await setUp(page)
  await tap(page, /^Flat white/)
  await pay(page, 'Cash').click()
  await scanner(page, DORITOS)
  await expect(b(page, /^Exact/)).toBeVisible()
})

test('a slow scanner never takes the payment either', async ({ page }) => {
  await setUp(page)
  await tap(page, /^Flat white/)
  await pay(page, 'Cash').click()
  for (const code of [DORITOS, '01234565']) { // 12 and 8 digits, slower than the scanner check allows
    await page.keyboard.type(code, { delay: 120 })
    await page.waitForTimeout(100)
    await page.keyboard.press('Enter')
    await expect(b(page, /^Exact/)).toBeVisible()
    await page.waitForTimeout(600)
  }
  await page.keyboard.type('20') // and typing works again
  await expect(b(page, /^Done/)).toBeEnabled()
})

test('no camera and no internet still lets you name a product', async ({ page }) => {
  await page.route('https://world.openfoodfacts.org/**', (r) => r.abort())
  await setUp(page)
  await b(page, 'Menu').click()
  await b(page, 'Scan').click()
  await expect(page.getByText('No camera here')).toBeVisible()
  await check(page, '58-scan')
  await page.getByLabel('Barcode number').fill('028400516465')
  await b(page, 'Find').click()
  await expect(page.getByText('Not a full barcode')).toBeVisible()
  await page.getByLabel('Barcode number').fill(DORITOS)
  await b(page, 'Find').click()
  await expect(page.getByText('Could not look it up')).toBeVisible()
})

test('account sits at the bottom left', async ({ page }) => {
  test.skip(phone())
  await setUp(page)
  const box = (await b(page, /Corner Café$/).boundingBox())!
  expect(box.x).toBeLessThan(40)
  expect(box.y + box.height).toBeGreaterThan(page.viewportSize()!.height - 40)
  await b(page, /Corner Café$/).click()
  await check(page, '59-account')
  await b(page, 'Dark look').click()
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark')
})

test('discount, note, custom amount, then a refund', async ({ page }) => {
  await setUp(page)
  await tap(page, /^Flat white/)
  await tap(page, /^Flat white/)
  if (small()) await page.locator('.cartbar .view').click()
  const order = page.locator('.order:visible')
  await b(page, 'Custom amount').click()
  await sheet(page).getByLabel('Price').fill('11')
  await sheet(page).getByLabel('What is it').fill('Birthday cake')
  await check(page, '60-custom')
  await sheet(page).getByRole('button', { name: /^Add/ }).click()
  await b(page, 'Note').click()
  await page.keyboard.type('No nuts') // the field is ready to type in
  await page.keyboard.press('Enter')
  await b(page, 'Discount').click()
  await b(page, '10%').click()
  await check(page, '61-discount')
  await b(page, 'Take $2.00 off').click()
  await check(page, '62-order-extras')
  await expect(order).toContainText('No nuts')
  await expect(order.locator('.total')).toContainText('$19.60') // 20.00 - 2.00 + 1.60 tax
  await order.getByRole('button', { name: /^Cash/ }).click()
  await b(page, 'Tip 15%').click()
  await expect(page.locator('.over h1')).toContainText('$22.30')
  await b(page, 'Other tip').click()
  await page.keyboard.type('5')
  await expect(page.locator('.over h1')).toContainText('$24.60')
  await check(page, '63-tip')
  await b(page, /^Exact/).click()

  await b(page, 'Orders').click()
  await page.getByLabel('Find a past order').fill('birthday')
  await b(page, /^#1 /).click()
  await b(page, 'Refund').click()
  await b(page, 'More Flat white').click()
  await b(page, 'Not happy').click()
  await expect(b(page, 'Refund $4.41')).toBeVisible() // 4.50 - 10% + tax
  await check(page, '64-refund')
  const sizes = await page.locator('.choose').first().locator('button').evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().width)))
  expect(new Set(sizes).size).toBe(1)
  await b(page, 'Refund $4.41').click()
  await expect(page.getByRole('img', { name: /Refund.*-4\.41/ })).toBeVisible()
  await b(page, 'Refund').click()
  await b(page, 'All').click()
  await b(page, 'Refund $20.19').click()
  await expect(b(page, 'Refunded')).toBeDisabled()
  await b(page, 'Back').click()

  await b(page, 'Today').click()
  await page.getByLabel('Started with').fill('100')
  await b(page, 'Cash in or out').click()
  await page.keyboard.type('15')
  await sheet(page).getByLabel('What for').fill('Milk')
  await check(page, '65-cash-out')
  await b(page, 'Save').click()
  await expect(page.locator('.r', { hasText: 'Should be' })).toContainText('$85.00')
  await check(page, '66-today')
  await b(page, '7 days').click()
  await check(page, '67-week')
})

test('stock: delivery, waste, running low, shopping list', async ({ page }) => {
  await setUp(page)
  await b(page, 'Menu').click()
  await b(page, 'Count Croissant').click()
  await page.getByLabel('Croissant In stock').fill('6')
  await page.keyboard.press('Enter')
  await b(page, 'Delivery or waste Croissant').click()
  await sheet(page).getByLabel('Supplier').fill('City Bakery')
  await sheet(page).getByLabel('Costs you').fill('1.20')
  await page.keyboard.press('Enter')
  await check(page, '70-delivery')
  await b(page, 'Waste').click()
  await page.getByLabel('How many').fill('3')
  await check(page, '71-waste')
  await b(page, 'Save, 3 left').click()
  await b(page, /^Running low/).click()
  await expect(page.locator('.it:not(.hd)')).toHaveCount(1)
  await check(page, '72-low')
  await b(page, 'Shopping list').click()
  await b(page, 'More Croissant').click()
  await expect(page.locator('.over')).toContainText('City Bakery')
  await expect(page.locator('.over')).toContainText('$13.20')
  await check(page, '73-list')
  await b(page, 'It all arrived').click()
  await expect(page.getByLabel('Croissant In stock')).toHaveValue('14')
  await b(page, 'Undo').click()
  await expect(page.getByLabel('Croissant In stock')).toHaveValue('3')
  await b(page, 'Delivery or waste Croissant').click()
  await expect(sheet(page)).toContainText('Thrown away, spoiled')
  await expect(sheet(page)).toContainText('$2.60') // 3.80 - 1.20
})
