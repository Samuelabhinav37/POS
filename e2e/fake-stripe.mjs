// A pretend Stripe, with readers whose customers do as they are told. For tests, and to try card payments without an account: npm run stripe
// Only what worker/cards.ts asks for, with the errors Stripe's own pages describe.
import { createServer } from 'node:http'

const PORT = Number(process.env.PORT ?? 4198)
const accounts = new Map(), readers = new Map(), pays = new Map(), refunds = [], once = new Map(), ids = {}
const newId = (kind) => `${kind}_${(ids[kind] = (ids[kind] ?? 0) + 1)}x${Math.random().toString(36).slice(2, 10)}`
const err = (code, status = 400, type = 'invalid_request_error') => { throw { status, body: { error: { code, type } } } }
// a[b][]=1 -> { a: { b: ['1'] } }
function parse(text) {
  const out = {}
  for (const [k, v] of new URLSearchParams(text)) {
    const path = k.replace(/\]/g, '').split('[')
    let at = out
    path.forEach((p, i) => { const last = i === path.length - 1; if (last && p === '') at.push(v); else if (last) at[p] = v; else at = at[p] ??= path[i + 1] === '' ? [] : {} })
  }
  return out
}
const shown = (r) => ({ id: r.id, label: r.label, status: r.off ? 'offline' : 'online', metadata: r.metadata, action: r.action })

function api(method, path, b, acc) {
  const [a, id, act] = path.split('/')
  if (a === 'accounts' && method === 'POST') { const x = { id: newId('acct'), charges_enabled: false }; accounts.set(x.id, x); return x }
  if (a === 'accounts') return accounts.get(id) ?? err('resource_missing', 404)
  if (a === 'account_links') return { url: `http://localhost:${PORT}/onboard?account=${b.account}&back=${encodeURIComponent(b.return_url)}` }
  if (!accounts.has(acc)) err('account_invalid', 403)
  if (a === 'terminal') {
    const [, kind, rid, what] = path.split('/')
    if (kind === 'configurations') return { id: newId('tmc') }
    if (kind === 'locations') return b.address?.postal_code ? { id: newId('tml') } : err('parameter_missing')
    if (!rid && method === 'POST') {
      if (!/^simulated|^[a-z]+-[a-z]+-[a-z]+$/.test(b.registration_code)) err('resource_missing')
      const r = { id: newId('tmr'), acc, label: b.label, metadata: b.metadata, action: null }
      readers.set(r.id, r); return shown(r)
    }
    const mine = [...readers.values()].filter((r) => r.acc === acc)
    if (!rid) return { data: mine.map(shown) }
    const r = mine.find((x) => x.id === rid) ?? err('resource_missing', 404)
    if (method === 'DELETE') { readers.delete(rid); return { id: rid, deleted: true } }
    if (!what) { if (method === 'POST') Object.assign(r, { label: b.label, metadata: b.metadata }); return shown(r) }
    if (r.off) err('terminal_reader_offline')
    if (r.paying) err('terminal_reader_busy')
    if (what === 'cancel_action') { r.action = null; return shown(r) }
    const p = pays.get(b.payment_intent)
    if (p?.acc !== acc || p.status !== 'requires_payment_method') err('intent_invalid_state')
    r.tip = Number(b.process_config?.tipping?.amount_eligible ?? 0)
    r.action = { type: 'process_payment_intent', status: 'in_progress', process_payment_intent: { payment_intent: p.id } }
    if (r.deaf) { r.deaf = false; err('terminal_reader_timeout') } // it got the message, the answer did not come back
    return shown(r)
  }
  if (a === 'payment_intents') {
    if (method === 'POST' && !id) { const p = { id: newId('pi'), acc, status: 'requires_payment_method', amount: Number(b.amount), amount_received: 0, back: 0 }; pays.set(p.id, p); return p }
    const p = pays.get(id)
    if (p?.acc !== acc) err('resource_missing', 404)
    if (act === 'cancel') { if (p.status !== 'requires_payment_method') err('payment_intent_unexpected_state'); p.status = 'canceled' }
    return p
  }
  if (a === 'refunds') {
    const p = pays.get(b.payment_intent), n = Number(b.amount)
    if (p?.acc !== acc || p.status !== 'succeeded') err('resource_missing')
    if (p.back + n > p.amount_received) err('charge_already_refunded')
    p.back += n; refunds.push({ pi: p.id, amount: n }); return { id: newId('re'), status: 'succeeded' }
  }
  err('unknown_url', 404)
}

