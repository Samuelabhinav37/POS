import { expect, test, type Browser, type Page } from '@playwright/test'

// Every control on the top layer: on screen, not covered, not cut off, not overlapping, big enough to tap
export async function check(page: Page, name: string) {
  await page.waitForTimeout(80) // live queries and the grid measure settle
  await page.screenshot({ path: `test-results/shots/${test.info().project.name}-${name}.png` })
  const problems = await page.evaluate((width) => {
    const out: string[] = [...((window as unknown as { blocked?: string[] }).blocked ?? [])]
    if (innerWidth !== width) out.push(`page is ${innerWidth}px wide on a ${width}px screen`)
    const layer = ['.sheet', '.pop', '.over .screen', '.setup', '.lock', '.kitchen', '.mid-screen', '.app'].map((s) => document.querySelector<HTMLElement>(s)).find(Boolean)!
    const label = (e: Element) => (e.getAttribute('aria-label') || e.textContent || e.className).slice(0, 30)
    if (document.documentElement.scrollWidth > innerWidth) out.push('page scrolls sideways')
    const scroller = (e: Element) => { for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflow)) return p }
    const seen = [...layer.querySelectorAll<HTMLElement>('button, input, select')].filter((e) => {
      const r = e.getBoundingClientRect()
      if (!r.width || getComputedStyle(e).visibility === 'hidden' || e.classList.contains('slot')) return false
      const s = scroller(e)?.getBoundingClientRect()
      return !s || (r.top >= s.top - 1 && r.bottom <= s.bottom + 1 && r.left >= s.left && r.right <= s.right) // scrolled away is fine
    })
    const box = seen.map((e) => e.getBoundingClientRect())
    seen.forEach((e, i) => {
      const r = box[i]
      if (r.left < -0.5 || r.right > innerWidth + 0.5 || r.top < -0.5 || r.bottom > innerHeight + 0.5) out.push(`off screen: ${label(e)}`)
      if (r.height < 44 && !e.classList.contains('sw') && !e.closest('.field, .search') && !e.dataset.kind) out.push(`too small (${Math.round(r.height)}px): ${label(e)}`)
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

export const b = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })

export async function setUp(page: Page, kind = 'Café', tax = '8.875', look = false) {
  await page.addInitScript(() => { const w = window as unknown as { blocked: string[] }; w.blocked = []; addEventListener('securitypolicyviolation', (e) => w.blocked.push(`blocked by public/_headers: ${e.violatedDirective} ${e.blockedURI}`)) })
  const page1 = await page.goto('/')
  expect(page1!.headers()['content-security-policy']).toContain("frame-ancestors 'none'")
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
export const small = () => test.info().project.use.viewport!.width < 1080
// Tap an item and take the usual choices
export async function tap(page: Page, name: RegExp) {
  await b(page, name).click()
  await page.locator('.sheet').getByRole('button', { name: /^Add/ }).click()
}
export async function settings(page: Page) {
  if (!phone()) await b(page, /Corner Café$/).click()
  else await b(page, 'Settings').click()
}
// Opens one part of Settings, from wherever Settings is
export async function part(page: Page, name: string) {
  if (phone() && await page.locator('.pane').count()) await b(page, 'Back').click()
  await page.locator('.set-list').getByRole('button', { name, exact: true }).click()
}
export const phone = () => test.info().project.use.viewport!.width < 760
export const pay = (page: Page, how: 'Cash' | 'QR') => page.locator(small() ? '.cartbar' : '.side-order').getByRole('button', { name: new RegExp(`^${how}`) })
export const sold = (page: Page) => page.locator(small() ? '.cartbar' : '.paid')
export const sheet = (page: Page) => page.locator('.sheet')

// ---- more devices, and signing in

const errors: string[] = []
export const watch = (p: Page) => p.on('pageerror', (e) => errors.push(e.message))
export const noErrors = () => expect(errors.splice(0)).toEqual([])
export async function device(browser: Browser) {
  const { viewport, hasTouch, isMobile } = test.info().project.use
  const p = await (await browser.newContext({ viewport, hasTouch, isMobile, baseURL: test.info().project.use.baseURL })).newPage()
  watch(p)
  await p.goto('/')
  return p
}
export const mail = () => `owner-${crypto.randomUUID()}@example.com`
export const nav = (page: Page, name: string) => page.getByRole('navigation').getByRole('button', { name, exact: true }).click()
export const sell = async (page: Page) => { await tap(page, /^Cappuccino/); await pay(page, 'QR').click(); await b(page, 'Got it').click(); await expect(sold(page)).toBeVisible() }
export const backup = async (page: Page) => { if (phone()) await nav(page, 'Menu'); await settings(page); await part(page, 'Backup') }
export const typeCode = async (page: Page) => page.getByLabel('6-digit code').fill((await page.locator('[data-code]').getAttribute('data-code'))!)
export const signIn = async (page: Page, email: string) => {
  await sheet(page).getByLabel('Your email').fill(email)
  await b(page, 'Email me a code').click()
  await typeCode(page)
}
export const turnOn = async (page: Page, email: string) => {
  await backup(page)
  await b(page, 'Turn on online backup').click()
  await signIn(page, email)
  await expect(page.locator('.pane')).toContainText('Up to date')
}
