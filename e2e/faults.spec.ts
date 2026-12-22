import { expect, test } from '@playwright/test'
import { b, check, setUp, sell } from './helpers'

test('faults: what breaks is told once, waits without internet, and says nothing about the shop', async ({ page, context }) => {
  await setUp(page)
  await sell(page)
  const sent: string[] = []
  page.on('request', (r) => { if (r.url().endsWith('/api/fault')) sent.push(r.postData()!) })
  const breaks = (what: string) => page.evaluate((what) => { setTimeout(() => { throw new Error(what) }) }, what)
  await context.setOffline(true)
  const id = crypto.randomUUID().replace(/[\d-]/g, '')
  await breaks(`${id} "Corner Café" 12.50`)
  await breaks(`${id} "Corner Café" 12.50`)
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('faults') ?? '[]').length)).toBe(1)
  expect(sent).toEqual([])
  const answer = page.waitForResponse('**/api/fault')
  await context.setOffline(false)
  expect((await answer).status()).toBe(200)
  await expect.poll(() => page.evaluate(() => localStorage.getItem('faults'))).toBe('[]')
  expect(sent).toHaveLength(1)
  expect(Object.keys(JSON.parse(sent[0])).sort()).toEqual(['at', 'device', 'shop', 'text', 'version'])
  expect(sent[0]).toContain(id)
  expect(sent[0]).not.toMatch(/Corner|12\.50|Cappuccino/)
})

test('faults: when nothing can be read there is a way to reload', async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('fine')) IDBFactory.prototype.open = () => { throw new Error('broken disk') } })
  const told: string[] = []
  page.on('request', (r) => { if (r.url().endsWith('/api/fault')) told.push(r.postData()!) })
  await page.goto('/')
  await expect(page.getByRole('heading')).toHaveText('Something went wrong')
  await expect.poll(() => told.join()).toContain('broken disk')
  await check(page, '110-broken')
  await page.evaluate(() => sessionStorage.setItem('fine', '1'))
  await b(page, 'Reload').click()
  await expect(page.getByRole('heading', { name: 'Something went wrong' })).toHaveCount(0)
  await expect(page.getByRole('button').first()).toBeVisible()
})
