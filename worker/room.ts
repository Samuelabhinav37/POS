import { DurableObject } from 'cloudflare:workers'
import { mend, PING, REMOVED, type Body, type Device, type FromRoom, type Mark, type Patch, type Row, type ToRoom } from '../shared/ticket'
import type { Env } from './index'

const KEEP = 48 * 3600_000
const MOST = { devices: 10, tickets: 2000, message: 32_000 }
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

// One shop: its devices and the kitchen tickets of the last two days. No prices, payments or names are ever sent here.
// shortcut: a shop that stops using it leaves its empty room behind; sweep those when there are thousands
export class Room extends DurableObject<Env> {
  sql = this.ctx.storage.sql
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    this.sql.exec('CREATE TABLE IF NOT EXISTS device (id TEXT PRIMARY KEY, hash TEXT UNIQUE, role TEXT, have INTEGER, made INTEGER)')
    this.sql.exec('CREATE TABLE IF NOT EXISTS ticket (id TEXT PRIMARY KEY, seq INTEGER, b INTEGER, body TEXT, mark TEXT, made INTEGER)') // body '' = dropped
    this.sql.exec('CREATE INDEX IF NOT EXISTS by_seq ON ticket (seq)')
    this.sql.exec('CREATE TABLE IF NOT EXISTS count (id INTEGER PRIMARY KEY CHECK (id = 1), seq INTEGER)')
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
    if (typeof raw !== 'string' || raw.length > MOST.message) return ws.close(1009, 'too big')
    let m: ToRoom
    try { m = JSON.parse(raw) } catch { return ws.close(1003, 'not json') }
    const { device, role } = seat(ws)
    if (!this.devices().some((d) => d.id === device)) return ws.close(REMOVED, 'removed')
    if (m.t === 'check') return this.tell()
    if (m.t === 'have') {
      if (num(m.seq)) this.sql.exec('UPDATE device SET have = max(have, ?) WHERE id = ?', m.seq, device)
      return this.tell()
    }
    if (!text(m.id, 64)) return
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

  private add(h: string, role: Device['role']) { this.sql.exec('INSERT INTO device VALUES (?, ?, ?, 0, ?)', crypto.randomUUID(), h, role, Date.now()) }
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
