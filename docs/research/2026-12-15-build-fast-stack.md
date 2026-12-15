# Build-fast stack

2026-12-15. Follows the [engineering breakdown](2026-12-15-pos-engineering-breakdown.md) and the [plan](../plan.md). That doc designs each subsystem. This one asks a narrower question: for each building block, what do real companies use to ship fast, and where would an off-the-shelf tool beat what we planned to write ourselves.

## Summary

1. Keep the core plan: Preact PWA, local-first, append-only bills, one Cloudflare Durable Object per store. No hosted sync engine fits money data on a browser better than our op log, and the best ones need Postgres plus a second service.
2. Swap the hand-rolled IndexedDB wrapper for Dexie.js. Swap "Capacitor later" for a Trusted Web Activity (Bubblewrap). Capacitor runs in Android WebView, which loses Web Bluetooth and Web Serial, so printing would need a native rewrite.
3. Buy only where a third party owns the rail: SMS OTP (Firebase Auth first, MSG91 after DLT), WhatsApp Cloud API for paid auto-receipts, a payment gateway only as a paid extra. Build GST math, GSTR-1 export, printing and barcode in-house with open libraries.
4. Engineering speed comes from free tiers and small tools: pnpm workspaces, Vite, vite-plugin-pwa, Vitest, Playwright `_android` on a real phone, GitHub Actions, PostHog (analytics, errors, flags in one), service worker updates as the OTA channel.
5. India rules that shape the build: SMS needs DLT registration (or a provider that carries it), e-invoicing does not apply below ₹5 crore turnover, DPDP obligations start around May 2027 with no data localisation, RBI's storage rule binds payment system operators, not a POS that only records "marked paid".

## Method

| Item | Detail |
|---|---|
| Library facts | Context7 docs: PowerSync, RxDB, Zero, InstantDB, Firestore, Supabase Auth, ReceiptPrinterEncoder, zxing-wasm, Playwright, vite-plugin-pwa, pdf-lib, uPlot |
| Prices and rules | Vendor pricing pages, Meta developer docs, Google Cloud pricing, Cloudflare docs, TRAI, GST Council, GSTN advisories, RBI FAQ, PIB |
| Marking | "Unverified" means only third-party or conflicting sources were found. Costs at 100 shops are this team's estimates from list prices at an assumed ₹88 per US dollar |
| Not done | No vendor was contacted. No hardware tested. Indian app companies (Khatabook, Vyapar, OkCredit) publish no engineering write-ups that a search could find, so "what companies use" leans on vendor docs and public pricing |

## Recommended stack

| Block | Pick | Why | Cost at 100 shops / month | Swap-out risk |
|---|---|---|---|---|
| 1. Local DB + sync | Dexie.js on IndexedDB + own op log to one Durable Object per store | Append-only bills need no merge engine. Dexie gives schema versions, indexes and live queries for free | Covered by Cloudflare below | Low. Op log is plain JSON; PowerSync or RxDB can replace the transport later |
| 2. App shell | PWA now, TWA via Bubblewrap for Play Store | TWA renders in Chrome, so Web Serial, Web Bluetooth and WebUSB keep working. Same code, no native layer | ₹0 (Play Console one-time fee, unverified amount) | Low. Capacitor stays the iOS escape hatch |
| 3. UI | No kit. CSS variables from Gentle Monster tokens. Zag.js machines only for hard widgets | Keeps the look ours and the bundle small | ₹0 | Low |
| 4. Auth | Firebase Auth phone OTP at launch. MSG91 + own verify on the Worker once volume passes the free SMS allowance | No DLT paperwork to start; first 10 SMS a day free | About ₹0 to ₹600 | Medium. Phone number is the user id either way, so the switch is a backend change |
| 5. Payments | Static `upi://pay` QR, cashier taps Paid. Soundbox advised. Gateway dynamic QR (Cashfree or Razorpay) as a paid extra | Zero fee, works offline, no KYC for us | ₹0 | Low. Gateway is an add-on behind the Payment row |
| 6. GST | Build: tax engine, invoice fields, credit notes, GSTR-1 JSON and CSV for the CA, HSN list from the GST portal. Buy: nothing in v1 | Our shops are far below the e-invoice threshold | ₹0 | Low |
| 7. Printing | ReceiptPrinterEncoder + canvas raster receipts over Web Serial, Web Bluetooth, WebUSB | Indic text as an image works on any ESC/POS printer | ₹0 | Low |
| 8. Barcode | Keyboard-wedge listener + BarcodeDetector + lazy zxing-wasm reader | Free, offline, covers every Android | ₹0 | Low |
| 9. WhatsApp | `wa.me` link and Web Share by default. WhatsApp Cloud API direct for paid auto-receipts | Free default; Meta rate only when the owner pays for automation | ₹0 default | Low |
| 10. Backend | Cloudflare Workers + Durable Objects (SQLite) + D1 + R2 | Already chosen; ordered per store; cheapest at our size | About ₹440 (the $5 Workers Paid minimum) | Medium. No India jurisdiction for DO data (see 10) |
| 11. Engineering | pnpm workspaces, Vite, vite-plugin-pwa, Vitest, Playwright `_android`, GitHub Actions, PostHog | Few tools, all free at this size | ₹0 | Low |
| 12. Reports + PDF | Hand-drawn SVG bars or uPlot; PDF from the same canvas raster via pdf-lib | One renderer for print, PDF and image | ₹0 | Low |

