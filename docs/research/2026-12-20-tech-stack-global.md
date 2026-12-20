# Tech stack for the global POS

2026-12-20. Replaces the India-first picks in [build-fast stack](2026-12-15-build-fast-stack.md) where the global pivot and rounds 11 to 13 add needs: card readers, iPad, live kitchen and ready screens, delivery apps, network printers, staff PINs, floor plans.

## What changed since 2026-12-15

| New need | Why the old pick is not enough |
|---|---|
| Card payments in any country | Old plan was UPI QR + "marked paid" |
| iPad | Safari has no Web Bluetooth, WebUSB or Web Serial; TWA is Android only |
| Orders board, kitchen pass, ready screen, floor plan on many devices at once | Needs live push between devices, not only backup sync |
| DoorDash, Uber Eats, website orders | Needs a server that receives webhooks |
| Global sign-in | Phone OTP with India DLT rules no longer fits |

## Picks

| Block | Pick | Evidence |
|---|---|---|
| UI | Keep Preact 11 + TypeScript + plain CSS variables (round 13 tokens) | Already built; small bundle |
| Build and test | Keep Vite 8, vite-plugin-pwa, Vitest; add Playwright for the layout checks we ran on mockups | Same checks become tests |
| Local data | Keep Dexie on IndexedDB; ask for persistent storage | Offline selling for days; iOS evicts unused site data unless installed, persistent storage supported since iOS 15.2 ([firt.dev](https://firt.dev/notes/pwa-ios/)) |
| Sync and live screens | One Cloudflare Durable Object per store: op log in its SQLite, WebSocket Hibernation pushes every new op to all devices | Hibernation keeps sockets open while the object sleeps, up to 32,768 sockets per object ([Cloudflare](https://developers.cloudflare.com/durable-objects/api/state/)) |
| Server | Cloudflare Workers (API, webhooks), D1 (accounts, stores, licences), R2 (backups, receipts) | Already chosen; one bill at our size |
| Card payments | Stripe Terminal, server-driven, smart readers (S700, WisePOS E). Payment provider behind one interface so Adyen or Square can follow | Server-driven works from any web app; no offline card payments and no Tap to Pay in JS or server-driven ([Stripe](https://docs.stripe.com/extensibility/terminal-for-pos-partners)) |
| Cash and QR | Built in, works offline | No provider needed |
| Printing | Three paths behind one `print()`: Web Serial / WebUSB / Web Bluetooth (Chrome on Android, Windows, Mac); Epson ePOS SDK for JavaScript on the shop network; Star CloudPRNT and Epson Server Direct Print, where the printer polls our Worker (works from iPad) | Epson JS SDK prints from browser, HTTPS needs the printer certificate ([Odoo](https://www.odoo.com/documentation/19.0/applications/sales/point_of_sale/hardware_network/epos_ssc.html)); CloudPRNT and SDP printers pull jobs from a server ([Odoo SDP](https://www.odoo.com/documentation/master/applications/sales/point_of_sale/configuration/epson_server_direct_print.html), [WCPOS](https://docs.wcpos.com/receipts/cloud-printing)) |
| Delivery apps | Deliverect first (one integration covers DoorDash, Uber Eats, Grubhub, Deliveroo, Just Eat); direct app APIs later | POS webhooks for orders, product sync, availability ([Deliverect](https://developers.deliverect.com/docs/building-a-pos-integration)) |
| App shell | PWA everywhere; TWA for Play Store; Capacitor wrapper for iPad App Store only when Tap to Pay or Bluetooth printers on iPad are needed | TWA keeps Chrome hardware APIs; TWA is Android only ([Chrome](https://developer.chrome.com/docs/android/trusted-web-activity)) |
| Owner sign-in | Email code or magic link from our Worker, passkeys next | Works in every country, no SMS rules |
| Staff sign-in | 4-digit PIN checked on the device, roles stored in the op log | Round 11 design; works offline |
| Money and tax | Integer minor units; tax rules as data per country (VAT inclusive, US sales tax exclusive); Intl for currency, numbers, dates | One engine, new countries are config |
| Errors and analytics | PostHog (errors, events, flags) | One tool, free tier |
| Repo | pnpm workspaces: `app`, `worker`, `shared` (money, tax, op types used by both) | Same code checks money on both sides |

## Hard limits to design around

| Limit | Plan |
|---|---|
| Card payments need internet with Stripe server-driven | Cash and QR keep working; card button says reader offline |
| Browsers cannot talk to each other on the shop Wi-Fi without internet | Each device keeps selling alone and syncs when back; kitchen falls back to printed tickets |
| iPad web cannot reach Bluetooth or USB printers | Network or cloud printers on iPad; Capacitor later if needed |
| Delivery orders need the server online | They arrive when internet is back; Deliverect retries webhooks |

## Not checked

Stripe Terminal country list for our first markets, Deliverect partner terms and fees, Star CloudPRNT HTTP details from Star's own spec, Safari 26 partial Web Bluetooth claim (single source).
