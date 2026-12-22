import { DurableObject } from 'cloudflare:workers'
import { mend, PING, REMOVED, type Body, type Device, type FromRoom, type Mark, type Patch, type Row, type ToRoom } from '../shared/ticket'
import { MOST_ROW, MOST_ROWS, MOST_TEXT, TABLES, type About, type Got, type Sent } from '../shared/rows'
import type { Env } from './index'

const KEEP = 48 * 3600_000
const MOST = { devices: 10, tickets: 2000, message: 32_000, rows: 2_000_000 }
type Seat = { device: string; role: Device['role']; at: number }
type Saved = { id: string; seq: number; b: number; body: string; mark: string }

const hash = async (key: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)))].map((n) => n.toString(16).padStart(2, '0')).join('')
const text = (v: unknown, most: number): v is string => typeof v === 'string' && v.length <= most
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

function goodBody(s: unknown) {
  if (typeof s !== 'string') return false
  try {
    const b = JSON.parse(s) as Body
    return num(b.token) && num(b.at) && text(b.type, 20) && text(b.table ?? '', 200) && text(b.note ?? '', 5000) && Array.isArray(b.items)
      && b.items.every((i) => text(i.id, 64) && text(i.name, 500) && num(i.qty) && Array.isArray(i.picks) && i.picks.every((p) => text(p, 500)))
  } catch { return false }
}
const goodPatch = (p: Patch) => !!p && typeof p === 'object'
  && (p.done === undefined || (!!p.done && typeof p.done === 'object' && Object.entries(p.done).every(([k, v]) => text(k, 64) && typeof v === 'boolean')))
  && (!p.end || (num(p.end.at) && text(p.end.note ?? '', 5000) && Array.isArray(p.end.seen) && p.end.seen.every((i) => text(i, 64))))

// A row of the online copy as a till sends it
const goodRow = (r: Sent) => Array.isArray(r) && TABLES.includes(r[0]) && text(r[1], 200) && text(r[2], MOST_ROW) && num(r[3]) && (!r[2] || r[2] === 'null' || r[0] === 'shop' || (r[2][0] === '{' && r[2].endsWith('}')))