Total at 100 shops with no paid extras: roughly ₹450 to ₹1,050 a month, almost all of it the Cloudflare minimum and OTP SMS.

## 1. Offline-first local DB + sync engines

What matters for us: writes must work offline for days, bills never change after payment, several phones per shop, and the browser is the client.

| Option | What it is | Maturity | Price at small scale | India fit | Offline writes | Lock-in |
|---|---|---|---|---|---|---|
| Own op log + Durable Object (current plan) | Device appends ops; DO per store orders them; R2 snapshots | Our code; DO is GA | Inside the $5 Workers plan ([pricing](https://developers.cloudflare.com/workers/platform/pricing/)) | DO has no India jurisdiction; `apac` hint only ([data location](https://developers.cloudflare.com/durable-objects/reference/data-location/)) | Yes, by design | Low |
| Dexie.js (+ optional Dexie Cloud) | IndexedDB wrapper; Dexie Cloud adds hosted sync | Dexie widely used; Cloud is a paid service | Cloud: $0.12 per user a month, sold in 25-seat packs; free for 3 production users ([pricing](https://dexie.org/cloud/pricing)) | Hosted region not stated (unverified) | Yes | Cloud: high (their server, their auth) |
| PowerSync | Client SQLite (wa-sqlite in the browser, IndexedDB or OPFS VFS) syncing from Postgres, MongoDB, MySQL or SQL Server; writes go to a FIFO upload queue that calls our `uploadData()` ([web SDK](https://docs.powersync.com/client-sdks/reference/javascript-web), [client architecture](https://docs.powersync.com/architecture/client-architecture)) | Production, many SDKs | Free: 2 GB synced, 50 peak clients. Pro from $49 a month. Self-hosted Open Edition free ([pricing](https://powersync.com/pricing)) | Needs a Postgres in or near India (for example Supabase Mumbai) | Yes, queue retries | Medium: sync rules and service |
| RxDB | Local NoSQL DB; replication protocol where a custom backend implements pull and push handlers with checkpoints ([docs](https://rxdb.info/articles/alternatives/minimongo-alternative.html)) | Mature, v17 | Core Apache 2.0, limited to 13 collections; OPFS and SQLite storages are paid, Pro $99 a month billed yearly ([premium](https://rxdb.info/premium/)) | Any backend, so our DO works | Yes | Low on server, medium on client |
| Zero (Rocicorp) | Postgres-backed query sync | Active | Not checked | Not checked | No. "Zero does not support offline writes" ([docs](https://zero.rocicorp.dev/docs/connection)) | High |
| Replicache | Predecessor of Zero | Maintenance mode ([replicache.dev](https://replicache.dev/)) | Free | n/a | Yes | Dead end |
| ElectricSQL | Postgres read-path sync; writes go through your API ([writes](https://electric-sql.com/docs/guides/writes)); TanStack DB adds an offline outbox ([offline transactions](https://tanstack.com/db/latest/docs/guides/offline-transactions)) | Electric Cloud priced 2026; write rate per million conflicting across sources (unverified) ([pricing](https://electric.ax/pricing)) | Usage based | Needs Postgres | Only with TanStack outbox | Medium |
| InstantDB | Hosted realtime DB with local cache; queued offline writes are mentioned in its docs ([migrate](https://www.instantdb.com/docs/self-hosting/migrate)) | Young | Not checked | Not checked | Partial (unverified depth) | High |
| Triplit | Local-first DB | Team joined Supabase Oct 2025, not being built into Supabase ([Supabase](https://supabase.com/blog/triplit-joins-supabase)) | n/a | n/a | Yes | Risky future |
| Turso / libSQL | SQLite cloud; embedded replicas need a file system; newer Turso Sync does offline writes with push/pull; browser WASM path unclear ([embedded replicas](https://docs.turso.tech/features/embedded-replicas), [sync](https://docs.turso.tech/sync/usage)) | Turso being acquired by Supabase, Oct 2026 ([Supabase](https://supabase.com/blog/supabase-is-acquiring-turso)) | Not checked | Not checked | Beta history had "no durability guarantees" ([blog](https://turso.tech/blog/turso-offline-sync-public-beta)) | Medium |
| Firestore | Google document DB with IndexedDB cache on web | GA | Free tier then per operation | `asia-south1` Mumbai region (unverified here) | Cached writes yes; transactions fail offline ([docs](https://firebase.google.com/docs/firestore/enterprise/transactions)); web persistence off by default ([docs](https://firebase.google.com/docs/firestore/manage-data/enable-offline)) | High |
| CouchDB / PouchDB | Master-master document replication | Old, stable (current activity unverified) | Self-host | Self-host anywhere | Yes, with revision conflicts | Low |
| Automerge / Yjs | CRDT libraries for shared documents | Mature for text and docs | Free | n/a | Yes | Low |

Fit for money data:

| Need | Best fit | Why not the others |
|---|---|---|
| Append-only bills, per-device numbering | Own op log or RxDB custom replication | CRDTs and LWW engines solve concurrent edits we designed away. Zero has no offline writes. Firestore transactions fail offline |
| Item and price edits across phones | LWW per field (already planned) | A merge engine adds weight for a rare case |
| A store that must work for days offline | Any engine whose queue lives in IndexedDB or OPFS and retries | Dexie, RxDB, PowerSync all do this |

Pick: Dexie.js for the local store, own op log to the Durable Object for sync. Reason: smallest bundle, no Postgres, no second service, and the op log is about 200 lines we fully own. Fallback if multi-device grows hard: RxDB core with a custom pull/push handler against the same DO endpoints, which keeps the server.

## 2. App shell

| Option | Hardware APIs on Android | Play Store | Offline | Cost to ship | Lock-in |
|---|---|---|---|---|---|
| PWA in Chrome | Web Bluetooth (BLE), Web Serial over Bluetooth Classic RFCOMM, WebUSB ([Chrome](https://developer.chrome.com/blog/serial-over-bluetooth)) | No | Service worker | Lowest | None |
| TWA via Bubblewrap or PWABuilder | Same as Chrome: a TWA renders the PWA in the user's browser, full screen ([Chrome docs](https://developer.chrome.com/docs/android/trusted-web-activity)). Direct confirmation that Web Serial works inside a TWA was not found (unverified, test it) | Yes. Needs Digital Asset Links with the Play signing key; failed verification counts as a crash ([web.dev](https://web.dev/articles/using-a-pwa-in-your-android-app)) | Same PWA | Low: a generated Android project | Low |
| Capacitor | Android WebView. No Web Bluetooth in WebView ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Bluetooth)); Web Serial over Bluetooth "Webview embedder will not have it" ([Intent to Ship](https://groups.google.com/a/chromium.org/g/blink-dev/c/BqUGCcurReE)). Needs a native printer plugin such as `capacitor-thermal-printer` (wraps a vendor SDK) | Yes | Yes | Medium: native plugins, two print paths | Medium |
| React Native / Expo | Native modules for Bluetooth printers | Yes | Yes | High: rewrite of the UI layer | High |
| Flutter | Native plugins (for example `bluetooth_print_plus`) | Yes | Yes | High: new language and rewrite | High |

Notes:

| Fact | Source |
|---|---|
| Web Serial over Bluetooth on Android shipped around Chrome 137 to 138 (sources differ); connect/disconnect events not fully supported on Android | [Intent to Ship](https://groups.google.com/a/chromium.org/g/blink-dev/c/BqUGCcurReE) |
| Play Store in-app subscription sales need Play Billing; India allows alternative billing with a 4% lower service fee. Fees changed on 30 June 2026; new schedule not confirmed here | [Play help](https://support.google.com/googleplay/android-developer/answer/13306652), [user choice billing](https://support.google.com/googleplay/android-developer/answer/13821247) |

Pick: PWA first, TWA for the Play Store. Change from plan: drop "Capacitor shell with native printer plugin" for Android. Keep Capacitor only if iPad demand appears. Sell the yearly plan on our website or by UPI outside the app to avoid Play Billing questions; check the current Play policy before launch.

## 3. UI kits and design tokens

| Option | What it is | Fit with Preact | Keeps our look | Weight | Pick |
|---|---|---|---|---|---|
| Plain CSS variables (current plan) | Gentle Monster tokens as `--color-*`, `--space-*`, `--type-*` | Native | Fully | Near zero | Yes |
| Zag.js state machines | Framework-agnostic UI logic behind Ark UI ([Ark README](https://raw.githubusercontent.com/chakra-ui/ark/HEAD/README.md)) | Vanilla adapter usable (unverified with Preact) | Fully (headless) | Per widget | Only for combobox, date picker, dialog focus traps |
| Radix primitives | Headless React components | Via `preact/compat`; no source tests it (unverified) | Fully | Pulls React-style deps | No |
| Ark UI | Headless kit for React, Solid, Vue, Svelte; no Preact package ([Ark](https://ark-ui.com/docs/overview/about)) | No | Fully | Medium | No |
| shadcn/ui, Tailwind kits | Copy-in React components | Through compat, Tailwind build | Must restyle | Medium | No; fights the Gentle Monster look |

Pick: no kit. Write about 10 components (button, sheet, list row, number pad, toggle, tabs, toast, input, tile, QR card). Use the platform first: `<dialog>`, `inputmode="decimal"`, native `<select>` for rare settings.

## 4. Auth: phone OTP in India

| Option | What it is | Price | India rules | Offline fit | Lock-in |
|---|---|---|---|---|---|
| Firebase Auth / Identity Platform phone | Hosted OTP with reCAPTCHA on web | India $0.07 per SMS; first 10 SMS a day not billed; first 50,000 MAU free ([pricing](https://cloud.google.com/identity-platform/pricing)) | Google sends from its own sender, so no DLT work for us (unverified, our reading) | Only needed at sign-in | Medium: user ids live in Firebase |
| MSG91 OTP | Indian SMS gateway with OTP API and widget | About ₹0.15 to ₹0.25 per OTP from third-party comparisons (unverified) ([comparison](https://productgrowth.in/numbers/sms-otp-cost-india/)) | We register as Principal Entity, header and template on DLT | Same | Low: we verify on our Worker |
| Supabase Auth phone | Auth server with Twilio, Twilio Verify, MessageBird, Textlocal, Vonage, or a Send SMS hook to any provider ([docs](https://supabase.com/docs/guides/auth/phone-login), [hook](https://supabase.com/docs/guides/auth/auth-hooks/send-sms-hook)) | Pro $25 a month plus SMS ([pricing](https://supabase.com/pricing)) | DLT through the chosen provider | Same | Medium |
| Twilio Verify | Hosted verification | $0.05 per successful verification plus channel fee ([pricing](https://www.twilio.com/en-us/verify/pricing)) | DLT via Twilio | Same | Medium |
| Exotel, Gupshup | Indian CPaaS with SMS and WhatsApp | Not published (unverified) | DLT via provider | Same | Low |
| WhatsApp authentication template | OTP over WhatsApp via Cloud API | About ₹0.115 per delivered message in India per third-party trackers; higher "authentication-international" rate when the business is outside India ([Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)) | No DLT; needs a WhatsApp Business number | Same | Medium |

SMS DLT rules:

| Rule | Source |
|---|---|
| Businesses sending bulk SMS register as Principal Entity, get a header, register content templates, and pass PE ID, header and template ID when sending | [TRAI advice to senders](https://trai.gov.in/advice-to-senders) |
| URLs, APKs and call-back numbers in SMS must be whitelisted on DLT (directions of Aug 2024) | [TRAI direction 20 Aug 2024](https://trai.gov.in/sites/default/files/Direction_20082024.pdf) |
| Variable fields in templates must be pre-tagged (Nov 2025 direction) | [TRAI direction 18 Nov 2025](https://trai.gov.in/sites/default/files/2025-11/Directions_18112025_0.PDF) |

Cost at 100 shops: owners sign in once per device; staff use PINs and never get an OTP. About 300 OTPs a month. Firebase: mostly inside 10 free a day, at worst 300 x $0.07 = about ₹1,850 (estimate). MSG91: about ₹45 to ₹75 plus one-time DLT fees.

Pick: Firebase Auth phone at launch, verify the Firebase ID token on our Worker. Move to MSG91 with our own DLT registration when OTPs regularly pass 10 a day. Keep the account optional to sell, as planned.

## 5. Payments: UPI confirmation

| Option | What it is | Fee | Confirmation | Offline | Lock-in |
|---|---|---|---|---|---|
| Static intent QR (current plan) | `upi://pay?pa&pn&am&tr&cu=INR` drawn as QR ([Google Pay India](https://developers.google.com/pay/india/api/android/in-app-payments)) | Zero for small merchants: UPI P2M up to ₹2,000 stays zero MDR; above ₹2,000 a 0.4% MDR is reported from Sept 2026, with merchants under ₹1 lakh a month exempt (reported, gazette not read) ([Business Today](https://www.businesstoday.in/personal-finance/story/upi-payments-to-remain-free-for-p2p-transactions-0-4-mdr-applicable-only-on-merchant-payments-above-rs2000-555715-2026-09-15)) | None. Cashier taps Paid, state `marked` | Yes | None |
| Soundbox from the shop's own PSP | Speaker announces each credit; PhonePe launched at ₹50 a month ([PhonePe](https://www.phonepe.com/press/phonepe-launches-smart-speaker-for-reliable-convenient-payment-tracking-at-stores/)) | Rental | Audio, outside our app | Needs the speaker's own network | None for us |
| PhonePe PG / offline QR | Dynamic QR via API, expires in 60 s; static QR with server callback ([dynamic](https://developer.phonepe.com/offline-integration/faqs/dynamic-qr-flow), [static](https://developer.phonepe.com/offline-integration/integrated-static-qr/introduction)) | Offer pricing "free" at 1.95% to 1.99% list (unverified terms) ([pricing](https://www.phonepe.com/business-solutions/payment-gateway/pricing/)) | Webhook to our server | No | Medium |
| Razorpay QR Codes | `upi_qr` single or multiple use, webhooks ([API](https://razorpay.com/docs/api/qr-codes/create)) | 2% platform fee after intro offer ([pricing doc](2026-12-15-pos-flexible-and-pricing.md#payments-and-integrations-india)) | Webhook | No | Medium |
| Cashfree | Gateway with UPI | Claims 0% MDR on UPI collections; new-merchant 0% platform fee up to ₹20 lakh GMV ([Cashfree](https://www.cashfree.com/ae/upi-payment-gateway/)) | Webhook | No | Medium |
| Paytm, Juspay | Gateway / orchestration | Not checked | Webhook | No | Medium |

What "confirmation without a gateway" really looks like:

| Method | Works in a PWA | Note |
|---|---|---|
| Customer shows the success screen | Yes | Fake screens exist |
| Soundbox on the counter | Yes (separate device) | The practical check most kiranas already use |
| Owner checks the bank or PSP app | Yes | Slow at rush hour |
| Reading bank SMS | No | Needs Android SMS permission, not available to a web app, and Play restricts it |
| Gateway webhook | Online only | The only real automatic confirmation; costs a fee and KYC |

Pick: keep static QR with `marked`. Recommend a soundbox in onboarding. Gateway auto-confirm later as a paid extra, Cashfree or Razorpay, webhook into the store's Durable Object, which flips the Payment row to `confirmed`.

## 6. GST and e-invoicing

| Rule | Applies to our shops? | Source |
|---|---|---|
| E-invoice (IRN) mandatory at aggregate turnover of ₹5 crore and above since 1 Aug 2023 | No. Small shops are far below | [Notification 10/2023](https://gstcouncil.gov.in/node/4365) |
| E-invoices must reach the IRP within 30 days for AATO of ₹10 crore and above from 1 Apr 2025 | No | [GSTN advisory](https://www.mahagst.gov.in/public/uploads/gstnadvisory/1760531580_293%20Advisory%20Time%20Limit%20for%20Reporting%20e%20Invoice%20on%20the%20IRP%20Portal%20%20Lowering%20of%20Threshold%20to%20AATO%2010%20Crores%20and%20Above.pdf) |
| Tax invoice fields, bill of supply, credit notes | Yes | Rules 46, 49, 53, linked in the [engineering breakdown](2026-12-15-pos-engineering-breakdown.md#5-bills-ledger) |
| HSN directory downloadable as Excel from the GST portal (Services, User Services, Search HSN Code) | Yes, as a bundled lookup | [GST tutorial](https://tutorial.gst.gov.in/userguide/taxpayersdashboard/Search_HSN_SAC_Tax_Rates.htm) |
| GSTR-1 JSON: GSTN publishes no official JSON schema; a community schema is reverse-engineered from the offline tool; B2C small goes to `b2cs` (Table 7), HSN summary to Table 12 | Yes, for CA export | [community schema](https://gist.github.com/the-solipsist/d60d4ec9dea279406916b604555ac21e), [Tally help](https://help.tallysolutions.com/tally-prime/gst-reports/export-gstr-1-in-json-format-update-rate-wise-hsn-sac-summary) |

GSP / ASP options (for later, if a bigger customer needs e-invoice or direct filing):

| Option | What it is | Price | Fit |
|---|---|---|---|
| ClearTax (Clear) | GSP with e-invoice and GST APIs ([docs](https://docs.cleartax.in/cleartax-docs/e-invoicing-api/e-invoicing-api-reference)) | Quote only; third-party "from ₹7,777 a month" (unverified) | Enterprise |
| Masters India | GSP; myBillBook uses it for e-invoices ([docs](https://docs.mastersindia.co/einvoicing)) | Quote only | Good partner for small apps |
| IRIS | GSP (not checked) | Not checked | Unknown |
| Resellers | For example about ₹2 per e-invoice in a bundle ([IndiaFilings](https://www.indiafilings.com/gst-einvoice/pricing)) | Per invoice | Small volumes |

Pick: build everything for v1: tax engine, invoice layout, GSTR-1 JSON plus CSV, GSTR-3B summary numbers. Validate our JSON by importing it into the official GST offline tool, not only against the community schema. Buy a GSP only when a customer crosses ₹5 crore.

## 7. Printing

| Option | What it is | Maturity | Price | Indic text | Offline | Lock-in |
|---|---|---|---|---|---|---|
| ReceiptPrinterEncoder (current plan) | Builds ESC/POS, StarLine, StarPRNT; `image()` with threshold, Bayer, Floyd-Steinberg or Atkinson dithering; `column` or `raster` image mode; sizes padded to multiples of 8 ([commands](https://github.com/at-point-of-sale/receiptprinterencoder/blob/main/documentation/commands.md), [config](https://github.com/at-point-of-sale/receiptprinterencoder/blob/main/documentation/configuration.md)) | Active | Free (MIT) | Via canvas image | Yes | None |
| Same author's WebBluetooth / WebSerial / WebUSB receipt printer drivers | Transport libraries ([WebBluetooth](https://github.com/NielsLeenheer/WebBluetoothReceiptPrinter)) | Active | Free | n/a | Yes | None |
| Capacitor thermal plugins | Native Bluetooth printing wrapping a vendor SDK (`capacitor-thermal-printer`) ([README](https://cdn.jsdelivr.net/npm/capacitor-thermal-printer@0.2.5/README.md)) | Small projects | Free | Plugin-specific | Yes | Medium |
| RawBT and similar print-service apps | Android app the browser hands bytes to (not researched) | Unverified | Unverified | Unverified | Yes | Medium |

Image mode note: some newer printers lack `raster`, some older ones lack `column`. Keep it a per-printer setting with a test print ([config](https://github.com/at-point-of-sale/receiptprinterencoder/blob/main/documentation/configuration.md)).

Common cheap printers to buy for testing:

| Model | Type | Street price | Source |
|---|---|---|---|
| Milestone MPT-II | 58 mm Bluetooth | About ₹2,200 to ₹2,300 (search summary of Flipkart listings, unverified) | [Cashify](https://www.cashify.in/best-bluetooth-printers-in-india) |
| ATPOS 58 mm (H-58BT) | 58 mm Bluetooth | Unverified | [Cashify](https://www.cashify.in/best-bluetooth-printers-in-india) |
| F2C CX58B | 58 mm Bluetooth | About ₹2,400 to ₹2,500 | [Flipkart](https://www.flipkart.com/f2c-58mm-bluetooth-thermal-receipt-printer-black/p/itm4eeb461af7eee) |
| Hoin H58 | 58 mm USB + Bluetooth | Unverified | [Flipkart](https://www.flipkart.com/hoin-h58-usb-bt-thermal-receipt-printer/p/itmb98f40f1bdeae) |
| Retsol RTP-81 | 80 mm | Unverified | [Flipkart](https://www.flipkart.com/retsol-rtp-81-thermal-receipt-printer/p/itm35a41f06e246b) |

Pick: keep the plan. Buy one Bluetooth Classic 58 mm, one BLE 58 mm, one USB 80 mm.

## 8. Barcode

| Option | What it is | Price | Offline | Fit |
|---|---|---|---|---|
| Keyboard-wedge scanners | HID keyboard input | Hardware only | Yes | Default for kirana |
| BarcodeDetector API | Built into Chrome; Android needs Google Play services ([Chrome](https://developer.chrome.com/docs/capabilities/shape-detection)) | Free | Yes | First choice for camera |
| zxing-wasm | zxing-cpp in WebAssembly; reader-only build about 1.04 MiB; `readBarcodes(ImageData)`; self-hostable wasm via `prepareZXingModule` ([README](https://github.com/sec-ant/zxing-wasm/blob/main/README.md)) | Free | Yes | Lazy fallback |
| STRICH | Commercial web scanning SDK | Monthly by scan volume; annual from €4,000 per app ([strich.io](https://strich.io/)) | Licence check (unverified offline behaviour) | Overkill |
| Scandit | Commercial SDK | From $1,000 a year for small projects ([pricing](https://scandit.com/pricing)) | Unverified | Overkill |

Product data for India: plan already found Open Food Facts patchy and GS1 India DataKart members-only ([plan](../plan.md#unknown-barcodes)). Keep the shop's own list plus a shared crowd list.

Pick: wedge + BarcodeDetector + lazy zxing-wasm reader. No paid SDK.

## 9. WhatsApp

| Option | What it is | Price | Fit |
|---|---|---|---|
| `wa.me` click to chat + Web Share API | Opens WhatsApp with text, or shares a PDF/image from the share sheet ([WhatsApp FAQ](https://faq.whatsapp.com/5913398998672934), [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share)) | Free | Default; one tap by the cashier |
| WhatsApp Cloud API direct | Meta-hosted API, per delivered message since 1 Jul 2025; service messages free until 30 Sep 2026, then 1,000 free a month per number; utility inside the service window charged from 1 Oct 2026 ([Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)) | India utility about ₹0.115 a message per third-party trackers (Meta rate card CSV not read) ([tracker](https://whautomate.com/whatsapp-business-api-pricing-india)) | Paid auto-receipts, no middleman fee |
| Interakt | BSP with inbox and templates | Plans about ₹2,799 to ₹3,799 a month plus messages (third-party) ([AiSensy blog](https://m.aisensy.com/blog/interakt-pricing/)) | Shops wanting marketing |
| AiSensy | BSP | Utility ₹0.145, marketing ₹1.09 a message on its own page ([pricing](https://aisensy.com/pricing)) | Same |
| Gupshup | BSP and CPaaS, USD pricing (unverified) | Not published here | Same |

Cost note: 100 shops x 50 auto-receipts a day is about 150,000 messages a month, about ₹17,000 at ₹0.115. That is why it stays a paid extra.

Pick: `wa.me` and Web Share in v1. Cloud API direct from our Worker for the paid extra. Indian accounts must move to INR billing by 31 Dec 2026 ([Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)).

## 10. Backend and hosting

| Option | What it is | Price at small scale | India region | Offline fit | Lock-in |
|---|---|---|---|---|---|
| Cloudflare Workers + DO + D1 + R2 (current plan) | Edge functions, single-threaded objects with SQLite, small SQL DB, object storage | $5 a month minimum covers us ([pricing](https://developers.cloudflare.com/workers/platform/pricing/)) | DO jurisdictions only `eu`, `us`, `fedramp`; hints include `apac` ([data location](https://developers.cloudflare.com/durable-objects/reference/data-location/)) | Server is relay and backup | Medium |
| Supabase | Postgres, Auth, Storage, Edge Functions | Pro $25 a month ([pricing](https://supabase.com/pricing)) | Mumbai `ap-south-1` (third-party list, unverified) | Needs a sync layer (PowerSync) | Medium (Postgres portable) |
| Firebase | Firestore, Auth, Functions | Free tier, then usage | Mumbai region (unverified here) | Transactions fail offline ([docs](https://firebase.google.com/docs/firestore/enterprise/transactions)) | High |
| PocketBase | Single Go binary with SQLite, auth, realtime (not checked in docs this pass) | A small VPS | Any VPS in India | Needs own sync | Low |

Data rules:

| Rule | What it means for us | Source |
|---|---|---|
| DPDP Rules notified Nov 2025; notice, consent, security and breach rules start 18 months later (about May 2027) | Plan consent text, breach process, deletion before mid-2027 | [PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2190655), [Mondaq](https://www.mondaq.com/india/privacy-protection/1708314/update-indias-digital-personal-data-protection-framework-comes-into-effect) |
| DPDP Section 16 is a negative list: transfer abroad allowed unless a country is notified; none notified (secondary sources) | Storing outside India is allowed today | [Taxmann](https://www.taxmann.com/post/blog/cross-border-data-transfers-under-the-dpdp-act/) |
| RBI 2018 storage directive binds authorised payment system providers and their ecosystem (gateways, vendors); data must be in India | We are not a PSO and store no card or UPI credentials; a gateway add-on puts the gateway in scope, not us (our reading, confirm with a lawyer) | [RBI FAQ](https://rbi.org.in/scripts/FAQView.aspx?Id=130) |

Pick: keep Cloudflare. Set `locationHint: "apac"` on store objects. Write a short note for customers: bills live on the phone first, backups are encrypted.

## 11. Engineering speed tools

| Need | Pick | Alternatives | Price | Source |
|---|---|---|---|---|
| Repo layout | pnpm workspaces: `app`, `worker`, `shared` (pricing engine) | Turborepo, Nx (skip until builds are slow) | Free | n/a |
| Build | Vite + `@preact/preset-vite` | n/a | Free | [preset](https://github.com/preactjs/preset-vite) |
| PWA + OTA | vite-plugin-pwa with `registerType: 'prompt'` and the Preact `useRegisterSW` hook; the service worker is our OTA channel for PWA and TWA | Capgo or Appflow only if Capacitor | Free | [docs](https://github.com/vite-pwa/docs/blob/main/frameworks/preact.md) |
| Unit tests | Vitest for pricing golden carts and op log | n/a | Free | n/a |
| Device tests | Playwright `_android`: ADB, Chrome 105+, a chrome://flags setting; raw USB not supported ([API](https://playwright.dev/docs/api/class-android)) | Manual test on 2 cheap phones | Free | [Playwright](https://playwright.dev/docs/api/class-android) |
| CI | GitHub Actions | n/a | Free minutes on private repos are limited (not checked) | n/a |
| Errors | PostHog error tracking: 100,000 exceptions a month free | Sentry: free 5,000 errors, 1 user; Team $26 a month | Free | [PostHog](https://posthog.com/error-tracking/pricing), [Sentry](https://sentry.io/pricing/) |
| Product analytics | PostHog: 1M events a month free | Plausible | Free | [PostHog](https://posthog.com/pricing) |
| Feature flags | PostHog flags, cached locally so offline sessions keep last values | Our own `modules[]` already covers shop features | Free tier (limit not checked) | n/a |
| Crash on low-end Android | Same error tool + `navigator.storage.persist()` result + memory budget logged | Play Console vitals once on TWA | Free | n/a |

Pick: one vendor (PostHog) for analytics, errors and flags instead of three. Batch events offline and send on reconnect.

## 12. Reports, charts, PDF

| Option | What it is | Weight | Pick |
|---|---|---|---|
| Hand-drawn SVG bars | 30 lines per chart | Near zero | Yes for Day (hourly bars, top items) |
| uPlot | Canvas chart for time series and bars, about 50 KB; fastest cold start in its own benchmark against Chart.js (254 KB) and ECharts ([README](https://github.com/leeoniya/uplot/blob/master/README.md)) | About 50 KB | If we need zoom or long ranges |
| Chart.js, ECharts | Full chart kits | 254 KB to 1 MB in uPlot's table | No |
| pdf-lib | Create PDFs in the browser; embed fonts with fontkit and `subset: true`, which "does not work for all fonts" ([README](https://github.com/hopding/pdf-lib/blob/master/README.md)). Devanagari shaping quality not confirmed (unverified) | Medium | Yes, but embed the receipt canvas as an image |
| Print to PDF via `window.print()` | Browser print dialog | Zero | A4 invoices for the CA later |

Pick: one receipt renderer draws to canvas. Thermal print sends it raster. PDF wraps the same image with pdf-lib, so Hindi never depends on PDF font shaping.

## Build vs buy

| Part | Build | Buy | Decision | Why |
|---|---|---|---|---|
| Local DB | Raw IndexedDB | Dexie.js (free) | Buy (free lib) | Versions, indexes, live queries for nothing |
| Sync | Op log + DO | PowerSync, Dexie Cloud | Build | Append-only data, ~200 lines, no Postgres |
| App store | Native app | TWA generator | Buy (free tool) | Keeps Web Serial and Bluetooth |
| UI kit | Own 10 components | shadcn, Radix | Build | Our look, small bundle |
| OTP | Own SMS + DLT | Firebase Auth | Buy first, build later | Skip DLT until volume |
| UPI | Intent QR | Gateway | Build; gateway as extra | Zero fee, offline |
| GST engine + GSTR-1 | Yes | GSP | Build | Below e-invoice threshold; core of the product |
| HSN list | No | GST portal Excel (free) | Buy (free data) | Official |
| Printing | Canvas renderer | Encoder lib | Both | Lib for bytes, our code for layout |
| Barcode | Wedge listener | BarcodeDetector, zxing-wasm | Free libs | Paid SDKs cost thousands of euros |
| WhatsApp | `wa.me` | Cloud API | Build default, buy for paid extra | Per-message cost |
| Backend | Worker code | Cloudflare platform | Buy platform | $5 a month |
| Analytics + errors | No | PostHog | Buy (free tier) | One tool |
| Charts | SVG | uPlot | Build first | Two charts only |
| PDF | No | pdf-lib | Buy (free lib) | Image embed avoids font issues |

## India compliance checklist

| Area | Item | Status for v1 | Source |
|---|---|---|---|
| SMS | Register Principal Entity, header, templates on a DLT portal before sending our own OTP SMS | Not needed while on Firebase Auth (our reading) | [TRAI](https://trai.gov.in/advice-to-senders) |
| SMS | Whitelist any URL in SMS templates | Avoid URLs in OTP SMS | [TRAI Aug 2024](https://trai.gov.in/sites/default/files/Direction_20082024.pdf) |
| SMS | Pre-tag template variables | Needed at MSG91 switch | [TRAI Nov 2025](https://trai.gov.in/sites/default/files/2025-11/Directions_18112025_0.PDF) |
| GST | Tax invoice fields, numbering up to 16 characters, credit notes, bill of supply | Build in M1 and M4 | [Rule 46](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/rules/cgst_rules/active/chapter6/rule46_v1.00.html), [Rule 53](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/rules/cgst_rules/active/chapter6/rule53_v1.00.html) |
| GST | E-invoice not needed below ₹5 crore AATO | Out of scope | [Notification 10/2023](https://gstcouncil.gov.in/node/4365) |
| GST | GSTR-1 JSON accepted by the GST offline tool | Test by import | [community schema](https://gist.github.com/the-solipsist/d60d4ec9dea279406916b604555ac21e) |
| GST | Keep records 6 years | Already in plan; source not rechecked here | [plan](../plan.md) |
| DPDP | Notice and consent for customer phone numbers (udhar, WhatsApp) | Design now, mandatory around May 2027 | [PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2190655) |
| DPDP | Breach process, deletion on request, security safeguards | Same timeline; exact breach deadline not confirmed here | [Mondaq](https://www.mondaq.com/india/privacy-protection/1708314/update-indias-digital-personal-data-protection-framework-comes-into-effect) |
| DPDP | Cross-border transfer | Allowed unless a country is notified | [Taxmann](https://www.taxmann.com/post/blog/cross-border-data-transfers-under-the-dpdp-act/) |
| RBI | Payment system data stored in India | Applies to PSOs and gateways; we store no payment credentials | [RBI FAQ](https://rbi.org.in/scripts/FAQView.aspx?Id=130) |
| UPI | MDR rules changed Sept 2026 (zero up to ₹2,000; small merchants exempt) | Watch; affects gateway extra only | [Business Today](https://www.businesstoday.in/personal-finance/story/upi-payments-to-remain-free-for-p2p-transactions-0-4-mdr-applicable-only-on-merchant-payments-above-rs2000-555715-2026-09-15) |
| Play Store | Digital Asset Links; billing policy for selling the plan | Before TWA launch | [web.dev](https://web.dev/articles/using-a-pwa-in-your-android-app), [Play help](https://support.google.com/googleplay/android-developer/answer/13306652) |

## What changes in our plan

| Current plan | Change | Why |
|---|---|---|
| IndexedDB via a tiny wrapper (`idb`) | Dexie.js | Schema versions, compound indexes and `liveQuery` for the Sell and Bills lists; still no wasm |
| Native later: Capacitor shell with a native printer plugin | TWA via Bubblewrap for Play Store; Capacitor only for iOS | WebView loses Web Bluetooth and Web Serial, so Capacitor would force a second print path |
| Sign-in by phone OTP or Google, choice open | Firebase Auth phone OTP first, MSG91 + DLT later | No DLT setup to start; switch when volume justifies it |
| Sentry implied for errors | PostHog for analytics, errors and flags | One free tool, larger free error quota |
| PDF from the receipt template | PDF wraps the canvas image | Avoids Devanagari shaping risk in PDF fonts |
| RxDB, Triplit "not evaluated" | RxDB is the fallback sync client; Triplit dropped | RxDB custom replication fits our DO; Triplit's future unclear |
| Durable Object placement unspecified | `locationHint: "apac"` per store | Lower latency for India, no India jurisdiction exists |

Unchanged: Preact + signals, Vite, plain CSS tokens, op-log sync to one DO per store, R2 snapshots, ReceiptPrinterEncoder with canvas raster, static UPI QR, `wa.me` sharing, GST built in-house, BarcodeDetector with wasm fallback.

## Open risks

| Risk | Impact | Next step |
|---|---|---|
| Web Serial inside a TWA not confirmed by any source | Play Store build might not print | Build a TWA in M5 and print from it on 2 phones |
| Firebase phone auth price ($0.07 per SMS) is high past the free daily 10 | OTP cost rises with growth | Track OTP count; start DLT registration early since approval takes days |
| UPI MDR rule text not read (Sept 2026 notification) | Gateway extra pricing could change | Read the gazette notification before pricing the extra |
| WhatsApp India rate taken from trackers, not Meta's CSV | Paid extra mispriced | Download Meta's INR rate card |
| GSTR-1 JSON has no official schema | CA upload fails | Round-trip test with the GST offline tool each release |
| DO data outside India | A large customer may ask for India-only storage | Keep R2 export; Supabase Mumbai or a VPS as a later option |
| Play billing rules for selling the yearly plan in a TWA | App rejected or fee due | Check the post-June 2026 Play fee schedule and policy before launch |
| Dexie Cloud, PowerSync, Electric pricing pages change often | Fallback costs differ | Re-check before any switch |
| Cheap printer models and prices come from listings, not tests | Wrong printers bought | Buy the 3 test units, keep a tested-printer list |
