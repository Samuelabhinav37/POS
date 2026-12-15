# POS engineering breakdown

2026-12-15. Follows [market](2026-12-15-pos-market.md), [flexible and pricing](2026-12-15-pos-flexible-and-pricing.md) and [screens and structure](2026-12-15-pos-screens-and-structure.md). Those cover praise, hate, pricing, module map and the screen list. This one splits the build into 13 subsystems, shows how reference products do each one from their own docs, and picks the simplest approach that works for us.

## Summary

1. The whole product is one local database on the phone plus a pure pricing function. Bills are append-only, stock is a list of movements, and the server only relays and backs up. That removes most sync conflicts before they exist.
2. Modules are a fixed list in our own code, not plugins. Each module fills named slots (Sell view, item field, cart action, pay option, bill block), like Shopify's tile, action and block targets, but without a public API.
3. Money is integer paise. Tax is a pure function with golden tests: tax-inclusive by default, CGST and SGST as halves, rupee round-off as its own line, like Odoo's rounding line.
4. Receipts are drawn to a canvas and sent as a raster image over Web Serial, Web Bluetooth or WebUSB. That fixes Hindi and regional text on cheap printers, which is a known failure in rival apps.
5. v1 stack: Preact PWA, IndexedDB, own op-log sync to one Cloudflare Durable Object per store, R2 for backups. Estimated server cost is about ₹2 per store per month at kirana volumes.

## Method

| Item | Detail |
|---|---|
| Sources | Vendor developer docs and help centres (Square, Shopify, Loyverse, Odoo source on GitHub, Razorpay, PhonePe), CBIC rule text, Chrome and MDN docs, SQLite docs, library READMEs, Cloudflare pricing pages |
| Not repeated | Product praise and hate, pricing models, screen list. Linked instead |
| Limits | NPCI's UPI linking spec PDF could not be text-extracted here; parameters come from Google Pay's developer page and an NPCI circular. Shopify's offline page was read as a summary only. Cost figures are this team's estimates from list prices, not measured. Tax notes are a reading of the rules, to be checked with a CA |

## Subsystem map

| # | Subsystem | Owns | Talks to |
|---|---|---|---|
| 1 | Store config + modules | Store type, module list, slots | Every screen |
| 2 | Catalog | Items, variants, units, add-ons, batches, serials, barcodes | Sell, Items, Stock |
| 3 | Cart + pricing | Lines, discounts, tax, round-off | Sell, Bills, Receipts |
| 4 | Payments | Cash, UPI, split, udhar, optional gateway | Pay sheet, Bills, Day |
| 5 | Bills ledger | Numbering, refunds, voids, held bills, audit | Bills, Day, Sync |
| 6 | Receipts + printing | Layout, ESC/POS, transports, share | Done screen, KOT |
| 7 | Offline storage + sync | Local DB, op log, backup | Everything, Backend |
| 8 | Devices + hardware | Scanner, camera, drawer, scale, kitchen printers | Sell, Printing |
| 9 | Auth, staff, security | Owner account, device pairing, PIN, backup keys | Lock, Store |
| 10 | Reports + day close | Rollups, cash count, exports | Day |
| 11 | i18n | UI strings, number format, receipt fonts | All UI, Receipts |
| 12 | App shell + performance | Framework, PWA, budgets | All |
| 13 | Backend | Account, relay, backup, licence | Sync, Auth |

## 1. Store config + module system