// The customer in front of the reader
function customer(r, does, tip = 0) {
  const p = pays.get(r.action?.process_payment_intent.payment_intent), waits = r.action?.status === 'in_progress'
  if (does === 'off' || does === 'on') { r.off = does === 'off'; return }
  if (does === 'deaf') { r.deaf = true; return }
  if (!waits || p.status !== 'requires_payment_method') return
  if (does === 'card') r.paying = true // the card is in, the bank has not answered
  if (does === 'good' || does === 'bad' || does === 'leave') r.paying = false
  if (does === 'good') {
    p.status = 'succeeded'; p.amount_received = p.amount += Number(tip)
    p.latest_charge = { payment_method_details: { card_present: { brand: 'visa', last4: '4242', receipt: { application_preferred_name: 'VISA CREDIT', dedicated_file_name: 'A0000000031010' } } } }
    r.action.status = 'succeeded'
  }
  if (does === 'bad' || does === 'leave') Object.assign(r.action, { status: 'failed', failure_code: does === 'bad' ? 'card_declined' : 'customer_canceled' })
}

const page = () => `<!doctype html><meta name="viewport" content="width=device-width"><title>Pretend card reader</title><style>body{font:16px system-ui;margin:24px;background:#dfe1e5}main{display:flex;flex-wrap:wrap;gap:16px}section{width:260px;padding:20px;border-radius:24px;background:#fff;text-align:center}b{display:block;font-size:30px;margin:12px 0}button{display:block;width:100%;height:44px;margin-top:8px;border:0;border-radius:12px;background:#eef0f2;font:inherit;cursor:pointer}</style><main></main><script>
const m=document.querySelector('main');let was='';const go=(id,does,tip)=>fetch('/test/'+id+'/'+does+'?tip='+(tip||0),{method:'POST'}).then(draw)
const usd=n=>'$'+(n/100).toFixed(2)
async function draw(){const list=await(await fetch('/test')).json(),now=JSON.stringify(list);if(now===was)return;was=now
m.innerHTML=list.map(r=>{const tips=r.tip>=1000?[15,18,20].map(p=>[p+'% tip',Math.round(r.tip*p/100)]):r.tip?[100,200,300].map(n=>[usd(n)+' tip',n]):[],b=(d,t,n)=>'<button onclick="go(\\''+r.id+'\\',\\''+d+'\\','+(n||0)+')">'+t+'</button>'
return '<section>'+r.label.replace(/[<&]/g,'')+(r.off?'<b>Off</b>'+b('on','Turn on'):r.due===undefined?'<b>Ready</b>'+b('off','Turn off'):'<b>'+usd(r.due)+'</b>'+b('good','Pay, no tip')+tips.map(([t,n])=>b('good','Pay, '+t,n)).join('')+b('card','Card in, bank is slow')+b('bad','Card declined')+b('leave','Cancel')+b('off','Turn off'))+'</section>'}).join('')||'No readers yet. In the till: Settings, Payments, Add your reader, with the code pretend-card-reader'}
setInterval(draw,700);draw()</script>`

createServer((req, res) => {
  let text = ''
  req.on('data', (c) => { text += c })
  req.on('end', () => {
    const url = new URL(req.url, 'http://x'), say = (body, status = 200) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)) }
    if (url.pathname === '/') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(page()) }
    if (url.pathname === '/onboard') { // the shop filled in everything; ?later = it stopped half way
      const back = url.searchParams.get('back')
      if (!/^http:\/\/localhost:\d+\//.test(back)) return say({}, 400)
      if (accounts.get(url.searchParams.get('account'))) accounts.get(url.searchParams.get('account')).charges_enabled = true
      res.writeHead(302, { location: back }); return res.end()
    }
    if (url.pathname === '/test') return say([...readers.values()].map((r) => ({ ...shown(r), off: r.off, tip: r.tip, due: r.action?.status === 'in_progress' ? pays.get(r.action.process_payment_intent.payment_intent).amount : undefined })))
    if (url.pathname === '/test/money') return say([...pays.values()].filter((p) => p.acc === url.searchParams.get('account') || !url.searchParams.get('account')).map(({ id, acc, status, amount_received, back }) => ({ id, acc, status, amount_received, back })))
    if (url.pathname.startsWith('/test/')) { const [, , id, does] = url.pathname.split('/'), r = readers.get(id); if (!r) return say({}, 404); customer(r, does, url.searchParams.get('tip') ?? 0); return say(shown(r)) }
    const acc = req.headers['stripe-account'], key = req.headers['idempotency-key'], data = text || url.search.slice(1)
    if (!req.headers.authorization?.startsWith('Bearer sk_test_')) return say({ error: { type: 'invalid_request_error' } }, 401)
    if (key && once.has(key)) { const o = once.get(key); return o.data === data ? say(o.body, o.status) : say({ error: { type: 'idempotency_error' } }, 400) }
    let body, status = 200
    try { body = structuredClone(api(req.method, url.pathname.replace('/v1/', ''), parse(data), acc)) } catch (e) { if (!e.status) { console.error(e); return say({ error: { type: 'api_error' } }, 500) } ({ status, body } = e) }
    if (key) once.set(key, { data, body, status })
    say(body, status)
  })
}).listen(PORT, 'localhost', () => console.log(`Pretend Stripe on http://localhost:${PORT}`))
