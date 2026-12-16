# SaaS-only POS

2026-12-15. Decision under study: we sell a subscription only, never hardware. Shops bring their own Android phone or tablet, printer and scanner. Builds on the [plan](../plan.md), [build-fast stack](2026-12-15-build-fast-stack.md), [competitor tech stacks](2026-12-15-competitor-tech-stacks.md) and [market scan](2026-12-15-pos-market.md). Pricing under test: free up to 300 bills a month, ₹1,499 a year.

## Summary

1. SaaS-only works when the app runs on any phone and prints on cheap printers. Loyverse proves the model globally (free core, $25 add-ons, payments). In India the subscription-led tools (Petpooja, myBillBook) sit nearer break-even than the free, loan-funded ledgers (Khatabook, OkCredit, Vyapar all loss-making).
2. App shell: stay a PWA in Chrome and wrap it as a TWA for Play. Chrome on Android reaches Bluetooth Classic printers through Web Serial (SPP), BLE printers through Web Bluetooth, USB through WebUSB. Capacitor and other WebViews lose all three. Keep a helper-print-app fallback and a tested-printer list.
3. Billing: sell the yearly plan on our website with a one-time UPI payment through Razorpay or Cashfree, reminders before renewal, UPI Autopay later. Do not sell inside the Play app (Play takes 15%, or 11% plus our gateway fee with user choice billing). Stay GST-unregistered until about ₹20 lakh turnover (about 1,334 paid shops), then price ₹1,499 GST-inclusive.
4. Free tier: 300 bills a month on one phone, never block a sale mid-bill, never lock past bills or exports. Benchmarks say 3% to 8% of free accounts convert in 6 months; plan on 3%.
5. Compliance changes our plan: keep bills 8 years, not 6 (GST 72 months runs from the annual return due date). We are a DPDP data processor for shop customer data and a fiduciary for owners; DPDP duties bite 13 May 2027. CERT-In wants 6-hour incident reports and 180 days of logs now.

## Method

| Item | Detail |
|---|---|
| Sources | Vendor pricing and help pages, Chrome and Chromium developer posts, Context7 docs for Web Serial (`/wicg/serial`), Capacitor BLE (`/capacitor-community/bluetooth-le`) and Capawesome plugins, Cloudflare docs, Google Play policy pages, RBI, NPCI, CBIC and DPDP commentary, Inc42/Entrackr filings coverage |
| Marking | **Inference** = our reasoning from the sources. **Unverified** = only third-party or conflicting sources. **Estimate** = our numbers from list prices at ₹88 per US dollar |
| Not done | No printer or phone tested. No vendor, CA or lawyer contacted. Indian companies publish no churn data; churn rows use global SMB benchmarks |

## Decision table

