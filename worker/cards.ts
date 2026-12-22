import { LEAST_CARD, type Address, type CardsInfo, type CardState } from '../shared/cards'
import { fault } from './fault'
import type { Env } from './index'

class StripeError extends Error { constructor(public status: number, public code: string, public type: string) { super(`stripe ${status} ${code || type}`) } }
type Say = { status: number; body: unknown }
const say = (body: unknown, status = 200): Say => ({ status, body })
const no = (status: number) => say({ error: status }, status)
const text = (v: unknown, most = 200) => (typeof v === 'string' && v.length <= most ? v.trim() : '')
const cents = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0 && (v as number) <= 99_999_999
const isReader = (v: string) => /^tmr_\w+$/.test(v)

type Row = { id: string; ord: string; amount: number; tip: number; reader: string; pi: string; end: string } // end = the last word, as JSON; '' while there is none
type Intent = { id: string; status: string; amount_received: number; latest_charge?: { payment_method_details?: { card_present?: { brand?: string; last4?: string; receipt?: { application_preferred_name?: string; dedicated_file_name?: string } } } } }
type Terminal = { id: string; label: string; status: string; metadata?: { till?: string }; action?: { type: string; status: string; failure_code?: string; process_payment_intent?: { payment_intent: string } } | null }

// Card payments of one shop, on a Stripe account of its own. The money never passes us, and no card number does either.
// One payment object at Stripe for each sale, tried again after a decline: that is what keeps a card from being charged twice.
export class Cards {
  constructor(private sql: SqlStorage, private env: Env, private room: string) {
    sql.exec('CREATE TABLE IF NOT EXISTS stripe (id INTEGER PRIMARY KEY CHECK (id = 1), account TEXT, place TEXT)')
    sql.exec('CREATE TABLE IF NOT EXISTS charge (id TEXT PRIMARY KEY, ord TEXT, amount INTEGER, tip INTEGER, reader TEXT, pi TEXT, end TEXT)')
    sql.exec("CREATE INDEX IF NOT EXISTS charge_open ON charge (ord) WHERE end = ''")
    sql.exec('CREATE TABLE IF NOT EXISTS back (id TEXT PRIMARY KEY, charge TEXT, amount INTEGER, state TEXT, n INTEGER)') // state = asked, done or refused; n = how often it was refused
  }

  async run(act: string, b: Record<string, unknown>, origin: string): Promise<Say> {
    if (!this.env.STRIPE_KEY) return no(503)
    const id = text(b.id), acc = this.account()
    try {
      if (act === 'start') return say({ url: await this.start(origin) })
      if (act === 'info') return say(await this.info())
      if (!acc) return no(404)
      if (act === 'add') return await this.add(b)
      if (act === 'edit' || act === 'drop') {
        if (!isReader(id)) return no(400)
        await this.call(act === 'drop' ? 'DELETE' : 'POST', `terminal/readers/${id}`, act === 'drop' ? {} : { label: text(b.name, 60), metadata: { till: text(b.till, 1) } })
        return say(await this.info())
      }
      if (!id) return no(400)
      if (act === 'charge') return await this.charge(id, b)
      if (act === 'look') return say(await this.look(id))
      if (act === 'cancel') return say(await this.cancel(id))
      if (act === 'refund') return await this.refund(id, text(b.charge), b.amount)
      return no(404)
    } catch (e) {
      if (!(e instanceof StripeError)) { await fault(this.env, e, this.room); return no(502) } // not reached, or no answer: nobody knows
      // A card that is declined or a reader that is off is part of the day; Stripe being down, or not understanding us, is not
      if (e.status >= 500 || [401, 403, 429].includes(e.status) || (e.type === 'invalid_request_error' && (!e.code || e.code.startsWith('parameter_')))) await fault(this.env, e, this.room)
      else console.warn(e.message)
      return say({ error: e.status, code: e.code }, e.status >= 500 || e.status === 429 || e.status === 401 ? 502 : 422)
    }
  }

  private account() { return this.sql.exec<{ account: string; place: string }>('SELECT account, place FROM stripe').toArray()[0] }
  private get(id: string) { return this.sql.exec<Row>('SELECT * FROM charge WHERE id = ?', id).toArray()[0] as Row | undefined }

