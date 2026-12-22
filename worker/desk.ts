import { DurableObject } from 'cloudflare:workers'
import type { Env } from './index'

const TEN = 10 * 60_000

// The one place that knows which code belongs to which shop. A code works once, for ten minutes.
// shortcut: one object for all shops, good for hundreds of requests a second; split it by the first digit beyond that
export class Desk extends DurableObject<Env> {
  sql = this.ctx.storage.sql
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    this.sql.exec('CREATE TABLE IF NOT EXISTS code (code TEXT PRIMARY KEY, shop TEXT, until INTEGER)')
    this.sql.exec('CREATE TABLE IF NOT EXISTS tries (who TEXT PRIMARY KEY, n INTEGER, until INTEGER)')
  }

  async newCode(shop: string) {
    await this.sweep()
    this.sql.exec('DELETE FROM code WHERE shop = ?', shop)
    for (;;) {
      const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0')
      if (this.sql.exec('INSERT OR IGNORE INTO code VALUES (?, ?, ?)', code, shop, Date.now() + TEN).rowsWritten) return { code, ms: TEN }
    }
  }

  // The shop, undefined for a wrong code, null after too many wrong ones
  async take(code: string, who: string, most: number): Promise<string | undefined | null> {
    await this.sweep()
    if (this.count(who) >= most) return null
    const row = this.sql.exec<{ shop: string }>('DELETE FROM code WHERE code = ? RETURNING shop', code).toArray()[0]
    if (!row) this.add(who)
    return row?.shop
  }

  async allow(who: string, most: number) {
    await this.sweep()
    if (this.count(who) >= most) return false
    this.add(who)
    return true
  }

  private count(who: string) { return this.sql.exec<{ n: number }>('SELECT n FROM tries WHERE who = ?', who).toArray()[0]?.n ?? 0 }
  private add(who: string) { this.sql.exec('INSERT INTO tries VALUES (?, 1, ?) ON CONFLICT (who) DO UPDATE SET n = n + 1', who, Date.now() + TEN) }
  // Internet addresses are not kept longer than they are needed
  private async sweep() {
    for (const t of ['code', 'tries']) this.sql.exec(`DELETE FROM ${t} WHERE until <= ?`, Date.now())
    if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(Date.now() + TEN + 1000)
  }
  async alarm() {
    await this.ctx.storage.deleteAlarm()
    for (const t of ['code', 'tries']) this.sql.exec(`DELETE FROM ${t} WHERE until <= ?`, Date.now())
    if (this.sql.exec('SELECT 1 FROM code UNION ALL SELECT 1 FROM tries LIMIT 1').toArray().length) await this.ctx.storage.setAlarm(Date.now() + TEN)
  }
}
