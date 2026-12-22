import { DurableObject } from 'cloudflare:workers'
import type { Env } from './index'

const TEN = 10 * 60_000, HOUR = 6 * TEN
const six = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0')

const SHORT = ['code', 'tries', 'mail', 'pass'] // nothing in these is kept for long

// The one place that knows which code belongs to which shop. A code works once, for ten minutes.
// shortcut: one object for all shops, good for hundreds of requests a second; split it by the first digit beyond that
export class Desk extends DurableObject<Env> {
  sql = this.ctx.storage.sql
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    this.sql.exec('CREATE TABLE IF NOT EXISTS code (code TEXT PRIMARY KEY, shop TEXT, until INTEGER, email TEXT)')
    this.sql.exec('CREATE TABLE IF NOT EXISTS tries (who TEXT PRIMARY KEY, n INTEGER, until INTEGER)')
    this.sql.exec('CREATE TABLE IF NOT EXISTS mail (who TEXT PRIMARY KEY, code TEXT, lives INTEGER, until INTEGER)')
    this.sql.exec('CREATE TABLE IF NOT EXISTS pass (pass TEXT PRIMARY KEY, who TEXT, until INTEGER)')
    this.sql.exec('CREATE TABLE IF NOT EXISTS owner (who TEXT PRIMARY KEY, shop TEXT)') // who = scrambled email; the email itself is not kept
    this.sql.exec('CREATE INDEX IF NOT EXISTS by_shop ON owner (shop)')
  }

  // `email` = the code is for a till, and this is who is signed in there; kept only as long as the code
  async newCode(shop: string, email = '') {
    await this.sweep()
    this.sql.exec('DELETE FROM code WHERE shop = ?', shop)
    for (;;) {
      const code = six()
      if (this.sql.exec('INSERT OR IGNORE INTO code VALUES (?, ?, ?, ?)', code, shop, Date.now() + TEN, email).rowsWritten) return { code, ms: TEN }
    }
  }

  // The shop, undefined for a wrong code, null after too many wrong ones
  async take(code: string, who: string, most: number): Promise<{ shop: string; email: string } | undefined | null> {
    await this.sweep()
    if (this.count(who) >= most) return null
    const row = this.sql.exec<{ shop: string; email: string }>('DELETE FROM code WHERE code = ? RETURNING shop, email', code).toArray()[0]
    if (!row) this.add(who)
    return row
  }
  // What a code for a till opens: the same as signing in
  passFor(shop: string) {
    const who = this.sql.exec<{ who: string }>('SELECT who FROM owner WHERE shop = ?', shop).toArray()[0]?.who
    return who && this.pass(who)
  }
  private pass(who: string) {
    const pass = crypto.randomUUID()
    this.sql.exec('INSERT INTO pass VALUES (?, ?, ?)', pass, who, Date.now() + TEN)
    return pass
  }

  async allow(who: string, most: number) {
    await this.sweep()
    if (this.count(who) >= most) return false
    this.add(who)
    return true
  }

  // Five emails an hour to one address, five guesses each: guessing a code would take years
  async mailCode(who: string, ip: string, most: number): Promise<string | null> {
    await this.sweep()
    if (this.count(`mail ${who}`) >= 5 || this.count(ip) >= most) return null
    this.add(`mail ${who}`, HOUR)
    this.add(ip)
    const code = six()
    this.sql.exec('INSERT OR REPLACE INTO mail VALUES (?, ?, 5, ?)', who, code, Date.now() + TEN)
    return code
  }
  // Undefined for a wrong code, null after too many wrong ones. The pass opens the shop once, within ten minutes.
  async sign(who: string, code: string, ip: string, most: number): Promise<{ pass: string; shop?: string } | undefined | null> {
    await this.sweep()
    if (this.count(ip) >= most) return null
    const row = this.sql.exec<{ code: string; lives: number }>('UPDATE mail SET lives = lives - 1 WHERE who = ? RETURNING code, lives', who).toArray()[0]
    if (!row || row.lives < 0 || row.code !== code) { this.add(ip); return row && row.lives <= 0 ? null : undefined }
    this.sql.exec('DELETE FROM mail WHERE who = ?', who)
    return { pass: this.pass(who), shop: this.shopOf(who) }
  }
  async usePass(pass: string): Promise<{ who: string; shop?: string } | undefined> {
    await this.sweep()
    const row = this.sql.exec<{ who: string }>('DELETE FROM pass WHERE pass = ? RETURNING who', pass).toArray()[0]
    return row && { who: row.who, shop: this.shopOf(row.who) }
  }
  // One email, one shop. False when either already belongs to another.
  own(who: string, shop: string) {
    if (this.sql.exec('SELECT 1 FROM owner WHERE shop = ? AND who != ?', shop, who).toArray().length) return false
    this.sql.exec('INSERT OR IGNORE INTO owner VALUES (?, ?)', who, shop)
    return this.shopOf(who) === shop
  }
  disown(shop: string) { this.sql.exec('DELETE FROM owner WHERE shop = ?', shop) }
  private shopOf(who: string) { return this.sql.exec<{ shop: string }>('SELECT shop FROM owner WHERE who = ?', who).toArray()[0]?.shop }

  private count(who: string) { return this.sql.exec<{ n: number }>('SELECT n FROM tries WHERE who = ?', who).toArray()[0]?.n ?? 0 }
  private add(who: string, ms = TEN) { this.sql.exec('INSERT INTO tries VALUES (?, 1, ?) ON CONFLICT (who) DO UPDATE SET n = n + 1', who, Date.now() + ms) }
  // Internet addresses are not kept longer than they are needed
  private async sweep() {
    this.drop()
    if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(Date.now() + TEN + 1000)
  }
  private drop() { for (const t of SHORT) this.sql.exec(`DELETE FROM ${t} WHERE until <= ?`, Date.now()) }
  async alarm() {
    await this.ctx.storage.deleteAlarm()
    this.drop()
    if (this.sql.exec(SHORT.map((t) => `SELECT 1 FROM ${t}`).join(' UNION ALL ') + ' LIMIT 1').toArray().length) await this.ctx.storage.setAlarm(Date.now() + TEN)
  }
}