  // `once` = the same key gives the same answer again instead of doing it twice
  private async call<T>(method: string, path: string, data: object = {}, once?: string, own = true): Promise<T> {
    const form = new URLSearchParams()
    const put = (key: string, v: unknown): void => {
      if (Array.isArray(v)) v.forEach((x) => put(`${key}[]`, x))
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) put(key ? `${key}[${k}]` : k, x)
      else if (v !== undefined) form.append(key, String(v))
    }
    put('', data)
    const get = method === 'GET', acc = own && this.account()?.account
    const r = await fetch(`${this.env.STRIPE_URL || 'https://api.stripe.com'}/v1/${path}${get && form.size ? `?${form}` : ''}`, {
      method, body: get ? undefined : form, signal: AbortSignal.timeout(20_000),
      headers: { authorization: `Bearer ${this.env.STRIPE_KEY}`, 'stripe-version': '2026-12-16.endive', ...(acc && { 'stripe-account': acc }), ...(once && { 'idempotency-key': `${this.room} ${once}` }) },
    })
    const body = await r.json() as T & { error?: { code?: string; type?: string } }
    if (!r.ok) throw new StripeError(r.status, body.error?.code ?? '', body.error?.type ?? '')
    return body
  }

  // ---- the shop's account and its readers

  private async start(origin: string) {
    if (!this.account()) {
      const { id } = await this.call<{ id: string }>('POST', 'accounts', { country: 'US', controller: { fees: { payer: 'account' }, losses: { payments: 'stripe' }, requirement_collection: 'stripe', stripe_dashboard: { type: 'full' } }, capabilities: { card_payments: { requested: true }, transfers: { requested: true } } }, 'account', false)
      this.sql.exec("INSERT OR IGNORE INTO stripe VALUES (1, ?, '')", id)
    }
    const back = `${origin}/?stripe`
    return (await this.call<{ url: string }>('POST', 'account_links', { account: this.account().account, type: 'account_onboarding', return_url: back, refresh_url: back }, undefined, false)).url
  }
  private async info(): Promise<CardsInfo> {
    const acc = this.account()
    if (!acc) return { account: 'none', readers: [] }
    const { charges_enabled } = await this.call<{ charges_enabled: boolean }>('GET', `accounts/${acc.account}`, {}, undefined, false)
    const { data } = acc.place ? await this.call<{ data: Terminal[] }>('GET', 'terminal/readers', { limit: 100 }) : { data: [] }
    return { account: charges_enabled ? 'ready' : 'more', readers: data.map((r) => ({ id: r.id, name: r.label, till: r.metadata?.till || undefined, on: r.status === 'online' })) }
  }
  // A reader stands at an address, and takes its tip choices from there: the same as on the till, see tipChoices
  // shortcut: the address stays as it was with the first reader; ask again when a shop moves
  private async add(b: Record<string, unknown>) {
    const a = b.address as Address | undefined, code = text(b.code, 60), name = text(b.name, 60)
    if (!code || !name) return no(400)
    if (!this.account().place) {
      if (!a || ![a.line1, a.city, a.state, a.postal_code].every((x) => text(x))) return no(400)
      const { line1, city, state, postal_code } = a
      const tips = await this.call<{ id: string }>('POST', 'terminal/configurations', { tipping: { usd: { percentages: [15, 18, 20], fixed_amounts: [100, 200, 300], smart_tip_threshold: 1000 } } }, 'tips')
      const place = await this.call<{ id: string }>('POST', 'terminal/locations', { display_name: text(b.shop, 100) || 'Shop', address: { line1, city, state, postal_code, country: 'US' }, configuration_overrides: tips.id }, `place ${line1} ${postal_code}`)
      this.sql.exec('UPDATE stripe SET place = ?', place.id)
    }
    await this.call('POST', 'terminal/readers', { registration_code: code, label: name, location: this.account().place, metadata: { till: text(b.till, 1) } })
    return say(await this.info())
  }

  // ---- one payment

  // The first time and every time after a decline, always with the same id
  private async charge(id: string, b: Record<string, unknown>): Promise<Say> {
    const ord = text(b.order), reader = text(b.reader), was = this.get(id)
    if (!ord || !isReader(reader) || !cents(b.amount) || b.amount < LEAST_CARD || !cents(b.tip)) return no(400)
    if (was && !was.end && (was.amount !== b.amount || was.ord !== ord)) return no(400)
    if (was?.pi || was?.end) { const now = await this.look(id); if (['done', 'cancelled', 'wait', 'check'].includes(now.state)) return say(now) }
    // Another till, or another try, may be charging a card for this order right now
    if (!was && this.sql.exec("SELECT id FROM charge WHERE ord = ? AND end = ''", ord).toArray().length) return no(409)
    if (!was) this.sql.exec("INSERT INTO charge VALUES (?, ?, ?, ?, ?, '', '')", id, ord, b.amount, b.tip, reader)
    else this.sql.exec('UPDATE charge SET reader = ? WHERE id = ?', reader, id)
    if (!this.get(id)!.pi) {
      const { id: pi } = await this.call<Intent>('POST', 'payment_intents', { amount: b.amount, currency: 'usd', allowed_payment_method_types: ['card_present'], capture_method: 'automatic', metadata: { order: ord } }, `pay ${id}`)
      this.sql.exec('UPDATE charge SET pi = ? WHERE id = ?', pi, id)
    }
    const row = this.get(id)!
    if (row.end) { await this.call('POST', `payment_intents/${row.pi}/cancel`); return say(JSON.parse(row.end)) } // cancelled while Stripe was making it
    const ask = () => this.call('POST', `terminal/readers/${reader}/process_payment_intent`, { payment_intent: row.pi, process_config: { enable_customer_cancellation: true, ...(row.tip ? { tipping: { amount_eligible: row.tip } } : { skip_tipping: true }) } })
    try { await ask() } catch (e) {
      const code = e instanceof StripeError ? e.code : ''
      if (code === 'terminal_reader_busy') return say({ state: 'busy' })
      if (code === 'terminal_reader_offline') return say({ state: 'off' })
      if (code !== 'terminal_reader_timeout' && code !== 'intent_invalid_state') throw e
      const now = await this.look(id) // after a timeout the reader may still have got it
      return say(now.state === 'stopped' ? { state: 'off' } : now)
    }
    return say(await this.look(id))
  }

  private async look(id: string): Promise<CardState> {
    const row = this.get(id)
    if (row?.end) return JSON.parse(row.end)
    if (!row?.pi) return { state: 'stopped' }
    // The reader first: whatever it says, a payment that went through after that still counts
    const action = await this.action(row)
    const pi = await this.call<Intent>('GET', `payment_intents/${row.pi}`, { expand: ['latest_charge'] })
    if (pi.status === 'succeeded') {
      const card = pi.latest_charge?.payment_method_details?.card_present
      return this.end(id, { state: 'done', amount: pi.amount_received, brand: card?.brand ?? '', last4: card?.last4 ?? '', app: card?.receipt?.application_preferred_name, aid: card?.receipt?.dedicated_file_name })
    }
    if (pi.status === 'canceled') return this.end(id, { state: 'cancelled' })
    if (pi.status !== 'requires_payment_method' || action?.status === 'succeeded') return { state: 'check' }
    if (action?.status === 'in_progress') return { state: 'wait' }
    if (action?.status !== 'failed' || action.failure_code === 'customer_canceled') return { state: 'stopped' }
    return { state: action.failure_code === 'connection_error' ? 'off' : 'declined' }
  }
  // Says 'cancelled' only once Stripe can no longer charge it
  private async cancel(id: string): Promise<CardState> {
    const row = this.get(id)
    if (row?.end) return JSON.parse(row.end)
    if (!row) this.sql.exec("INSERT INTO charge VALUES (?, '', 0, 0, '', '', '')", id) // still on its way here: it comes too late
    if (!row?.pi) return this.end(id, { state: 'cancelled' })
    if ((await this.action(row))?.status === 'in_progress') {
      try { await this.call('POST', `terminal/readers/${row.reader}/cancel_action`) } catch (e) {
        if (!(e instanceof StripeError)) throw e
        if (e.code === 'terminal_reader_busy') { const now = await this.look(id); return now.state === 'wait' ? { state: 'check' } : now } // the card is in
      }
    }
    try { await this.call('POST', `payment_intents/${row.pi}/cancel`) } catch (e) {
      if (!(e instanceof StripeError) || e.status >= 500) throw e
      const now = await this.look(id)
      return now.state === 'done' || now.state === 'cancelled' ? now : { state: 'check' }
    }
    return this.end(id, { state: 'cancelled' })
  }
  // What the reader is doing for this payment; undefined when it is off the list, or busy with another
  private async action(row: Row) {
    try {
      const { action } = await this.call<Terminal>('GET', `terminal/readers/${row.reader}`)
      return action?.process_payment_intent?.payment_intent === row.pi ? action : undefined
    } catch (e) { if (e instanceof StripeError && e.status === 404) return; throw e }
  }
  private end(id: string, s: CardState) {
    this.sql.exec("UPDATE charge SET end = ? WHERE id = ? AND end = ''", JSON.stringify(s), id)
    return JSON.parse(this.get(id)!.end) as CardState
  }

  // Asked again with the same id it is still one refund. 409 = that id already gave back another amount.
  private async refund(id: string, charge: string, amount: unknown): Promise<Say> {
    const row = this.get(charge), was = this.sql.exec<{ charge: string; amount: number; state: string; n: number }>('SELECT * FROM back WHERE id = ?', id).toArray()[0], n = was?.n ?? 0
    if (!row?.pi || !cents(amount) || !amount) return no(400)
    if (was && was.state !== 'refused' && (was.amount !== amount || was.charge !== charge)) return say({ error: 409, amount: was.amount }, 409)
    if (was?.state === 'done') return say({})
    this.sql.exec("INSERT OR REPLACE INTO back VALUES (?, ?, ?, 'asked', ?)", id, charge, amount, n)
    try {
      const r = await this.call<{ status: string }>('POST', 'refunds', { payment_intent: row.pi, amount }, `back ${id} ${n}`)
      if (r.status === 'failed' || r.status === 'canceled') throw new StripeError(400, 'refund_failed', '')
    } catch (e) {
      if (e instanceof StripeError && e.status < 500 && e.status !== 429) this.sql.exec("UPDATE back SET state = 'refused', n = ? WHERE id = ?", n + 1, id) // a clear no: Stripe would repeat it for the same key
      throw e
    }
    this.sql.exec("UPDATE back SET state = 'done' WHERE id = ?", id)
    return say({})
  }
}