| Topic | Recommendation | Why | Source |
|---|---|---|---|
| Business model | Subscription only. Paid extras only where a third party charges us (WhatsApp API, gateway auto-confirm) | Subscription-led Indian tools lose less money than free ledgers that rely on loans | [Entrackr Vyapar FY25](https://entrackr.com/fintrackr/vyapar-posts-rs-63-cr-loss-in-fy25-cash-reserve-fades-93-10819211), [Inc42 OkCredit FY25](https://inc42.com/buzz/tiger-global-backed-okcredit-narrows-fy25-loss-by-34-to-inr-23-cr/), [YourStory Khatabook FY24](https://yourstory.com/2024/11/ms-dhoni-backed-khatabook-clocks-rs-1027-cr-revenue-cuts-losses-7-in-fy24) |
| Hardware | Sell none. Publish a tested-printer list with buy links (no affiliate need) | Loyverse lists "tested and recommended" models and links out to a third-party store | [Loyverse hardware](https://loyverse.com/hardware), [Loyverse supported printers](https://help.loyverse.com/help/supported-printers) |
| App shell | PWA in Chrome now, TWA (Bubblewrap) for Play. No Capacitor on Android | Web Serial over Bluetooth on Android: "the Webview embedder will not have it" | [Intent to Ship](https://groups.google.com/a/chromium.org/g/blink-dev/c/BqUGCcurReE) |
| Printing | Web Serial (Classic SPP) first, Web Bluetooth (BLE), WebUSB, then helper print app, then share as image/PDF | Most cheap Indian printers are Bluetooth; SPP is the usual raw ESC/POS path (inference from trade guides) | [Chrome serial over Bluetooth](https://developer.chrome.com/blog/serial-over-bluetooth), [Zebra](https://developer.zebra.com/content/printing-webapp-using-webbluetooth) |
| Tenancy | One Durable Object per shop, D1 as tenant index, R2 for nightly snapshots | Unlimited objects, 10 GB each, 30-day point-in-time restore | [DO limits](https://developers.cloudflare.com/durable-objects/platform/limits/), [SQLite storage API](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/) |
| Sync transport | HTTP push and pull, or WebSocket Hibernation API. No always-open plain WebSocket | Plain WebSockets bill DO duration for as long as they stay open | [DO pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) |
| Plan payment | One-time yearly UPI or card via Razorpay or Cashfree checkout on our site | ₹0 setup; renewal reminders beat mandates for a ₹1,499 yearly charge (inference) | [Razorpay pricing](https://razorpay.com/pricing/), [Cashfree charges](https://www.cashfree.com/payment-gateway-charges/) |
| Autopay | Optional later: UPI Autopay mandate, yearly frequency | ₹1,499 is under the ₹15,000 no-AFA limit; bank sends 24 h pre-debit notice | [RBI E-mandate Framework 2026](https://www.rbi.org.in/scripts/FS_Notification.aspx?Id=13374) |
| Play Store | App has no buy button and no link to buy | Play policy names "business productivity software" as needing Play billing and bans steering to other payment | [Play payments policy](https://support.google.com/googleplay/android-developer/answer/9858738) |
| GST on our plan | Unregistered under ₹20 lakh; register at threshold or earlier if B2B shops ask for ITC | Notification 10/2017-IT exempts inter-state service suppliers under ₹20 lakh from registration | [GSTZen](https://gstzen.in/a/integrated-tax-notification-102017-seeks-to-exempt-persons-making-inter-state-supplies-of-taxable-services-from-registration-under-section-232.html) |
| Free tier | 300 bills a month, 1 phone, every module; history, export and print always free | Zoho's free POS is 50 transactions; Khatabook's 9-entry limit drew complaints | [Zoho POS pricing](https://www.zoho.com/en-in/pos/retail/pricing.html), [market doc](2026-12-15-pos-market.md) |
| Record retention | Keep every bill 8 years, read-only even after a plan lapses | GST: 72 months from the annual return due date | [CBIC Rule 56](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/rules/cgst_rules/active/chapter7/rule56_v1.00.html), [caclubindia](https://www.caclubindia.com/articles/how-long-must-you-keep-your-books-of-accounts-under-gst-54470.asp) |
| Privacy | DPDP processor terms for shop customer data; breach runbook | Rule 7: Board report within 72 h, from 13 May 2027 | [DPDP Rule 7 text](https://dpdpa.com/dpdparules/rule7.html), [Taxmann](https://www.taxmann.com/post/blog/personal-data-breach-intimation-rule-7-dpdp) |
| Support | WhatsApp Business first, Hindi plus English at launch, in-app help and 30-second videos | Vyapar runs WhatsApp and phone support; Khatabook ships 12 Indian languages | [Vyapar FAQ](https://vyaparapp.in/faq), [Khatabook App Store](https://apps.apple.com/in/app/id1488204139) |

## SaaS-only competitors

"SaaS-only" here means the software works on hardware the shop already owns, even where the vendor also resells devices.

| Company | Free tier | Paid price | Limits | Add-ons and other revenue | Notes |
|---|---|---|---|---|---|
| Loyverse | Free POS, inventory basics, loyalty, KDS, multi-store ([pricing](https://loyverse.com/en-us/pricing)) | Add-ons per store: Employee management $25/mo or $250/yr, Advanced inventory $25/mo or $250/yr, Unlimited sales history $7/mo or $70/yr (FAQ says $5/$50, page conflicts) | Free analytics only last 31 days | Card payments from 1.99% + 15¢ (US); card readers $59 and $269 | 14-day trial per add-on, cancel any time. No INR pricing |
| Square | Free plan $0 per location ([pricing](https://squareup.com/us/en/pricing)) | Plus $49/mo per location; Premium not captured | No numeric caps stated on Free | Card fees: 2.6% + 15¢ in person on Free | Not in India. Android does not support Bluetooth printers; USB via OTG and Ethernet only (unverified: [AU help 5509](https://squareup.com/help/au/article/5509) as summarised by search) |
| Shopify POS | Casual in-person selling with any paid plan ([POS pricing](https://www.shopify.com/pos/pricing)) | Basic $39/mo plus POS Pro $89/mo per location | Needs a Shopify plan | Shopify Payments 2.4% to 2.6% + 10¢ in person | 3-day trial then $1 for 3 months |
| Lightspeed (incl. Vend, ShopKeep) | None | Retail Basic $89, Core $149, Plus $289/mo yearly ([pricing](https://www.lightspeedhq.com/pos/retail/pricing/)) | Per location | Lightspeed Payments | Bought ShopKeep for about $440M in 2020 ([SEC 6-K](https://www.sec.gov/Archives/edgar/data/1823306/000182330620000010/lightspeedannouncement.htm)); Vend rebranded as Lightspeed Retail X-Series, vendhq.com retired 2024 ([Lightspeed](https://lightspeedhq.com/vend), [changelog](https://x-series-api.lightspeedhq.com/changelog/2024-04-deprecation-of-vendhq-domain)) |
| Zoho POS | Free: 1 register, 1 user, 50 POS transactions ([pricing](https://www.zoho.com/en-in/pos/retail/pricing.html)) | Standard ₹649, Professional ₹1,299, Premium ₹2,099 per location per month billed yearly (₹799, ₹1,599, ₹2,499 monthly) | Registers 1/3/5, users 3/10/15 | Extra user ₹99, register ₹199, location ₹499 (yearly); SMS ₹75 per 300 | 15-day Premium trial, no card; drops to Free after |
| myBillBook | No free plan listed; free trial; 7-day money-back ([pricing](https://mybillbook.in/pricing)) | Plus ₹3,490/yr, Pro ₹3,990/yr, Pro Max from ₹570/mo yearly | 1 business 1 user + CA on Plus/Pro | SMS/WhatsApp marketing 500/yr on Pro; e-invoice, e-way bill on Pro Max | POS only on Pro Max. FloBiz posted ₹4.1 Cr FY24 profit per aggregator (unverified, [Indian Startup Times](https://www.indianstartuptimes.com/?p=25542)) |
| Vyapar | Mobile basic billing free (unverified, caps unknown) | Desktop+mobile Silver ₹4,399, Gold ₹4,799/yr per one comparison; discounts common ([productgrowth](https://productgrowth.in/tools/compare/vyapar-vs-mybillbook/), [offer page](https://vyaparapp.in/offers/discount-on-app-at-canopy)) | Silver: 3 companies, 10 e-way bills a month | Printers sold under own brand ([Vyapar hardware](https://vyaparapp.in/hardware/thermal-printer)) | FY25 revenue about ₹69 Cr, loss ₹63 Cr, cash down 93% ([Entrackr](https://entrackr.com/fintrackr/vyapar-posts-rs-63-cr-loss-in-fy25-cash-reserve-fades-93-10819211)). Renewal 2 to 3x intro price (market doc) |
| Swipe | Free plan; blog says unlimited invoices, another listing says 50 orders a month (conflict) ([Swipe blog](https://getswipe.in/blog/collections/most-affordable-gst-billing-for-small-shops-in-india), [Letsmetrix](https://letsmetrix.com/app/swipe-1/pricing)) | PRO ₹2,999, JET ₹4,199, RISE ₹5,499 per user per year ([Capterra](https://www.capterra.com/p/10008988/Swipe/pricing/)) | E-invoicing paid only | Payment links on invoices | Pricing page did not render for us |
| Petpooja | None; sales-led demo | Core about ₹10K, Growth ₹20K, Scale ₹40K a year ([pricing](https://www.petpooja.com/poss/pricing)) | Per outlet; add-on products about ₹16K each (price sheet copy) | Paytm device partnership, hardware resale | FY24 revenue about ₹77 Cr, loss narrowed to ₹13.4 Cr ([Inc42](https://inc42.com/company/petpooja/financials/), [Entrepreneur](https://india.entrepreneur.com/en-in/news-and-trends/petpooja-secures-inr-137-cr-in-series-c-funding-led-by/497682)) |
| Khatabook | Free ledger, paid limits | Not verified | Users report 9 free entries | Lending expected to anchor revenue | FY24 revenue about ₹103 Cr, loss about ₹116 Cr ([YourStory](https://yourstory.com/2024/11/ms-dhoni-backed-khatabook-clocks-rs-1027-cr-revenue-cuts-losses-7-in-fy24)) |
| OkCredit | Free ledger | Not verified | n/a | Own UPI app | FY25 revenue ₹23.3 Cr, loss ₹23.2 Cr ([Inc42](https://inc42.com/buzz/tiger-global-backed-okcredit-narrows-fy25-loss-by-34-to-inr-23-cr/)) |
| Zobaze | Free trial | From about ₹239/mo or ₹2,399/yr (unverified, currency unclear) ([Techjockey](https://techjockey.com/detail/zobaze-pos)) | Priced per feature ([Capterra](https://www.capterra.in/software/183696/zobaze-pos)) | n/a | Printer and paywall complaints in market doc |

### Patterns

| Pattern | Evidence | Meaning for us |
|---|---|---|
| Global SaaS-only POS earns on payments, not software | Loyverse, Square, Shopify card fees above | We have no card rail; our revenue is the subscription. Keep costs per shop near ₹1 a month |
| Indian free apps fund themselves with loans and ads, and lose money | Khatabook, OkCredit, Vyapar figures above | Avoid "free forever plus loans" as the plan. Lending partner referrals can be a later add-on (inference) |
| Indian paid tools sit at ₹2,999 to ₹40,000 a year | Swipe, myBillBook, Vyapar, Petpooja | ₹1,499 is the lowest flat price in the list |
| Hardware-free US players were bought, not killed | ShopKeep, Vend into Lightspeed | Being simple and cheap is a product, not a moat. Our moat is offline speed, GST depth, printing on ₹2,000 printers |
| Churn data | Not published by any Indian player. Global SMB SaaS monthly logo churn reported at about 3% to 7%, medians 4.7% to 6.2% (secondary sources) ([CRV](https://crv.com/content/saas-churn-rate), [ChartMogul](https://chartmogul.com/blog/good-customer-churn-rate/)) | Yearly prepaid plans hide churn until renewal. Track renewal rate as the main metric |

## BYOD hardware

Status of browser APIs:

| Fact | Source |
|---|---|
| Web Serial reaches paired Bluetooth Classic devices over RFCOMM; standard SPP UUID `0x1101` is allowed, other SIG-base UUIDs blocked | [Chrome blog](https://developer.chrome.com/blog/serial-over-bluetooth), Context7 `/wicg/serial` |
| Custom RFCOMM services must be listed in `allowedBluetoothServiceClassIds` | Context7 `/wicg/serial` ([spec](https://github.com/wicg/serial/blob/main/index.html)) |
| Web Serial over Bluetooth on Android: intent to ship April 2025, estimated M137; connect/disconnect events not fully supported; WebView will not get it | [Intent to Ship](https://groups.google.com/a/chromium.org/g/blink-dev/c/BqUGCcurReE) |
| Wired (USB) Web Serial on Android: intent to ship March 2026, M148 | [Intent to Ship](https://groups.google.com/a/chromium.org/g/blink-dev/c/HBJ-uYFvkpM) |
| caniuse lists the Bluetooth service filter as supported in current Chrome for Android and Samsung Internet 30+; another caniuse page says Samsung Internet lacks Web Serial (conflict, test) | [caniuse filter](https://caniuse.com/mdn-api_serial_requestport_filters_bluetoothserviceclassid), [caniuse web-serial](https://caniuse.com/web-serial) |
| Web Bluetooth is BLE only and absent from WebView | [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Bluetooth) |
| WebUSB on Chrome Android since version 61; needs HTTPS and a user gesture | [Chrome docs](https://developer.chrome.com/docs/capabilities/usb) |
| Capacitor community Bluetooth plugin: "only supports Bluetooth Low Energy, not Bluetooth serial / classic" | Context7 `/capacitor-community/bluetooth-le` |
| A TWA renders in the user's browser, same as in that browser; Chrome falls back to a Custom Tab if TWA is unsupported | [Chrome TWA docs](https://developer.chrome.com/docs/android/trusted-web-activity) |
| Sunmi built-in printers are exposed as a virtual Bluetooth device ("InnerPrinter") taking ESC/POS | [Sunmi docs](https://file.cdn.sunmi.com/SUNMIDOCS/SunmiPrinter-Developer-Docs-1-1.pdf), [gitee](https://gitee.com/idkook/Xamarin.BluetoothPrinter) |

How competitors handle printers they do not sell:

| Vendor | Approach | Source |
|---|---|---|
| Loyverse | Tested list (Star, Epson TM-P20, Sunmi, iMin) plus "try any ESC/POS printer with Epson-compatible commands"; pair in Android settings first | [Supported printers](https://help.loyverse.com/help/supported-printers), [Bluetooth setup](https://help.loyverse.com/help/bluetooth-receipt-printer) |
| Square | Compatibility list per device; Android: no Bluetooth accessories, USB via OTG, Ethernet | [Printer compatibility](https://squareup.com/compatibility/accessories/receipt-printers), [help 5509](https://squareup.com/help/au/article/5509) |
| Shopify POS | Supported list of Star and Epson; one Bluetooth printer per device | [Supported printers](https://help.shopify.com/en/manual/sell-in-person/hardware/receipt-printers/supported-receipt-printers) |
| Vyapar | Native app; thermal 2, 3, 4 inch; sells own-brand 58 and 80 mm printers; paper width setting | [Connect guide](https://vyaparapp.in/guides/how-to-connect-my-printer-with-vyapar), [hardware](https://vyaparapp.in/hardware/thermal-printer) |
| Swipe | Native app; 2 or 3 inch width setting | [Swipe community](https://community.getswipe.in/t/how-to-change-the-printer-width-to-3-or-2-inches-for-the-thermal-print-in-mobile/1633) |

### Device table

| Device class | Common Indian models | Connection | Works from PWA (Chrome)? | Works from native wrapper? | Our support plan |
|---|---|---|---|---|---|
| 58 mm Bluetooth receipt printer | ATPOS H-58BT, F2C CX58B (about ₹2,220), Niyama BT-58 (about ₹1,600 bulk), Milestone MPT-II, Hoin H58 ([Business Insider](https://www.businessinsider.in/tech-buying-guides/best-thermal-printer-in-india/amp_articleshow/87305008.cms), [Flipkart F2C](https://www.flipkart.com/f2c-58mm-bluetooth-thermal-receipt-printer-black-portable-pos-mobile/p/itm4eeb461af7eee), [Moglix](https://www.moglix.com/niyama-bt-58-58mm-wireless-bluetooth-thermal-printer/mp/msn8klprzywr5v)) | Mostly Bluetooth Classic SPP; some dual mode with BLE (inference, check each) ([dev.to dual-mode](https://dev.to/ble_voice/solution-for-thermal-printers-using-the-kt6368a-dual-mode-bluetooth-chip-module-33hm)) | Yes via Web Serial SPP on recent Chrome; BLE models also via Web Bluetooth. Untested | TWA: same as Chrome (untested). Capacitor/WebView: only with a native SPP plugin | Tier 1. Buy 3 models, test, publish list |
| 80 mm Bluetooth or USB printer | Retsol RTP-81, Shreyans KP306, PeriPeri 3 inch ([Flipkart](https://www.flipkart.com/shreyans-kp306-80mm-low-cost-thermal-receipt-printer-bluetooth-interface-3-inch/p/itmc1f8bec82c564)) | Bluetooth Classic, USB | Bluetooth as above; USB via WebUSB or wired Web Serial (untested on OTG) | Yes with plugin | Tier 1 for one model, tier 2 rest |
| LAN or Wi-Fi printer | Epson TM-T82, Star, Xprinter LAN | TCP 9100 | No. Browsers cannot open raw TCP sockets | Yes | Tier 3: helper print app or later native path |
| Android POS with built-in printer | Sunmi V2/T2, iMin | Virtual Bluetooth "InnerPrinter" | Probably via Web Serial SPP (inference, test) | Yes via vendor SDK | Tier 2: test one Sunmi |
| Barcode scanner, USB or Bluetooth | Any HID scanner (TVS, Honeywell, Chinese 1D/2D) | HID keyboard mode | Yes, as keyboard input | Yes | Tier 1: keyboard-wedge listener |
| Phone camera scanning | Any phone | Camera | Yes: BarcodeDetector or zxing-wasm | Yes | Tier 1 |
| Cash drawer | RJ11 drawer on printer | Printer kick pulse (ESC p) | Yes, through the printer | Yes | Tier 2 |
| Weighing scale | RS232 or USB-serial scales | Serial | Wired Web Serial on Chrome 148+ (untested) | Yes | Later. Manual weight entry in v1 |
| A4 printer | Any home printer | Android print service | Yes via `window.print()` and PDF | Yes | Tier 1 for invoices |
| Card terminal | Pine Labs, Paytm, PhonePe devices | Vendor SDK | No | Only with vendor SDK | Not supported. Cashier marks "Card" |
| iPhone or iPad | Any | n/a | No Web Bluetooth or Web Serial on iOS (inference from MDN support tables) | Capacitor plus BLE plugin | Not in v1. Print via share sheet |

### Print fallback ladder

| Order | Path | When |
|---|---|---|
| 1 | Web Serial to paired Bluetooth SPP printer | Default on Chrome Android |
| 2 | Web Bluetooth to BLE printer | Printer exposes a writable GATT service |
| 3 | WebUSB or wired Web Serial | USB printer on OTG |
| 4 | Helper print app via intent link (open-source `open-escpos-print-service` style) | Browser lacks the API, LAN printer, or WebView ([GitHub](https://github.com/farminos/open-escpos-print-service)) |
| 5 | Share bill as image or PDF to WhatsApp, or `window.print()` | Always available |

## App shell recommendation

| Option | Bluetooth Classic | BLE | USB | Play Store | Verdict |
|---|---|---|---|---|---|
| PWA in Chrome | Yes (Web Serial) | Yes | Yes | No | Primary |
| TWA via Bubblewrap | Same as Chrome if Chrome renders it (untested) | Same | Same | Yes | Play listing |
| Capacitor | Needs native SPP plugin | Plugin | Plugin | Yes | Only for iPad later |
| React Native, Flutter | Native | Native | Native | Yes | Rewrite. No |

Recommendation: one web codebase. Ship as PWA, list on Play as a TWA. Test early that the TWA renders in Chrome on phones whose default browser is Samsung Internet, because the TWA uses the user's browser ([Chrome docs](https://developer.chrome.com/docs/android/trusted-web-activity)). If printing fails there, show "Open in Chrome" for printer setup. Keep the helper-print-app fallback so no shop is stuck. Reconsider a thin native layer only if more than about 10% of field shops cannot print (threshold is our assumption).

## Multi-tenant architecture

| Area | Design | Source |
|---|---|---|
| Isolation | One Durable Object per shop holds its SQLite. No shared tables for shop data. Shop id derives from the signed-in account, never from the client | [DO limits](https://developers.cloudflare.com/durable-objects/platform/limits/) |
| Tenant index | D1 table: shop id, owner phone, plan, renewal date, DO id. Needed because DOs cannot be listed | [D1 limits](https://developers.cloudflare.com/d1/platform/limits/) (10 GB per DB, 30-day Time Travel) |
| Backups | Device copy; DO point-in-time restore 30 days; nightly snapshot per shop to R2 kept 8 years | [SQLite storage API](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/), [R2 pricing](https://developers.cloudflare.com/r2/pricing/) |
| Export | Owner can download all bills (CSV, JSON), GSTR-1 JSON, Tally XML at any time, on any plan | Plan goal "data never held hostage" |
| Data location | DO jurisdictions are `eu`, `us`, `fedramp` only; India gets the `apac` hint, best effort | [DO data location](https://developers.cloudflare.com/durable-objects/reference/data-location/) |
| Uptime | Selling never depends on our servers (offline-first). Promise "best effort 99.9% for sync" with no money credits. Cloudflare Workers SLA is a 99.99% commercially reasonable effort, credits only; plan eligibility unclear | [Workers SLA](https://www.cloudflare.com/workers-service-level-agreement) |
| Rival promises | Zoho publishes 99.9% for some products, none found for POS; Shopify standard plans have no public SLA (unverified) | [Zoho CRM SLA](https://help.zoho.com/portal/en/kb/crm/getting-started/articles/zoho-crm-uptime-sla-and-availability) |

### Cost per shop (estimate)

Assumptions: average paid shop 1,000 bills a month, 10 SQLite rows written per bill, 5 sync calls per hour while open, 25 MB stored per year. Prices: Workers Paid $5 base ([pricing](https://developers.cloudflare.com/workers/platform/pricing/)), DO requests $0.15 per million after 1M, rows written $1 per million after 50M, storage $0.20 per GB-month after 5 GB ([DO pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)), R2 $0.0185 per GB-month from 2027 ([R2](https://developers.cloudflare.com/r2/pricing/)).

| Shops | Rows written / month | Stored after a year | Rough cloud bill / month | Per shop / month |
|---|---|---|---|---|
| 1,000 | 10M (inside included 50M) | 25 GB | About $10 (₹880) | About ₹0.9 |
| 10,000 | 100M | 250 GB | About $130 (₹11,400) | About ₹1.1 |
| 100,000 | 1B | 2.5 TB | About $1,300 (₹1.1 lakh) | About ₹1.1 |

Risk: an always-open plain WebSocket bills duration (128 MB x wall time). Eight open hours a day is about 108,000 GB-s per shop a month, about $1.35 per shop (estimate). Use HTTP sync or the Hibernation API.

### What breaks at scale

| Shops | What breaks | Fix |
|---|---|---|
| 1,000 | Support load; printer variety; OTP past Firebase's 10 free a day | WhatsApp macros, tested-printer list, MSG91 with DLT |
| 1,334 paid | GST registration threshold (₹20 lakh) | Register, GST-inclusive price, tax invoices |
| 10,000 | Schema changes across 10k DOs; free-tier abuse (many accounts per phone); per-shop debugging | Migrate on wake with version field; one free shop per phone number and device; per-shop logs |
| 100,000 | Staged rollouts, backup job runtime, DPDP deletion requests at volume, support staff | Canary by shop cohort, R2 lifecycle rules, self-serve delete and export, tiered support |

## Billing and tax

| Item | Fact | Source | Our choice |
|---|---|---|---|
| Razorpay standard | ₹0 setup; UPI zero MDR but 2% platform fee plus 18% GST on the fee; cards 2% | [Razorpay pricing](https://razorpay.com/pricing/) | About ₹35 per ₹1,499 sale (estimate) |
| Razorpay Subscriptions | Cards 0.9% plus platform fee; UPI and e-mandate "on request" | Same | Quote needed |
| Cashfree UPI Autopay | ₹7.5 plus ₹15 per mandate creation or presentation at ₹1,000 and above | [Cashfree charges](https://www.cashfree.com/payment-gateway-charges/) | About ₹22.5 a year per shop, cheapest autopay found |
| UPI Autopay limit | Up to ₹15,000 per debit without AFA; ₹1 lakh for listed categories | [RBI framework 2026](https://www.rbi.org.in/scripts/FS_Notification.aspx?Id=13374), [Cashfree docs](https://www.cashfree.com/docs/payments/subscription/upi-autopay) | ₹1,499 fits |
| Pre-debit notice | Issuer sends at least 24 h before, with merchant, amount, date, mandate ref; customer can opt out or cancel any time with AFA | [RBI framework 2026](https://www.rbi.org.in/scripts/FS_Notification.aspx?Id=13374) | Also send our own reminder 7 days before |
| Play billing need | Business productivity software must use Play billing if sold in app; no steering to other payment | [Play payments policy](https://support.google.com/googleplay/android-developer/answer/9858738) | No buy flow in TWA |
| Play fee India | 15% tier on first $1M; user choice billing cuts 4% (so 11% plus our gateway). New 10% structure reaches rest of world by September 2027 (reported) | [Service fees](https://support.google.com/googleplay/android-developer/answer/112622), [India UCB](https://support.google.com/googleplay/android-developer/answer/13306652), [Android blog](https://android-developers.googleblog.com/2026/06/play-expanded-billing.html), [TechCrunch](https://techcrunch.com/2026/03/04/google-settles-with-epic-games-drops-its-play-store-commissions-to-20/) | Revisit when India gets the new fees |
| TWA Play billing | Possible via Digital Goods API and Payment Request, Bubblewrap `playBilling` flag | [Chrome docs](https://developer.chrome.com/docs/android/trusted-web-activity/receive-payments-play-billing) | Not used in v1 |
| GST rate on our plan | 18%; SAC 997331 (licence to use software) or 9983 family, sources differ | [India Briefing](https://www.india-briefing.com/news/gst-compliance-for-saas-and-cloud-computing-in-india-explained-39021.html), [GST Council IT FAQ](https://gstcouncil.gov.in/sites/default/files/2024-02/sectoral-faq-it-ite.pdf) | CA to confirm SAC |
| Registration | Inter-state service suppliers under ₹20 lakh (₹10 lakh special-category states) exempt | [GSTZen 10/2017-IT](https://gstzen.in/a/integrated-tax-notification-102017-seeks-to-exempt-persons-making-inter-state-supplies-of-taxable-services-from-registration-under-section-232.html) | Unregistered until then |
| B2B vs B2C | Registered shops want our GSTIN invoice for input credit; place of supply is recipient's GSTIN state for B2B | [India Briefing](https://www.india-briefing.com/news/gst-compliance-for-saas-and-cloud-computing-in-india-explained-39021.html) | Ask GSTIN at checkout, optional |
| Consumer rules | Dark patterns guidelines ban subscription traps: hard cancel, silent trial-to-paid, auto-debit to get a free plan | [CCPA guidelines](https://consumeraffairs.nic.in/sites/default/files/file-uploads/latestnews/Draft%20Guidelines%20for%20Prevention%20and%20Regulation%20of%20Dark%20Patterns%202023.pdf), [Mondaq](https://www.mondaq.com/article/1844140/ccpas-guidelines-on-dark-patterns-an-overview) | Free plan needs no payment details; one-tap cancel |

Cheapest compliant path: website checkout, one-time UPI through Cashfree or Razorpay (compare quotes), reminders at 30, 7 and 1 day, renewal is one tap. Add UPI Autopay as opt-in once 1,000 shops pay. Price ₹1,499 shown inclusive of any GST from the day we register.

## Free tier design

| Rule | Detail | Why |
|---|---|---|
| Free forever | 300 bills a month, 1 phone, all shop types and modules, GST bills, UPI QR, print, WhatsApp share | Flexibility is not a paywall (plan); 6x Zoho's free 50 |
| Paid | Unlimited bills, up to 3 phones, staff PINs, cloud sync between phones, 8-year cloud history | Pay for scale, not for features |
| Never paid | Viewing past bills, export, refunds of existing bills, close day, GST summary for the CA | Records are the shop's legal duty; holding them hostage breaks trust |
| Counting | Bills in a calendar month; refunds do not count | Simple to explain |
| Warnings | Day screen only, at 80% and 100%. Never mid-sale | Plan rule "nothing asks mid-sale"; Vyapar pop-up complaints |
| At the cap | Sale in progress always completes. Grace of 50 more bills, then new bills wait for the 1st or a plan. Owner can pay by UPI in under a minute | Avoid stopping a counter at rush hour |
| Trial | No separate trial. Free is the trial | One less state |
| Lapsed paid shop | Falls back to Free: one phone keeps selling within 300 bills, others go read-only, data kept 8 years | Downgrade never deletes |
| Reminders | In app on Day screen, WhatsApp 30/7/1 days before renewal | Consumer rules and fewer surprise lapses |
| Abuse | One free shop per phone number; device fingerprint soft check | Cost control at 10k+ |

Benchmarks: 3% to 5% of new free accounts paying within 6 months is "good" for self-serve freemium, 6% to 8% "great" ([Lenny's Newsletter](https://www.lennysnewsletter.com/p/what-is-a-good-free-to-paid-conversion)). A 2026 ChartMogul report puts the median at 8% ([ChartMogul](https://chartmogul.com/reports/saas-conversion-report/)). No Indian SMB number was found. Plan on 3%: 10,000 free shops gives about 300 paid, about ₹4.5 lakh a year (estimate).

Note on the 300 cap (inference): a kirana at 40 bills a day passes 300 in about 8 days, so busy shops meet the paywall early; tiny shops stay free. Watch the share of shops that hit the cap in month one.

## Compliance checklist

| # | Duty | Applies to us how | Deadline | Source |
|---|---|---|---|---|
| 1 | Keep GST books 72 months from the annual return due date; longer if a case is pending | Our store holds the shop's records; keep 8 years to cover the latest bills of each year | Now | [caclubindia](https://www.caclubindia.com/articles/how-long-must-you-keep-your-books-of-accounts-under-gst-54470.asp), [CBIC Rule 56](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/rules/cgst_rules/active/chapter7/rule56_v1.00.html) |
| 2 | No erasing GST entries; electronic records keep a log of edits and deletions (Rule 56(8)) | Append-only bills and an item/price change log already planned | Now | [taxguru](https://taxguru.in/company-law/audit-trail-compliance-rule-3-1-rule-11-practitioners-guide.html) |
| 3 | MCA audit trail: companies' accounting software must log every change, cannot be disabled (since 1 Apr 2023) | Only shops that are companies; proprietors are outside (one source). Our log covers both | Now | [ICAI journal](https://cajournal.icai.org/article-details/audit-trail-requirements-responsibilities), [taxguru](https://taxguru.in/company-law/audit-trail-compliance-rule-3-1-rule-11-practitioners-guide.html) |
| 4 | DPDP: we are a fiduciary for owner and staff data, a processor for the shop's customer data (udhar names, phones) | Privacy notice, consent for owner data, processor terms in our ToS | 13 May 2027 | [Taxmann](https://www.taxmann.com/post/blog/personal-data-breach-intimation-rule-7-dpdp), [Mondaq](https://www.mondaq.com/india/data-protection/1708164/digital-personal-data-protection-rules-2025-notified) |
| 5 | DPDP breach: notify affected people without delay; Board report within 72 h | Runbook, contact list, message templates | 13 May 2027 | [Rule 7](https://dpdpa.com/dpdparules/rule7.html) |
| 6 | DPDP logs kept at least 1 year; reasonable security safeguards | Access logs per shop | 13 May 2027 | [Legal500](https://www.legal500.com/intelligence/india/privacy/a-closer-look-at-the-dpdp-rules-2025) |
| 7 | DPDP erasure when purpose ends or consent withdrawn, unless another law requires keeping | GST retention beats erasure for bills; delete owner profile on request after export | 13 May 2027 | [Taxmann retention](https://www.taxmann.com/post/blog/data-retention-erasure-dpdp-act) |
| 8 | Cross-border transfer allowed unless a country is notified; none notified | Cloudflare storage outside India is allowed today | Watch | [Taxmann](https://www.taxmann.com/post/blog/cross-border-data-transfers-under-the-dpdp-act/) |
| 9 | CERT-In: report listed incidents within 6 hours; keep ICT logs 180 days (FAQ allows outside India if produced on request; disputed) | Applies to body corporates; logging and incident process | Now | [PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=1820904), [Linklaters](https://www.linklaters.com/en/insights/blogs/digilinks/2022/may/india-new-and-onerous-cyber-security-framework-and-breach-reporting-obligations) |
| 10 | Dark patterns: no subscription traps, clear renewal notice | Checkout and cancel flows | Now | [Mondaq](https://www.mondaq.com/article/1844140/ccpas-guidelines-on-dark-patterns-an-overview) |
| 11 | RBI e-mandate rules | Gateway and bank handle; we show clear terms | When autopay ships | [RBI framework 2026](https://www.rbi.org.in/scripts/FS_Notification.aspx?Id=13374) |
| 12 | Terms of service | Plan, limits, no SLA credits, data export and deletion, processor clause, grievance contact | Before launch | Inference from items 4 to 10 |

What a CA needs from us:

| Need | We give |
|---|---|
| Sales register by month with GST split | GST summary screen and CSV |
| GSTR-1 data (B2B, B2CS, HSN, credit notes, document series) | GSTR-1 JSON and CSV |
| Proof bills were not altered | Append-only ledger plus edit log export |
| Records for 6 to 8 years | Read-only access and export on any plan |
| Tally users | Tally XML import file ([Tally help](https://help.tallysolutions.com/import-data-from-xml-or-json/)) |

## Support and onboarding

| Part | Recommendation | Evidence |
|---|---|---|
| Setup | 3 questions (already planned); sell within 2 minutes; printer pairing as its own guided step with a test print | Plan; printer complaints in market doc |
| Channel | WhatsApp Business number, human replies, saved answers. Move to Cloud API when volume needs it; customer-started service conversations are free on the platform | [Meta pricing](https://developers.facebook.com/docs/whatsapp/pricing) |
| Hours | Mon to Sat 9 to 9, Sun shorter, like Vyapar | [Vyapar FAQ](https://vyaparapp.in/faq) |
| Language | Hindi and English at launch; add Tamil, Telugu, Marathi, Bengali by demand. Khatabook ships 12 Indian languages | [Khatabook App Store](https://apps.apple.com/in/app/id1488204139), [afaqs](https://www.afaqs.com/news/mktg/khatabook-aims-to-digitise-certain-services-for-micro-small-and-medium-sized-enterprises) |
| Video | 30-second vertical videos per task (pair printer, first bill, close day, renew), Hindi voice | Vyapar runs a video library ([videos](https://vyaparapp.in/videos/how-to-use-vyapar-app-for-billing)) |
| In-app help | One "Help" row in Store: search, videos, WhatsApp button that pre-fills shop id and app version | Inference |
| Diagnostics | "Send report" bundles printer model, Chrome version, last errors; no bill data | Inference |
| Status | Public status page; offline banner in app explains selling still works | Inference |
| No field sales | Referral: one free month per paying shop referred; CA partners get a free dashboard | Inference |

## What changes in our plan

| Plan item now | Change | Reason |
|---|---|---|
| "Records kept 6 years" | Keep 8 years | GST 72 months from annual return due date |
| Free plan: "300 bills a month, one phone" | Add: history, export, refunds, close day and GST summary never locked; 50-bill grace; warnings only on Day screen | Trust, consumer rules, no mid-sale prompts |
| Paid plan ₹1,499 | Sold on our website only; GST-inclusive once registered | Play billing fee; GST threshold |
| Phase 11 "Play Store wrapper" | TWA with no purchase flow; test Samsung-default phones | Play policy; TWA uses the default browser |
| Phase 4 printing | Web Serial SPP as first path; buy 3 Bluetooth 58 mm, one 80 mm, test one Sunmi; publish tested list | BYOD means the list is our "hardware program" |
| Phase 8 cloud | HTTP sync or Hibernation API; D1 tenant index; nightly R2 snapshot; migrate on wake | Cost per shop and DO listing limit |
| Phase 0 decisions | Add CA check on SAC code and GST registration timing; lawyer review of ToS and DPDP roles | Open items below |
| Launch | Incident runbook (CERT-In 6 h, DPDP 72 h), privacy notice, grievance contact | Compliance checklist |

## Open questions

| # | Question | Who | Why it matters |
|---|---|---|---|
| 1 | SAC code for our plan (997331 vs 9983xx) and whether to register before ₹20 lakh | CA | Invoice wording, B2B input credit |
| 2 | Does Rule 56(8) edit log plus our append-only ledger satisfy auditors for company shops (MCA Rule 3(1))? | CA | Sales to private limited shops |
| 3 | Our DPDP role split (fiduciary vs processor) and ToS wording; deletion vs GST retention | Lawyer | Mandatory from 13 May 2027 |
| 4 | Can a TWA with no buy button and a website plan pass Play review in India? | Play policy check, lawyer | Listing rejection |
| 5 | CERT-In log location: is storing logs on Cloudflare outside India acceptable for us? | Lawyer | 180-day log rule |
| 6 | Web Serial SPP printing on Android Chrome: which version is the floor, does reconnect work after app restart? | Hardware test | First-print success |
| 7 | Do ATPOS H-58BT, F2C CX58B, Niyama BT-58 expose SPP, BLE or both? | Hardware test | Which path is default |
| 8 | Does a TWA print when Samsung Internet is the default browser? | Hardware test | Large Samsung share in India (unverified) |
| 9 | Does Sunmi InnerPrinter print through Web Serial? | Hardware test | Shops with Android POS terminals |
| 10 | WebUSB and wired Web Serial with OTG receipt printers on cheap phones | Hardware test | USB-only printers |
| 11 | Razorpay vs Cashfree quote for one-time UPI and for UPI Autopay at our volume | Vendor quote | ₹20 to ₹35 per shop a year |
| 12 | Is 300 bills the right cap? Share of shops hitting it in month one | Field test | Conversion vs goodwill |