| How refs do it | Weakness / user pain | Our approach (simplest that works) | Risk |
|---|---|---|---|
| Square ships one app with preset modes (Retail, Quick service, Bookings and more); a mode is a bundle of device settings and modes cannot be mixed ([help](https://squareup.com/help/us/en/article/8458-use-modes-with-square-point-of-sale)) | A cafe selling packed goods has to switch modes. Wrong mode can start a paid trial (see [pricing doc](2026-12-15-pos-flexible-and-pricing.md#tactics-people-hate-and-praise)) | Store type only seeds `modules: string[]`. Any module can be added or removed later. Mixing is allowed | Too many switches if owners add everything |
| Shopify POS UI extensions render only into fixed targets: one tile target (`pos.home.tile.render`), action targets per screen (cart line, customer, order, product, post-purchase) and block targets ([targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets)) | Needs a public API, review and versioning | Same slot idea, internal only: `sell.view`, `item.field`, `cart.action`, `cart.line`, `pay.option`, `bill.block`, `day.row`, `store.row`. Each module is a plain object that fills slots | Slots chosen too early may not fit later modules |
| Odoo `pos.config` has `module_*` booleans; saving one installs a whole module, e.g. `module_pos_restaurant` "Is a Bar/Restaurant". Some cannot change while a session is open ([source](https://github.com/odoo/odoo/blob/18.0/addons/point_of_sale/models/pos_config.py)) | Server-side install, admin rights, session restarts | Modules are code already in the app, lazy-loaded as chunks. Turning one on is a config write, no reload | Bundle grows with every module; must stay lazy |
| Odoo also has many small `iface_*` and feature flags (cash drawer, scale, tips product, cash rounding, line discounts) on one config ([source](https://github.com/odoo/odoo/blob/18.0/addons/point_of_sale/models/pos_config.py)) | Dozens of flags confuse owners | Two levels only: about 11 modules the owner sees, and a few settings inside each module's own screen | Edge needs pushed into "settings inside module" |
| Loyverse switches features in web Back Office, Settings, Features ([help](https://help.loyverse.com/help/setting-your-shop-loyverse-back)) | Needs internet and a second surface | Store screen in the same app, works offline, owner PIN | None |

Module record shape: `id`, `requires` (e.g. Batch needs Stock), `slots`, `itemFields`, `setupScreen`. Dependencies are checked on switch-on. Turning a module off hides UI only; data stays.

## 2. Catalog data model

| How refs do it | Weakness / user pain | Our approach | Risk |
|---|---|---|---|
| Square Catalog is one `CatalogObject` with a `type`: ITEM, ITEM_VARIATION, CATEGORY, TAX, DISCOUNT, MODIFIER_LIST, MODIFIER, MEASUREMENT_UNIT, ITEM_OPTION, ITEM_OPTION_VAL and more. Each object has `version` for optimistic concurrency and `is_deleted` for soft delete ([reference](https://developer.squareup.com/reference/square/objects/CatalogObject)). Up to 250 variations per item ([docs](https://developer.squareup.com/docs/catalog-api/what-it-does)) | Very general; many object kinds for a small shop | Typed tables, not one generic object: Item, Variant, AddonGroup, Addon, Category, Barcode, Batch, Serial. Keep Square's two good ideas: `version` per row and soft delete | Typed tables need migrations as modules grow |
| Shopify variant: price, sku, selectedOptions, inventoryItem; default cap 2048 variants per product; up to 20 barcodes per variant ([ProductVariant](https://shopify.dev/docs/api/admin-graphql/latest/objects/ProductVariant)) | Built for online catalogs | Every item has at least one Variant. A one-variant item shows no variant UI. Barcodes in their own table, many per variant | Owners rarely need many barcodes; table is cheap anyway |
| Odoo: product template is the parent, each attribute combination is a variant with its own stock; variant creation "Instantly, Dynamically, Never"; per-value price extra ([docs](https://www.odoo.com/documentation/18.0/applications/sales/sales/products_prices/products/variants.html)) | Combinatorial explosion (4 colours x 5 sizes = 20 rows) | Create variants only for combinations the owner ticks in a size x colour grid. Price per variant, not per value extra | Grid UI on a phone is fiddly |
| Loyverse item fields include `variants`, `option1_name` to `option3_name`, `sold_by_weight`, `track_stock`, `modifier_ids`, `barcode`, `tax_ids` ([API](https://developer.loyverse.com/docs/)) | One barcode field per variant; Vyapar users hate "one barcode, one price" ([market doc](2026-12-15-pos-market.md#vyapar)) | Up to 2 option names (size, colour). `unit` on Variant, not a boolean | Third option needed for rare shops |
| Vyapar adds Serial, Batch, Model, Size as optional item fields ([guide](https://vyaparapp.in/guides/how-to-add-item-batches-serial-numbers-in-vyapar)) | Fields appear for all items once on | Module fields appear only on items where the owner opened that row | None |

Rules:

| Rule | Why |
|---|---|
| Money in integer paise; quantity in integer thousandths (milli-units) | No float errors; 1.5 kg is 1500 |
| `unit` is one of pc, kg, g, l, ml, m. Price is per unit | Weight is just a unit, not a separate model |
| Stock is never a stored number. It is the sum of StockMove rows (in, sale, refund, adjust) | No counter conflicts across devices (see 7) |
| Batch has expiry and its own StockMoves. Sale picks nearest expiry unless changed | Pharmacy flow without a second inventory model |
| Serial is a row per unit with status in-stock or sold and the bill id | IMEI lookup for warranty |
| Item keeps `gstRate`, `hsn`, `cessRate` (default 0), `taxIncluded` | Tax engine needs nothing else |

## 3. Cart + pricing engine

| How refs do it | Weakness / user pain | Our approach | Risk |
|---|---|---|---|
| Square: discounts and taxes are order-level objects with scope `ORDER` or `LINE_ITEM`; lines reference them by `applied_taxes` and `applied_discounts` ([docs](https://developer.squareup.com/docs/orders-api/apply-taxes-and-discounts)). CreateOrder computes totals and snapshots original prices ([how it works](https://developer.squareup.com/docs/orders-api/how-it-works)) | Server computes; offline needs its own copy | One pure function `price(cart, store) -> totals`, same code on device and server. Bill stores the snapshot (prices, rates, totals) so later catalog edits never change old bills | Two copies of logic if server ever re-prices; we never re-price |
| Odoo cash rounding adds a separate rounding line; POS supports only "Add a rounding line" ([docs](https://www.odoo.com/documentation/18.0/applications/sales/point_of_sale/pricing/cash_rounding.html)). Config also has "Only apply rounding on cash" ([source](https://github.com/odoo/odoo/blob/18.0/addons/point_of_sale/models/pos_config.py)) | Extra line confuses some owners | Round-off to nearest rupee as a "Round off" line, on by default, shown small. Applies to every tender, so UPI and cash totals match | Some CAs prefer no round-off on UPI |
| CGST rule 46 requires on a tax invoice: taxable value after discount, rate and amount of each of central, State, integrated tax and cess, HSN, quantity and unit, place of supply for inter-State ([rule 46](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/rules/cgst_rules/active/chapter6/rule46_v1.00.html)) | Rivals print it, but the counter flow is slow | Engine outputs per line: taxable, CGST, SGST (or IGST), cess. Bill footer groups by rate | Misreading rules; needs CA review |
| HSN: 4 digits up to ₹5 crore turnover, 6 above ([Notification 78/2020](https://www.thomsonreuters.com/content/dam/ewp-m/documents/thomsonreuters/en/pdf/global-sourcing-procurement/notfctn-78-central-tax-english-2020.pdf)); the notification has a proviso for small B2C sellers | Owners do not know HSN codes | HSN optional per item, suggested from a small bundled lookup by category name | Wrong suggestion |
| GST slabs changed from 22 Sep 2025 (5%, 18%, 40%; compensation cess ended for most goods) ([GST Council](https://gstcouncil.gov.in/sites/default/files/2025-09/press_release_press_information_bureau_0.pdf), [PIB FAQ](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2163560)) | Hard-coded rates break on the next change | Rates are data (a small table shipped with the app, updatable). Cess stays a field, default 0 | Rate tables drift if app is not updated |

Calculation order (team choice, to confirm with a CA):

| Step | Detail |
|---|---|
| 1 | Line gross = unit price x qty (milli-units, rounded to paise half-up) |
| 2 | Line discount, then bill discount spread across lines by value (largest remainder so paise add up) |
| 3 | If tax-inclusive: taxable = net x 100 / (100 + rate); tax = net minus taxable. Else tax on top |
| 4 | Split tax into CGST and SGST halves; odd paisa goes to CGST. IGST only when a buyer GSTIN has a different state code |
| 5 | Round each tax amount to paise per line, sum per rate for the footer |
| 6 | Round-off line to the nearest rupee |

Golden tests: a fixed list of about 50 carts with expected totals checked by hand once, run on every change.

## 4. Payments

| How refs do it | Weakness / user pain | Our approach | Risk |
|---|---|---|---|
| Square split tender: authorize each payment with `autocomplete=false`, then `PayOrder` captures them; order completes only when payments equal `total_money`. Cash is also a payment record ([docs](https://developer.squareup.com/docs/orders-api/pay-for-orders)) | Vyapar users cannot record UPI plus cash on one bill ([market doc](2026-12-15-pos-market.md#vyapar)) | A bill has many Payment rows (method, amount, ref). Bill closes when the sum equals the total. Split is just two rows | None |
| UPI deep link: `upi://pay` with `pa` (payee VPA), `pn` (name), `am` (amount), `tr` (reference), `tn` (note), `cu=INR`, `mc` (merchant code) ([Google Pay India](https://developers.google.com/pay/india/api/android/in-app-payments)). NPCI's bank circular marks `pa` and `pn` mandatory, `tr` for dynamic QR, up to 35 chars ([NPCI circular](https://www.npci.org.in/PDF/npci/upi/circular/2017/Circular18_BankCompliances_to_enbaleUPIMerchantecosystem_0.pdf)) | No confirmation; cashier trusts the customer's screen or a soundbox | QR from `upi://pay?pa&pn&am&tr=<bill id>&cu=INR`. Cashier taps Paid. Status saved as `marked`, not `confirmed` | Fake payment screens. Soundbox is the practical check |
| Razorpay QR Codes API: `type=upi_qr`, `usage` single_use or multiple_use, `fixed_amount`, `payment_amount`, `close_by`; webhooks such as `qr_code.closed` ([create](https://razorpay.com/docs/api/qr-codes/create), [webhooks](https://razorpay.com/docs/webhooks/qr-codes)) | 2% platform fee on UPI after the intro offer ([pricing doc](2026-12-15-pos-flexible-and-pricing.md#payments-and-integrations-india)); needs internet | Paid extra, later. Server receives the webhook and pushes "confirmed" to the device | Merchant onboarding (KYC) is on the gateway |
| PhonePe offline integration: Dynamic QR via API, QR expires after 60 seconds; Static QR with a server-to-server callback on SUCCESS or FAIL ([dynamic FAQ](https://developer.phonepe.com/offline-integration/faqs/dynamic-qr-flow), [static QR](https://developer.phonepe.com/offline-integration/integrated-static-qr/introduction)) | Requires PhonePe merchant onboarding and internet | Later option. Static QR + callback fits shops that already have a PhonePe QR stand | Partner approval needed |
| Square idempotency keys: repeating the same request returns the first result instead of charging twice ([docs](https://developer.squareup.com/docs/build-basics/common-api-patterns/idempotency)) | Double taps and retries create duplicates | Every bill and payment gets a client-made id (UUID) at creation. Server ignores repeats | None |

Udhar is a payment method that creates a ledger entry for the customer. Repayment is a Payment row with no bill lines.

## 5. Bills ledger

| How refs do it | Weakness / user pain | Our approach | Risk |
|---|---|---|---|
| GST invoice number: consecutive, max 16 characters, one or multiple series, letters, digits, `-` and `/`, unique per financial year ([rule 46(b)](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/rules/cgst_rules/active/chapter6/rule46_v1.00.html)) | Two offline devices can pick the same next number | One series per device: `<device letter>/<FY>/<n>`, e.g. `A/2526/0001` (11 chars). Number is set at the moment of payment, never on held bills | Gaps if a device is lost; record the last number on device retire |
| Loyverse numbers receipts `1-1001`, the first digit being the POS device ([forum](https://loyverse.town/topic/4633-keep-receipt-number-with-new-machine/)); Loyverse API receipts have `receipt_type` SALE or REFUND and `refund_for` ([API](https://developer.loyverse.com/docs/)) | Refunds disabled offline in Loyverse ([help](https://help.loyverse.com/help/offline-work-of-pos)) | Same device prefix idea. Refunds work offline because they are new rows, not edits | Refund of a bill made on another device that has not synced yet; allow by bill number search only after sync, show why |
| Credit note must carry supplier details, serial number, date, recipient, the original invoice number and date, value and tax ([rule 53](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/rules/cgst_rules/active/chapter6/rule53_v1.00.html)) | Apps that edit the original bill lose the trail | Refund = credit note with its own series `<device>/CN/<FY>/<n>` linking to the original bill | None |
| Rule 46 proviso lets a seller skip a tax invoice for unregistered buyers who do not want one, issuing one consolidated tax invoice at day close ([rule 46](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/rules/cgst_rules/active/chapter6/rule46_v1.00.html)) | Few small apps use it | Later option for very busy counters: receipts for customers, one consolidated invoice per day. Off by default | Owners and CAs may not know the rule |
| Non-GST shops issue a bill of supply, which has no tax lines ([rule 49](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/rules/cgst_rules/active/chapter6/rule49_v1.00.html)) | Some apps force GST fields | Store GST off prints "Bill of supply" or a plain bill, no tax columns | Composition dealers need a specific line; check with CA |
| Odoo dedupes offline orders on sync by `pos_reference` plus a heuristic ([Trobz](https://trobz.com/insights/pos-recovery-session/), third party) | Heuristics miss | Dedupe by client UUID only | None |

Ledger rules: a paid bill never changes. "Cancel" makes a full credit note. Held bills are drafts with no number and can be deleted. Every change writes an AuditEvent (who, what, when, device).

## 6. Receipts + printing

| How refs do it | Weakness / user pain | Our approach | Risk |
|---|---|---|---|
| ReceiptPrinterEncoder (formerly EscPosEncoder, StarPrntEncoder) builds ESC/POS, StarLine and StarPRNT commands ([README](https://github.com/NielsLeenheer/ReceiptPrinterEncoder)). `image()` converts to black and white with threshold, Bayer, Floyd-Steinberg or Atkinson dithering, sizes rounded to multiples of 8; `pulse()` drives a cash drawer; `cut()` full or partial ([commands](https://github.com/NielsLeenheer/ReceiptPrinterEncoder/blob/main/documentation/commands.md)) | Text mode depends on printer code pages; Indic text prints as garbage on cheap printers ([market doc](2026-12-15-pos-market.md#cheap-play-store-pos-apps)) | Draw the receipt on a canvas (any font, any script), send it as a raster image. Text mode only as a fast path for English-only bills | Raster is slower over Bluetooth; keep width 384 dots (58 mm) or 576 (80 mm) and short receipts |
| WebBluetoothReceiptPrinter prints over Web Bluetooth; reconnecting to a known printer "is still behind a flag" ([README](https://github.com/NielsLeenheer/WebBluetoothReceiptPrinter)) | Cashier must pick the printer again after a restart | Prefer Web Serial (remembers granted ports) for Bluetooth Classic SPP printers; Web Bluetooth for BLE-only printers | Android support for Serial over Bluetooth is new (Chrome 138, see [flexible doc](2026-12-15-pos-flexible-and-pricing.md#app-shell-options)) |
| Web Serial RFCOMM: pass the SPP UUID `00001101-0000-1000-8000-00805f9b34fb` in `allowedBluetoothServiceClassIds` ([Chrome](https://developer.chrome.com/blog/serial-over-bluetooth)) | Most cheap 58 mm printers are Bluetooth Classic | Printer setup tries Serial first, then BLE, then USB. Test print button | Some printers pair oddly; keep a tested-printer list |
| WhatsApp click to chat: `https://wa.me/<number>?text=<urlencoded>`, number in international format without zeros or dashes ([WhatsApp FAQ](https://faq.whatsapp.com/5913398998672934)) | Loyverse users ask for WhatsApp share ([market doc](2026-12-15-pos-market.md#loyverse)) | Two buttons: WhatsApp text bill via `wa.me`, or PDF/image via the Web Share API ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share)) | Text link cannot attach a file; share sheet needs a tap |

One receipt template, rendered three ways: canvas raster (thermal), PDF (share, A4 option later), plain text (WhatsApp). KOT uses the same renderer with no prices.

## 7. Offline storage + sync

| How refs do it | Weakness / user pain | Our approach | Risk |
|---|---|---|---|
| Square offline card payments: sessions last 24 hours on some readers; uploads within 72 hours or payments expire; seller bears declines; close of day reporting does not work offline ([help](https://squareup.com/help/us/en/article/7777-process-card-payments-with-offline-mode)) | Offline is an exception mode with deadlines | Offline is the normal mode. Nothing expires; sync is a background copy | Devices that never sync risk loss; show a quiet "not backed up" count |
| Shopify POS: cash and manual payments work offline for all; sync and email receipts need internet; logging in, creating products and customers need internet ([offline](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/selling-offline), [features](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/selling-offline/offline-features)) | Can't add an item or customer mid-rush when the net drops | Every write works offline: items, customers, refunds | Edits on two devices to the same item; see rules below |
| Loyverse offline: receipts marked "Unsynced"; no sign out while unsynced; refunds disabled; new customers disabled; stock levels hidden; open tickets do not reach other devices ([help](https://help.loyverse.com/help/offline-work-of-pos)) | Refund and customer flows break exactly when needed | All of those work offline. Only cross-device views wait for sync | Multi-device open tables offline need LAN or wait |
| Odoo POS keeps orders in the browser and syncs after reconnect ([forum](https://www.odoo.com/forum/help-1/what-s-the-mechanism-of-pos-offline-283217)) | Duplicate recovery sessions ([Trobz](https://trobz.com/insights/pos-recovery-session/)) | Client UUIDs make re-sends harmless | None |
| Browsers: Chrome lets an origin use up to 60% of disk; best-effort data can be evicted LRU, all or nothing; persistent storage is evicted only by the user; Chrome grants `persist()` without a prompt based on engagement ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)) | Silent data loss is the worst failure (Khatabook complaint in [market doc](2026-12-15-pos-market.md#khatabook)) | Call `navigator.storage.persist()` after install. Show a warning until backup or persistence is on | Not granted on some phones; backup is the real safety net |

Library options:

| Option | What it is (from its docs) | Fit for v1 |
|---|---|---|
| IndexedDB + own op log | Browser store; we write a queue table and push it | Chosen. Smallest bundle, no wasm, enough for 10k items and a year of bills with daily rollups |
| SQLite WASM | `opfs` VFS needs COOP/COEP headers and a Worker, one handle per DB; `opfs-sahpool` needs no headers, fastest, single connection, browsers since March 2023 ([sqlite.org](https://sqlite.org/wasm/doc/trunk/persistence.md)) | Upgrade path if reports need SQL. Costs a wasm download on low-end phones |
| PowerSync | Writes go to client SQLite, then a FIFO upload queue (`ps_crud`) calls our `uploadData()` which hits our backend; downloads arrive by checkpoints ([client architecture](https://docs.powersync.com/architecture/client-architecture)) | Good shape, same as ours. Adds a service to run or pay for and a Postgres-style source DB |
| ElectricSQL | Read-path sync only: "Electric does not do write-path sync"; writes go through your API ([writes guide](https://electric.ax/docs/guides/writes)) | Not enough alone for offline-first writes |
| Replicache / Zero | Replicache is in maintenance mode, free, users told to move to Zero ([replicache.dev](https://replicache.dev/)) | Avoid Replicache. Zero not evaluated for offline-first writes |
| cr-sqlite (CRDT) | LWW, fractional index, observe-remove sets; counters "still being implemented"; README says main may not be stable ([GitHub](https://github.com/vlcn-io/cr-sqlite)) | Not needed. Our data barely conflicts |
| RxDB, Triplit | Not verified in this pass | Not evaluated |

Conflict cases and rules:

| Case | Rule |
|---|---|
| Two devices sell the last packet of Maggi | Both sales stand. Stock = sum of moves, so it shows -1 and a "count again" flag. A shop never refuses a sale over a stock number |
| Bill numbers | Per-device series (see 5). Never a shared counter |
| Two devices edit one item price | Last write wins per field, using `updatedAt` plus device id as tie-break. Old bills keep their snapshot |
| Item deleted on one device, sold on another | Soft delete; the sale keeps its snapshot; item hidden from Sell |
| Same customer added twice offline | Match by phone on sync, merge, keep both ids as aliases |
| Udhar balance | Derived from ledger rows, like stock. No stored balance |
| Open tables across devices offline | v1: tables live on one device (the counter). Waiter phones need the network. LAN sync is a later item |

Sync protocol: each device keeps an append-only op log `{id, deviceId, seq, table, rowId, op, data, at}`. Push sends ops after the last acknowledged seq. Pull asks for ops from other devices after a server cursor. Server stores ops in order and never merges business logic.

## 8. Devices + hardware

| How refs do it | Weakness / user pain | Our approach | Risk |
|---|---|---|---|
| Barcode scanners act as HID keyboards typing into the focused field ([flexible doc](2026-12-15-pos-flexible-and-pricing.md#hardware)) | Scans land in the wrong field | Global key listener on Sell: fast burst of keys ending in Enter = scan, routed to the cart even with no field focused | Very slow scanners look like typing; make the gap threshold a setting |
| `BarcodeDetector` is in Chrome on macOS, ChromeOS and Android, and Android needs Google Play Services ([Chrome](https://developer.chrome.com/docs/capabilities/shape-detection)); secure context, formats include ean_13, code_128, qr_code, check with `getSupportedFormats()` ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Barcode_Detection_API)) | Not on Windows or iOS Safari | Use it when present. Lazy-load a wasm decoder only on devices without it | Wasm decoder adds weight on rare paths |
| Cash drawer opens by a pulse from the printer's DK port ([Beagle](https://www.beaglehardware.com/howtoprogramcashdrawer.html)); encoder `pulse()` ([commands](https://github.com/NielsLeenheer/ReceiptPrinterEncoder/blob/main/documentation/commands.md)) | None | Pulse sent with cash receipts when "Drawer" is on | None |
| Odoo has `iface_electronic_scale` and print/scan via a proxy box ([source](https://github.com/odoo/odoo/blob/18.0/addons/point_of_sale/models/pos_config.py)) | Needs extra hardware | Scale via Web Serial on desktop Chrome only, per-brand parser, later. Phones type weight | Every scale brand differs |
| Kitchen printers: Odoo `is_order_printer` ([source](https://github.com/odoo/odoo/blob/18.0/addons/point_of_sale/models/pos_config.py)); Loyverse routes by category via open tickets ([help](https://help.loyverse.com/help/using-kitchen-printers)) | Printer setup is a common complaint | Each printer has a list of categories. KOT prints only lines for those categories. One printer = everything | Two Bluetooth printers on one phone may be flaky; LAN printers need a bridge from a browser |
| Square device profiles bundle settings per device ([help](https://squareup.com/help/us/en/article/8114-create-and-manage-device-profiles)) | Extra concept | Each device has a name, a letter (for bill series) and its printer settings. No profiles | None |

## 9. Auth, staff + PIN, security

| How refs do it | Weakness / user pain | Our approach | Risk |
|---|---|---|---|
| Square team passcode: a shared passcode tied to a permission set; it cannot track sales by person ([help](https://squareup.com/help/us/en/article/5822-set-up-team-member-passcodes)). Passcode can be required after each sale or after a timeout ([help](https://squareup.com/help/us/en/article/8357-require-passcodes-at-point-of-sale)) | Shared code loses who did what | One 4-digit PIN per person. Lock after each sale is optional; default is timeout on shared devices, never for a one-person shop | Staff share PINs anyway |
| Loyverse charges an add-on for employee management ([pricing](https://loyverse.com/en-us/pricing)) | Staff control behind a paywall | Staff and PINs free; three switches only (Refunds, Discounts, See totals), per [screens doc](2026-12-15-pos-screens-and-structure.md#store) | Owners may want more roles later |
| Loyverse blocks sign out while receipts are unsynced ([help](https://help.loyverse.com/help/offline-work-of-pos)) | Good guard | Same guard on "Remove this device" | None |

Choices:

| Part | Choice |
|---|---|
| Account | None needed to sell. Created only when the owner turns on backup or adds a second device. Sign-in by phone OTP or Google; choice open (cost of SMS) |
| Device pairing | Owner device shows a 6-digit code or QR; new device enters it; server binds device to store. Device gets its letter |
| PIN storage | PBKDF2 hash via Web Crypto, per-store salt, 5 wrong tries then 30 s wait |
| Local encryption | Not in v1. The key would sit on the same phone, so it adds little; Android device encryption covers a lost phone. Revisit for pharmacy data |
| Backup | Encrypted in transit and at rest on the server. Export file any time. Restore = pair a new device |

## 10. Reports + day close

| How refs do it | Weakness / user pain | Our approach | Risk |
|---|---|---|---|
| Square: close of day reporting does not work offline ([help](https://squareup.com/help/us/en/article/7777-process-card-payments-with-offline-mode)) | Close fails during outages | Day close is local and works offline | Multi-device totals are partial until sync; label "this phone" vs "all devices" |
| Loyverse: shift cash close is manual ([Capterra](https://www.capterra.com/p/150632/Loyverse-POS/)); free analytics limited to 31 days ([home](https://loyverse.com/en-us)) | Owners want simple counted vs expected | Expected cash = opening + cash sales - cash refunds +/- cash in/out. Owner types counted; difference shown | None |
| Odoo has `set_maximum_difference` and "Closing Entry by product" ([source](https://github.com/odoo/odoo/blob/18.0/addons/point_of_sale/models/pos_config.py)) | Accounting-heavy | Optional "warn if difference over ₹X" only | None |
| TallyPrime imports XML/JSON vouchers and Excel ([Tally help](https://help.tallysolutions.com/import-data-from-xml-or-json/)) | Accountants retype | Export CSV (bills, lines, tax by rate) in v1. Tally XML sales vouchers next | Tally ledger names differ per accountant; let them map once |

Aggregation: write a DayRollup row per device per day at each bill (totals by tender, by tax rate, item counts). Reports read rollups, not bills. Month = 30 rows, fast on any phone.

## 11. i18n

| How refs do it | Weakness / user pain | Our approach | Risk |
|---|---|---|---|
| Loyverse help exists in 16 languages ([help centre](https://help.loyverse.com/)), but no Indian language listed | English-only tools lose kirana owners ([market doc](2026-12-15-pos-market.md#pain-themes)) | English and Hindi at launch, both UI and bill. Strings in one JSON per language, ICU plurals | Translation quality; native reviewers needed |
| Non-English receipt text prints as garbage on Zobaze ([market doc](2026-12-15-pos-market.md#cheap-play-store-pos-apps)) | Code pages lack Indic scripts | Raster receipts (see 6). Font subset of Noto Sans Devanagari bundled for canvas | Font size adds weight; load per language |
| `Intl.NumberFormat('en-IN')` groups as lakh and crore ([MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat)) | Rivals mix 100,000 and 1,00,000 | Always `en-IN` grouping and ₹ sign, digits Latin by default, Devanagari digits as an option | None |
| Bill language and UI language set separately | Cashier reads Hindi, GST bill often needs English | Two settings: app language, bill language | None |

## 12. App shell + performance

| How refs do it | Weakness / user pain | Our approach | Risk |
|---|---|---|---|
| Shopify, Square, Loyverse ship native apps; Petpooja billing runs on Windows ([screens doc](2026-12-15-pos-screens-and-structure.md#per-product)) | Heavy installs; desktop screens squeezed onto phones | PWA first on Android Chrome, installable, same code on desktop Chrome | Owners trust Play Store more ([market doc](2026-12-15-pos-market.md#open-questions)) |
| PWA reach: Web Bluetooth, Web Serial over Bluetooth Classic (Chrome 138+ Android), WebUSB on Android Chrome; none on iOS Safari; Android WebView lacks Web Bluetooth ([flexible doc](2026-12-15-pos-flexible-and-pricing.md#app-shell-options)) | iPhone printing impossible from the web | Capacitor shell later for Play Store and iOS, with a native printer plugin behind the same print interface | Two print paths to test |
| Preact: "Fast 3kB React alternative with the same modern API" ([GitHub](https://github.com/preactjs/preact)) | React itself is heavier on low-end phones | Preact + signals, Vite, no UI kit, plain CSS with Gentle Monster tokens | Smaller ecosystem than React; we need few libraries |
| INP good at 200 ms or less, poor above 500 ms ([web.dev](https://web.dev/articles/inp)) | Counter lag at peak (Vyapar complaint, [market doc](2026-12-15-pos-market.md#vyapar)) | Our bar is tighter: tap on an item tile updates the cart in under 100 ms on a 3 GB Android | Measured only if we buy a real low-end phone |

Budgets (team targets):

| Budget | Target |
|---|---|
| JS for the Sell route, gzip | 80 KB or less; modules lazy |
| Cold start to Sell, installed PWA, 3 GB Android | Under 2 s |
| Tap to cart update | Under 100 ms |
| Charge to Done (UPI, marked paid) | Under 300 ms of app time |
| Catalog search over 10k items | Under 50 ms per keystroke (in-memory index) |
| Memory | Under 150 MB |

## 13. Backend

| How refs do it | Weakness / user pain | Our approach | Risk |
|---|---|---|---|
| Square, Shopify, Loyverse keep a cloud back office as the source of truth; Loyverse back office needs internet ([market doc](2026-12-15-pos-market.md#loyverse)) | Server outages stop owners | Server is a relay and backup. The phone is the source of truth for its own bills | Owner with a broken phone and no backup loses data; push backup hard |
| Cloudflare Workers Paid: $5/month minimum, 10M requests and 30M CPU ms included ([pricing](https://developers.cloudflare.com/workers/platform/pricing/)) | None | One Worker for API | Vendor lock-in; code kept plain so it can move |
| Durable Objects: 1M requests included then $0.15/M; SQLite storage 5 GB-month included then $0.20/GB-month; rows written 50M included then $1/M ([pricing](https://developers.cloudflare.com/workers/platform/pricing/)) | None | One Durable Object per store holds the op log in order. Single-threaded, so ordering is free | Hot store limits; far above kirana volumes |
| D1: 10 GB max per database, up to 1M databases, guidance to split per tenant ([limits](https://developers.cloudflare.com/d1/platform/limits/)); paid includes 50M rows written ([pricing](https://developers.cloudflare.com/d1/platform/pricing/)) | One big DB does not scale | D1 only for accounts, devices, licences (small, global) | None |
| R2: $0.0185/GB-month standard storage, free egress, Class A $4.50/M ([pricing](https://developers.cloudflare.com/r2/pricing/)) | None | Nightly compacted snapshot per store to R2; Durable Object keeps 90 days of ops | Restore path must be tested often |

Cost sketch per store (assumptions: 300 bills a day, one op row per bill about 2 KB, sync every few minutes):

| Item | Per store per month | Cost |
|---|---|---|
| Worker requests (push and pull every 3 min for 12 h) | About 14,400 | 10k stores = 144M, about $40 over the included 10M |
| DO requests (same calls reach the store object) | About 14,400 | 10k stores = 144M, about $20 |
| DO rows written (one per bill + small extras) | About 10,000 | 10k stores = 100M, about $50 over included |
| DO storage, 90 days of ops | About 55 MB | 10k stores = 550 GB, about $110 |
| R2 snapshots, one year | About 220 MB | 10k stores = 2.2 TB, about $40 |
| Total | | About $265 a month for 10k stores, about ₹2 per store per month at these assumptions; push less often when idle to cut requests |

## Mobbin UI references

See [2026-12-15-pos-mobbin-references.md](2026-12-15-pos-mobbin-references.md)

## Proposed v1 tech stack

| Layer | Pick | Reason |
|---|---|---|
| UI | Preact + @preact/signals | Small, React-like, fine-grained updates for the cart |
| Build | Vite, route-level code split | Each module a lazy chunk |
| Styling | Plain CSS variables from Gentle Monster tokens | No UI kit weight |
| Local DB | IndexedDB via a tiny wrapper (e.g. `idb`) in a Worker | No wasm, works on every Android Chrome |
| Search | In-memory prefix index built at start | Under 50 ms over 10k items |
| Pricing | Pure TS module, shared with server, golden tests | One truth for totals |
| Printing | ReceiptPrinterEncoder + own canvas renderer; Web Serial, Web Bluetooth, WebUSB transports | Indic text, all cheap printers |
| QR | Small QR encoder lib for `upi://` links | Offline, no gateway |
| Scan | HID listener; BarcodeDetector; lazy wasm fallback | Works on scanners and cameras |
| i18n | JSON strings + `Intl` | No framework needed |
| PWA | Service worker with precache of app shell | Opens with no network |
| Backend | Cloudflare Worker + Durable Object per store + D1 (accounts) + R2 (snapshots) | Cheap, ordered per store, no servers to run |
| Tests | Vitest for pricing and sync; Playwright on a real low-end Android | Money and data paths covered |
| Native later | Capacitor shell with a native printer plugin | Play Store, iOS printing |

## Data model sketch

| Entity | Key fields |
|---|---|
| Store | id, name, type, modules[], gstin, stateCode, gstOn, taxIncludedDefault, upiId, payeeName, billLang, uiLang, roundOff |
| Device | id, storeId, letter, name, lastBillNo, lastCnNo, printers[] |
| Staff | id, name, pinHash, canRefund, canDiscount, canSeeTotals |
| Category | id, name, sort |
| Item | id, name, categoryId, gstRate, hsn, cessRate, taxIncluded, optionNames[0..2], addonGroupIds[], trackStock, version, deleted |
| Variant | id, itemId, options[], price (paise), unit, cost, version, deleted |
| Barcode | code, variantId |
| AddonGroup / Addon | id, name, required, max / id, groupId, name, price |
| Batch | id, variantId, batchNo, expiry, mrp |
| Serial | id, variantId, serialNo, status, billId |
| StockMove | id, variantId, batchId, qty (milli, signed), kind (in, sale, refund, adjust), refId, at, deviceId |
| Customer | id, name, phone, aliases[] |
| LedgerEntry (udhar) | id, customerId, amount (signed paise), billId, paymentId, at |
| Bill | id (uuid), number, kind (sale, creditNote), refBillId, deviceId, staffId, customerId, lines snapshot, totals snapshot, status (held, paid), at |
| BillLine (inside Bill) | variantId, name, qty, unit, price, discount, taxable, cgst, sgst, igst, cess, hsn, batchId, serialId, addons[] |
| Payment | id, billId or customerId, method (cash, upi, udhar, card, other), amount, ref, state (marked, confirmed), at |
| CashMove | id, deviceId, amount, reason, at |
| DayClose | id, deviceId, date, expected, counted, diff, note |
| DayRollup | deviceId, date, byTender{}, byRate{}, billCount, itemCounts{} |
| Table / Kot | id, name, area / id, tableId, lines, printedAt |
| Appointment | id, staffId, customerId, serviceVariantId, start, end, status |
| AuditEvent | id, deviceId, staffId, action, target, before, after, at |
| Op (sync log) | id, deviceId, seq, table, rowId, op, data, at |

## Build order

| # | Milestone | Testable when |
|---|---|---|
| M0 | Repo, Vite + Preact shell, PWA install, Gentle Monster tokens | Installs on an Android phone and opens offline |
| M1 | Pricing engine with golden tests (inclusive, exclusive, discounts, round-off, CGST/SGST) | 50 golden carts pass |
| M2 | Local DB, Items (one screen), Sell grid, cart | Add 20 items, sell, reload, data still there |
| M3 | Pay: cash with change, UPI QR, split, Done | QR opens in GPay/PhonePe with the right amount |
| M4 | Bills: numbering per device, list, credit note refund, held bills, audit | Refund prints a CN linked to the original |
| M5 | Receipts: canvas renderer, Web Serial and Web Bluetooth print, WhatsApp share | Hindi bill prints right on two cheap printers |
| M6 | Day: rollups, cash in/out, close day, CSV export | Expected vs counted matches a hand count |
| M7 | Onboarding + module system with slots; Weight and Modifiers as first two modules | Cafe and kirana presets show different Sell screens |
| M8 | Staff PINs, owner gate, lock | Cashier cannot open Items or refund |
| M9 | Backend: account, pairing, op-log sync, R2 snapshot, restore | Two phones offline, sell, reconnect, both see all bills, no duplicates |
| M10 | Remaining modules: Variants, Stock, Barcode, Udhar, Batch, Serial, Tables + KOT, Appointments, Tips | Each preset passes its flow from the screens doc |
| M11 | Performance pass on a 3 GB Android; Hindi review | Budgets above met |

## Risks and unknowns

| Risk or unknown | Impact | Next step |
|---|---|---|
| Web Serial over Bluetooth on Android is new | Printing may fail on some phones | Buy 3 common 58 mm printers and 2 low-end phones, test M5 early |
| Storage eviction on PWAs | Data loss without backup | `persist()` plus a visible backup nudge; measure grant rate |
| GST reading (calculation order, round-off on UPI, consolidated daily invoice, composition text) | Wrong bills for GST shops | One session with a CA before M1 is frozen |
| UPI "marked paid" fraud | Owner loses money | Recommend soundbox; gateway auto-confirm as paid extra |
| Owners expect a Play Store app | Lower installs for a PWA | Capacitor wrapper soon after M11 |
| Multi-device tables offline | Restaurants need waiter phones | Keep restaurants in phase two; explore LAN relay |
| Sign-in cost (SMS OTP) | Running cost per new store | Compare Google sign-in, WhatsApp OTP, email |
| Cost sketch assumptions | Server bill could differ | Measure real op sizes in M9 |
| NPCI spec details (pn mandatory or not, latest version) | QR rejected by some apps | Test QR with GPay, PhonePe, Paytm, BHIM |
| iOS | No direct printing from Safari | Native shell only if iPad demand appears |
