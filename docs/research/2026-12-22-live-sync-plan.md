# Live sync: a kitchen tablet first

Step A is built and runs on this computer only; nothing is online. Narrows phases 3 and 4 of docs/architecture.html: one small, useful step before syncing everything.

## What the research says
- Pairing: Square signs a device in with a code made by the owner, one device per code, and lets the owner reset or forget a device. https://squareup.com/help/us/en/article/8339-set-up-device-codes
- No internet, Square: users report the kitchen screen stops, because orders reach it through Square's servers. Square said an offline mode is in development; whether it shipped was not confirmed. https://community.squareup.com/t5/Feedback-Discussions/KDS-Offline-Mode/td-p/709200
- No internet, Toast: one wired Toast device passes orders on inside the building, so the kitchen screen keeps working. https://doc.toasttab.com/doc/platformguide/platformOfflineKDSDevices.html
- Browsers cannot reach each other on the shop Wi-Fi without a server, so ours needs internet until there is an in-store hub (phase 9).
- Delivery: changes wait in a queue on the device and may be sent twice; the server puts them in one order and ignores repeats. https://doc.replicache.dev/concepts/how-it-works
- Cloudflare: one Durable Object per shop, sockets stay open while it sleeps and sleeping is not billed. Free plan: 100,000 requests a day, 20 incoming socket messages count as one, outgoing are free. https://developers.cloudflare.com/durable-objects/platform/pricing/

## Step A: kitchen tablet
- Only tickets travel: number, table, items, choices, and notes. The shop's name, prices, sales, payments and customers stay on the till.
- The till owns what is on a ticket; the kitchen owns made, done and brought back. They never write the same field, so nothing can clash. Items need an id of their own for this (today: their position).
- Pair: Settings, Devices, Add a kitchen screen shows a 6-digit code. Works once, for 10 minutes, guesses are limited. The device then keeps a long secret; Remove cuts it off.
- Offline: the till keeps selling and queues tickets. Both screens say so plainly. Paper tickets print as before.
- Server forgets tickets after 48 hours.
- Tests: two browsers against the server running locally: order, change, done, undo, both sides offline and back, repeats, wrong code, removed device.

## Step B: more than one till (later, own plan)
Orders, tables, menu, stock, order and receipt numbers. Two people changing one table, and stock counted on two devices, need rules of their own. Also gives an online backup, and needs an owner sign-in.

## Order
1. Mockup: Devices in Settings, the code, the tablet's first screen, offline on both
2. Server and pairing, running on this computer only
3. Till and kitchen connected, tests
4. Put online, only after a yes: Cloudflare account and web address

## How step A is built
- shared/ticket.ts: what travels, and the rule that Done only counts for the items the kitchen saw
- worker/: Desk hands out codes, Room is one shop. Try it: `npm run server` beside `npm run dev`
- src/link.ts: compares what is here with what the server has, so nothing needs to be remembered while offline
- Known limits: a tablet whose clock is wrong shows wrong waiting times; a real tablet needs a web address with https, so it can only be tried once this is online