// One shop: its devices, the kitchen tickets of the last two days, and, once the owner signed in, the online copy.
// A kitchen screen never gets anything but tickets, and those have no prices, payments or names.
// shortcut: 10 GB for each shop, decades of sales for most; move old years out if one gets near
// shortcut: a shop that stops using it leaves its empty room behind; sweep those when there are thousands
export class Room extends DurableObject<Env> {
  sql = this.ctx.storage.sql
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    this.sql.exec('CREATE TABLE IF NOT EXISTS device (id TEXT PRIMARY KEY, hash TEXT UNIQUE, role TEXT, have INTEGER, made INTEGER)')
    this.sql.exec('CREATE TABLE IF NOT EXISTS ticket (id TEXT PRIMARY KEY, seq INTEGER, b INTEGER, body TEXT, mark TEXT, made INTEGER)') // body '' = dropped
    this.sql.exec('CREATE INDEX IF NOT EXISTS by_seq ON ticket (seq)')
    this.sql.exec('CREATE TABLE IF NOT EXISTS count (id INTEGER PRIMARY KEY CHECK (id = 1), seq INTEGER)')
    this.sql.exec('CREATE TABLE IF NOT EXISTS share (device TEXT PRIMARY KEY, name TEXT)') // the tills that are signed in
    this.sql.exec('CREATE TABLE IF NOT EXISTS data (t TEXT, k TEXT, seq INTEGER, at INTEGER, device TEXT, body TEXT, PRIMARY KEY (t, k)) WITHOUT ROWID')
    this.sql.exec('CREATE UNIQUE INDEX IF NOT EXISTS data_seq ON data (seq)')
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')) // answered without waking up
  }

  async open(key: string) { this.add(await hash(key), 'till') }
  async join(key: string) {
    const h = await hash(key)
    if (this.devices().length >= MOST.devices) return false
    this.add(h, 'kitchen')
    this.tell()
    return true
  }

  // ---- the online copy

  async about(): Promise<About> {
    const count = (t: string) => this.sql.exec<{ n: number }>("SELECT count(*) AS n FROM data WHERE t = ? AND body != ''", t).one().n
    const name = this.sql.exec<{ body: string }>("SELECT body FROM data WHERE t = 'shop' AND k = '\"name\"'").toArray()[0]?.body
    const last = this.sql.exec<{ at: number | null }>("SELECT max(CASE WHEN body != '' THEN json_extract(body, '$.paidAt') END) AS at FROM data WHERE t = 'orders'").one().at
    return { name: name ? JSON.parse(name) : '', orders: count('orders'), items: count('items'), last: last ?? undefined, tills: this.tills() }
  }
  // `as` = the till this device takes the place of; the old one is out from that moment
  async enter(key: string, as?: string) {
    const h = await hash(key), was = as ? this.tills().find((d) => d.id === as) : undefined
    if (as && !was) return
    if (!was && this.devices().length >= MOST.devices) return
    if (was) this.out(was.id)
    const id = this.add(h, 'till'), name = this.name(id, was?.name)
    this.tell()
    return { device: id, name, orders: (await this.about()).orders }
  }
  async share(key: string) { const d = (await this.who(key))!; return { device: d.id, name: this.name(d.id), orders: 0 } }
  async signOut(key: string) {
    const d = await this.who(key)
    if (d?.role !== 'till') return false
    this.sql.exec('DELETE FROM share WHERE device = ?', d.id)
    this.tell()
    return true
  }
  async wipe(key: string) {
    const d = await this.who(key)
    if (!d || !this.shares(d.id)) return false
    this.sql.exec('DELETE FROM data')
    for (const x of this.tills()) if (x.id !== d.id) this.out(x.id)
    this.sql.exec('DELETE FROM share')
    this.tell()
    return true
  }
  private tills() { return this.sql.exec<{ id: string; name: string }>('SELECT device AS id, name FROM share ORDER BY name').toArray() }
  private shares(id: string) { return this.tills().some((d) => d.id === id) }
  private name(id: string, name?: string) {
    const all = this.tills(), mine = all.find((d) => d.id === id)
    if (mine) return mine.name
    name ??= [...'ABCDEFGHJK'].find((l) => !all.some((d) => d.name === l))!
    this.sql.exec('INSERT INTO share VALUES (?, ?)', id, name)
    return name
  }
  private out(id: string) {
    for (const t of ['share WHERE device', 'device WHERE id']) this.sql.exec(`DELETE FROM ${t} = ?`, id)
    for (const ws of this.ctx.getWebSockets(id)) ws.close(REMOVED, 'removed')
  }
  private top() { return this.sql.exec<{ seq: number | null }>('SELECT max(seq) AS seq FROM data').one().seq ?? 0 }

  // The last change wins, by the time it was made: one from yesterday that arrives today does not undo today's
  private take(ws: WebSocket, n: number, rows: Sent[]) {
    const { device } = seat(ws), not: Got[] = [], fresh: Got[] = []
    let seq = this.top()
    for (const [t, k, body, at] of rows) {
      const now = this.sql.exec<{ at: number; device: string; body: string }>('SELECT at, device, body FROM data WHERE t = ? AND k = ?', t, k).toArray()[0]
      if (now && now.device !== device && now.at > at) { not.push([t, k, now.body]); continue }
      if (now?.body === body) continue // sent again after an answer got lost
      this.sql.exec('INSERT OR REPLACE INTO data VALUES (?, ?, ?, ?, ?, ?)', t, k, ++seq, Math.min(at, Date.now()), device, body)
      fresh.push([t, k, body])
    }
    if (fresh.length) for (const other of this.ctx.getWebSockets()) if (other !== ws && this.shares(seat(other).device)) send(other, { t: 'rows', rows: fresh, seq })
    send(ws, { t: 'took', n, seq, not })
  }
  private page(ws: WebSocket, since: number) {
    const rows: Got[] = []
    let seq = since, size = 0, more = false
    for (const r of this.sql.exec<{ t: string; k: string; body: string; seq: number }>('SELECT t, k, body, seq FROM data WHERE seq > ? ORDER BY seq LIMIT ?', since, MOST_ROWS * 5 + 1)) {
      if (rows.length === MOST_ROWS * 5 || size > MOST_TEXT) { more = true; break }
      rows.push([r.t, r.k, r.body])
      size += r.body.length
      seq = r.seq
    }
    send(ws, { t: 'rows', rows, seq, page: true, more })
  }

  async isTill(key: string) { return (await this.who(key))?.role === 'till' }
  async remove(key: string, id: string) {
    if (!await this.isTill(key)) return
    this.sql.exec("DELETE FROM device WHERE id = ? AND role = 'kitchen'", id)
    for (const ws of this.ctx.getWebSockets(id)) if (seat(ws).role === 'kitchen') ws.close(REMOVED, 'removed')
    if (!this.hasKitchen()) this.sql.exec('DELETE FROM ticket')
    this.tell()
    return this.list()
  }

  async fetch(request: Request) {
    const key = request.headers.get('sec-websocket-protocol')?.split(',')[1]?.trim() ?? '' // the only header a browser lets a page set here
    const d = await this.who(key), { 0: mine, 1: ws } = new WebSocketPair()
    const answer = new Response(null, { status: 101, webSocket: mine, headers: { 'sec-websocket-protocol': 'pos' } })
    if (!d) {
      ws.accept()
      ws.close(REMOVED, 'removed')
      return answer
    }
    for (const old of this.ctx.getWebSockets(d.id)) old.close(4000, 'replaced')
    this.ctx.acceptWebSocket(ws, [d.id])
    ws.serializeAttachment({ device: d.id, role: d.role, at: Date.now() } satisfies Seat)
    const since = Number(new URL(request.url).searchParams.get('since')) || 0
    for (const r of this.sql.exec<Saved>('SELECT id, seq, b, body, mark FROM ticket WHERE seq > ? ORDER BY seq', since)) send(ws, out(r))
    this.tell()
    send(ws, { t: 'ready' })
    return answer
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    if (typeof raw !== 'string' || raw.length > (seat(ws).role === 'till' ? MOST.rows : MOST.message)) return ws.close(1009, 'too big')
    let m: ToRoom
    try { m = JSON.parse(raw) } catch { return ws.close(1003, 'not json') }
    const { device, role } = seat(ws)
    if (!this.devices().some((d) => d.id === device)) return ws.close(REMOVED, 'removed')
    if (m.t === 'check') return this.tell()
    if (m.t === 'have') {
      if (num(m.seq)) this.sql.exec('UPDATE device SET have = max(have, ?) WHERE id = ?', m.seq, device)
      return this.tell()
    }
    if (m.t === 'rows' || m.t === 'pull') {
      if (!this.shares(device)) return
      if (m.t === 'pull') return num(m.since) ? this.page(ws, m.since) : undefined
      if (!num(m.n) || !Array.isArray(m.rows) || m.rows.length > MOST_ROWS || !m.rows.every(goodRow)) return ws.close(1003, 'bad rows')
      return this.take(ws, m.n, m.rows)
    }
    if (raw.length > MOST.message || !text(m.id, 64)) return
    const now = this.get(m.id)
    if (m.t === 'mark') {
      if (!now?.body) return send(ws, { t: 'gone', id: m.id })
      if (!goodPatch(m.patch) || !num(m.n)) return
      const mark = JSON.stringify(mend(JSON.parse(now.mark), m.patch))
      if (mark.length > MOST.message) return
      this.sql.exec('UPDATE ticket SET mark = ?, seq = ? WHERE id = ?', mark, this.next(), m.id)
      return this.spread(m.id, ws, m.n)
    }
    if (role !== 'till') return
    if (m.t === 'drop') {
      if (now?.body) this.sql.exec("UPDATE ticket SET body = '', mark = '{\"done\":{}}', seq = ? WHERE id = ?", this.next(), m.id)
      else send(ws, { t: 'gone', id: m.id })
      return now?.body ? this.spread(m.id) : undefined
    }
    if (m.t !== 'put' || !goodBody(m.body)) return
    if (!this.hasKitchen()) return send(ws, { t: 'gone', id: m.id })
    if (now?.body === m.body) return send(ws, out(now))
    const seq = this.next()
    this.sql.exec(`INSERT INTO ticket VALUES (?, ?, ?, ?, '{"done":{}}', ?) ON CONFLICT (id) DO UPDATE SET seq = excluded.seq, b = excluded.b, body = excluded.body`, m.id, seq, seq, m.body, Date.now())
    this.sql.exec('DELETE FROM ticket WHERE id IN (SELECT id FROM ticket ORDER BY made DESC LIMIT -1 OFFSET ?)', MOST.tickets)
    this.spread(m.id)
    if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(Date.now() + KEEP)
  }

  webSocketClose(ws: WebSocket) { this.tell(ws) }
  webSocketError(ws: WebSocket) { this.tell(ws) }

  async alarm() {
    this.sql.exec('DELETE FROM ticket WHERE made <= ?', Date.now() - KEEP)
    const first = this.sql.exec<{ made: number | null }>('SELECT min(made) AS made FROM ticket').one().made
    if (first !== null) await this.ctx.storage.setAlarm(first + KEEP)
  }

  private add(h: string, role: Device['role']) { const id = crypto.randomUUID(); this.sql.exec('INSERT INTO device VALUES (?, ?, ?, 0, ?)', id, h, role, Date.now()); return id }
  private devices() { return this.sql.exec<{ id: string; role: Device['role']; have: number }>('SELECT id, role, have FROM device ORDER BY made').toArray() }
  private hasKitchen() { return this.devices().some((d) => d.role === 'kitchen') }
  private async who(key: string) { return this.sql.exec<{ id: string; role: Device['role'] }>('SELECT id, role FROM device WHERE hash = ?', await hash(key)).toArray()[0] }
  private get(id: string) { return this.sql.exec<Saved>('SELECT id, seq, b, body, mark FROM ticket WHERE id = ?', id).toArray()[0] as Saved | undefined }
  private next() { return this.sql.exec<{ seq: number }>('INSERT INTO count VALUES (1, 1) ON CONFLICT (id) DO UPDATE SET seq = seq + 1 RETURNING seq').one().seq }

  private spread(id: string, by?: WebSocket, n?: number) {
    const m = out(this.get(id)!)
    for (const ws of this.ctx.getWebSockets()) send(ws, ws === by && m.t === 'row' ? { ...m, n } : m)
  }
  // A device that lost its Wi-Fi does not say goodbye: it counts as gone when its pings stop
  private list(left?: WebSocket): Device[] {
    const live = this.ctx.getWebSockets().filter((ws) => ws !== left && ws.readyState === WebSocket.OPEN)
      .filter((ws) => Math.max(seat(ws).at, this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0) > Date.now() - PING * 2.25)
      .map((ws) => seat(ws).device)
    return this.devices().map((d) => ({ ...d, on: live.includes(d.id) }))
  }
  private tell(left?: WebSocket) {
    const list = this.list(left)
    for (const ws of this.ctx.getWebSockets()) if (ws !== left) send(ws, { t: 'devices', list })
  }
}

const seat = (ws: WebSocket) => ws.deserializeAttachment() as Seat
const send = (ws: WebSocket, m: FromRoom) => { try { ws.send(JSON.stringify(m)) } catch { /* closed meanwhile; it catches up when it is back */ } }
const out = (r: Saved): Row | { t: 'gone'; id: string; seq: number } => (r.body ? { t: 'row', id: r.id, seq: r.seq, b: r.b, body: r.body, mark: JSON.parse(r.mark) as Mark } : { t: 'gone', id: r.id, seq: r.seq })
