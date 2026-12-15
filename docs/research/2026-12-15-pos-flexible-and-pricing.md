# POS: flexible by store type, works with everything, pricing

2026-12-15. Follows [POS market research](2026-12-15-pos-market.md). That doc covers each product's praise and hate. This one covers how platforms reshape by business type, what "works with everything" means in practice, and how everyone charges.

## Summary

1. Flexible platforms use one core plus switches. Square ships one app with preset "modes" per business type, Odoo flips restaurant features on with one setting, Loyverse and Vyapar use feature toggles and optional item fields. None rebuilds the app per store.
2. Shopify and Square extend through a fixed set of UI slots (tiles, menu items, blocks) plus an app marketplace. That pattern is cheap to copy as internal modules first, public plugins much later.
3. "Works with everything" is mostly open standards: ESC/POS printers, keyboard-style barcode scanners, drawer kick through the printer, UPI QR links. Locked parts are card terminals, Zomato/Swiggy order feeds and the WhatsApp API.
4. A PWA on Android Chrome can now reach Bluetooth Classic printers (Web Serial, Chrome 138+) and USB. iPhone Safari has no Web Bluetooth, WebUSB or Web Serial, so iOS printing needs a native shell.
5. Square, Toast and Shopify earn most of their money from payments, not software. Indian tools sell yearly plans at ₹2,600 to ₹40,000. Recommended: free core with a monthly bill cap, then one flat yearly price per store with every module included, no payment cut.

## Method

| Item | Detail |
|---|---|
| Sources | Official help centers, pricing pages, developer docs, investor filings. Third-party pages only where the vendor hides prices, and marked as such |
| Not repeated | Praise and hate per product, pain-theme tally, UI gaps. See the [market doc](2026-12-15-pos-market.md) |
| Limits | Shopify and Squarespace do not publish their exact onboarding questions. Petpooja, Khatabook, Gofrugal and DotPe hide prices. Marked "not verified" where so |

## A. How flexible platforms adapt to business type

### Per platform

| Platform | Onboarding asks | What changes | Turning features on later | Extensions |
|---|---|---|---|---|
| Square | First login suggests a mode for the business ([help](https://squareup.com/help/us/en/article/8458-use-modes-with-square-point-of-sale)) | One Square POS app with preset modes: Full service, Quick service, Bar (Restaurants), Retail, Bookings (Appointments), Services (Invoices), Standard. Each mode is a bundle of device settings ([help](https://squareup.com/help/us/en/article/8458-use-modes-with-square-point-of-sale)) | Switch mode per device from Dashboard: Actions, Switch mode ([help](https://squareup.com/help/us/en/article/8114-create-and-manage-device-profiles)). Modes cannot be mixed, you must switch ([help](https://squareup.com/help/us/en/article/8458-use-modes-with-square-point-of-sale)). Wrong mode can auto-start a paid Restaurants Plus trial ([community](https://community.squareup.com/t5/Square-Terminal/Square-Terminal-New-Feature-for-Modes/m-p/782024)) | APIs and SDKs, App Marketplace ([developer](https://developer.squareup.com/us/en), [marketplace](https://squareup.com/us/en/app-marketplace)) |
| Shopify POS | Optional "customized setup questionnaire" for setup suggestions by industry; skippable ([help](https://help.shopify.com/en/manual/intro-to-shopify/initial-setup)). Exact questions not public | Home screen is a "smart grid" of tiles. Templates per location ([help](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/customize-pos/smart-grid-management)) | Edit tiles per location; editing a shared template saves a copy ([help](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/customize-pos/smart-grid-management/edit)). Pro features via POS Pro add-on ([help](https://help.shopify.com/en/manual/sell-in-person/getting-started)) | POS UI extensions in three target types: Tile, Action (menu item + modal), Block (inline content, receipts) ([docs](https://shopify.dev/docs/api/pos-ui-extensions/latest)). Some targets run without network ([docs](https://shopify.dev/docs/api/pos-ui-extensions/latest)). App filter "Works with Shopify POS" ([help](https://help.shopify.com/en/manual/intro-to-shopify/shopify-pos-launch-checklist)) |
| Squarespace | Template-led start ([get started](https://www.squarespace.com/templates/get-started)). Help says to choose a template that fits the site's purpose ([help](https://support.squarespace.com/hc/en-us/articles/206545337-Choosing-the-right-template)). Exact questions not verified | Template layout and plan tier | Plan upgrades unlock commerce features ([pricing](https://www.squarespace.com/pricing)) | Not researched further; not a POS |
| Wix | Not verified | Wix POS Register, POS Go handheld, mobile POS for restaurant items ([Wix POS](https://www.wix.com/pos), [help](https://support.wix.com/en/article/wix-restaurants-pos-selling-restaurant-items-at-a-mobile-point-of-sale)) | Not verified | Wix app ecosystem (not verified) |
| Odoo POS | Pick apps to install | One setting "Is a Bar/Restaurant" turns on floors, tables and restaurant flows ([docs 17](https://www.odoo.com/documentation/17.0/applications/sales/point_of_sale/restaurant.html), [docs 20](https://www.odoo.com/documentation/20.0/applications/sales/point_of_sale/restaurant.html)) | Settings per POS config | Apps and modules; priced per user ([pricing](https://www.odoo.com/pricing)) |
| Loyverse | Not verified | Feature switches in Back Office, for example "Use dining options" adds a Dining options section and prints it on bills, KDS and kitchen tickets ([help](https://help.loyverse.com/help/dining-options)). Open tickets drive kitchen printing ([help](https://help.loyverse.com/help/using-kitchen-printers)) | Settings, Features toggles. Paid add-ons for staff and advanced stock ([pricing](https://loyverse.com/en-us/pricing)) | Limited; not researched |
| Zoho POS | Business Vertical (Restaurant or Retail), Business Type, State, GSTIN, FSSAI, fiscal year, inventory start date ([help](https://www.zoho.com/en-in/pos/restaurants/resources/help/sign-up-zoho-pos.html)) | Restaurant vertical adds menu, kitchen routing, tables, aggregator orders ([help](https://www.zoho.com/en-in/pos/restaurants/resources/help/sign-up-zoho-pos.html)) | Plan tiers Free, Essentials, Signature, Premium for restaurants ([help](https://www.zoho.com/en-in/pos/restaurants/resources/help/sign-up-zoho-pos.html)) | Zoho suite, Shopify, API ([pricing](https://www.zoho.com/en-in/pos/retail/pricing.html)) |
| Vyapar | Not verified | "Additional Item Fields" checkboxes: Serial No., Batch No., Model No., Size ([guide](https://vyaparapp.in/guides/how-to-add-item-batches-serial-numbers-in-vyapar)). Expiry tracking ([video](https://vyaparapp.in/videos/how-to-track-item-expiry-dates)) | Item settings toggles | None public |
| Petpooja | Sales-led demo ([pricing](https://www.petpooja.com/poss/pricing)) | Restaurant only; Zomato and Swiggy sync, central kitchen | Paid add-on products per outlet per year ([Scribd copy of price sheet](https://www.scribd.com/document/912865682/Petpooja-Pricing)) | Marketplace apps on Growth plan ([G2](https://www.g2.com/products/petpooja-poss/pricing)) |
| Lightspeed | Separate Retail and Restaurant products ([pricing](https://www.lightspeedhq.com/pos/retail/pricing/)) | Different product per vertical | Plan tiers | Not researched |

### Patterns worth copying

| Pattern | Who | Why it works | Watch out |
|---|---|---|---|
| Preset per business type over one app | Square modes | Owner picks once, sees a fitting screen | Square forbids mixing modes; a cafe that also sells retail packs has to switch. Allow mixing |
| One switch per vertical | Odoo "Is a Bar/Restaurant" | One toggle turns on a whole bundle | Hidden in settings |
| Optional item fields | Vyapar serial/batch/size | Same item form, extra fields appear | Fields appear everywhere once on |
| Feature toggles with a short list | Loyverse Settings, Features | Owner can add later without a call | Paid add-ons in the same list feel like paywalls |
| Fixed UI slots for extensions | Shopify tiles, actions, blocks | Extensions cannot break the core screen | Needs a public API and review later |
| Templates assigned to locations | Shopify smart grid | Two shops, two layouts, one account | Overkill for one shop |

### Store type to modules (India)

Legend: Y = on by default, O = offered, off by default, blank = hidden.

| Store type | Variants (size/colour) | Weight units | Batch + expiry | Serial / IMEI | Tables + KOT | Appointments + staff | Udhar (credit) | Stock | Barcode | Modifiers / add-ons | Tips |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Cafe / QSR / tea stall | | | | | O (token, KOT) | | O | O | | Y | O |
| Full-service restaurant | | | | | Y | | O | O | | Y | O |
| Kirana / grocery | | Y | O | | | | Y | Y | Y | | |
| Clothing / footwear | Y | | | | | | O | Y | Y | | |
| Salon / spa | | | | | | Y | O | O (products) | | O | O |
| Pharmacy | | | Y | | | | O | Y | Y | | |
| Electronics / mobile | O | | | Y | | | O | Y | Y | | |
| Bakery / sweet shop | | Y | O | | | | O | Y | O | O | |
| Stationery / general retail | O | | | | | | O | Y | Y | | |
| Services / repair | | | | O | | O (job slots) | Y | O (parts) | | | |

Basis: Square splits modes the same way, restaurant vs retail vs bookings vs services ([help](https://squareup.com/help/us/en/article/8458-use-modes-with-square-point-of-sale)). Vyapar's optional fields match retail needs (serial, batch, size) ([guide](https://vyaparapp.in/guides/how-to-add-item-batches-serial-numbers-in-vyapar)). Zoho asks GSTIN and FSSAI at signup for food ([help](https://www.zoho.com/en-in/pos/restaurants/resources/help/sign-up-zoho-pos.html)). Udhar demand for kirana is in the market doc (Khatabook). The cell-by-cell defaults are this team's judgement, not sourced.

### Architecture that keeps this cheap

| Approach | How the big ones do it | For POS v1 |
|---|---|---|
| One core, feature flags | Square modes are bundles of device settings in one app ([help](https://squareup.com/help/us/en/article/8458-use-modes-with-square-point-of-sale)). Odoo restaurant is one config flag ([docs](https://www.odoo.com/documentation/17.0/applications/sales/point_of_sale/restaurant.html)) | One app. A store has a list of module ids. Each screen checks `has('tables')` |
| One data model, optional fields | Vyapar adds item fields by checkbox ([guide](https://vyaparapp.in/guides/how-to-add-item-batches-serial-numbers-in-vyapar)) | Item has optional `variants`, `unit`, `batch`, `serial`, `modifiers`. Empty means hidden |
| Presets | Square suggests a mode on first login ([help](https://squareup.com/help/us/en/article/8458-use-modes-with-square-point-of-sale)) | Store type = a preset list of modules + sample categories. Owner can add or remove any module later |
| Fixed extension slots | Shopify POS UI extensions: tile, action, block targets ([docs](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets)) | Build modules internally against the same three slots (home tile, sale-screen action, receipt block). Open to outside developers only after v1 |
| Location templates | Shopify smart grid templates per location ([help](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/customize-pos/smart-grid-management)) | Later, for multi-shop owners |

## B. Lightweight, fast, works with everything

### Hardware

| Device | Standard | Open or locked | Source |
|---|---|---|---|
| Thermal receipt printer (58/80 mm) | ESC/POS commands over Bluetooth, USB or LAN | Open, near-universal | Petpooja supports Wi-Fi, LAN, USB, Bluetooth, A4, label printers ([pricing FAQ](https://www.petpooja.com/poss/pricing)) |
| Cash drawer | Opened by the printer: ESC p pulse on the DK port | Open | [Beagle Hardware](https://www.beaglehardware.com/howtoprogramcashdrawer.html) |
| Barcode scanner | HID keyboard wedge; types into any focused field, no driver | Open | [guide](https://barcodescanneremulator.dev/guides/hid-keyboard-wedge), [Stack Overflow](https://stackoverflow.com/questions/79613728/reading-barcodes-using-a-usb-scanner-without-keyboard-mode) |
| Weighing scale | Serial (RS-232 or USB serial); read with Web Serial on desktop Chrome | Open protocol, per-brand formats | [Chrome Web Serial](https://developer.chrome.com/blog/serial-over-bluetooth) |
| Card terminal | Vendor APIs. Pine Labs offers wired (cable, Wi-Fi, Bluetooth) and cloud REST integration with its Plutus terminals | Locked per vendor, but documented | [Pine Labs instore](https://developer.pinelabs.com/in/instore), [cloud API](https://developer.pinelabs.com/in/instore/cloud-integration) |
| UPI soundbox | Separate device tied to the PSP; PhonePe launched at ₹50/month rental | Locked to PSP, no POS link needed | [PhonePe press](https://www.phonepe.com/press/phonepe-launches-smart-speaker-for-reliable-convenient-payment-tracking-at-stores/) |

### Payments and integrations (India)

| Integration | How | Cost to merchant | Open or locked |
|---|---|---|---|
| UPI QR, no gateway | Build a `upi://pay?pa=..&pn=..&am=..&tr=..` link and show it as QR (NPCI linking spec) | Zero MDR on UPI for small merchants (see [market doc](2026-12-15-pos-market.md)). No auto-confirm; owner taps "Paid" or hears the soundbox | Open ([NPCI spec copy](https://www.labnol.org/files/linking.pdf), [field guide](https://paymentsetu.com/blog/upi-deep-link-parameters-explained/)) |
| UPI via gateway (Razorpay etc.) | Dynamic QR with webhook confirmation | Razorpay charges a 2% platform fee + GST even on UPI after a 90-day / ₹5 lakh intro offer ([pricing](https://razorpay.com/pricing/), [blog](https://razorpay.com/blog/razorpay-payment-gateway-pricing-explained/), [offer](https://razorpay.com/blog/razorpay-0-percent-platform-fee-offer-90-days-new-merchants-2026/)) | Open APIs, but costly for small bills |
| Card terminal | Pine Labs cloud API, allowed modes include card, UPI, Bharat QR, EMI ([docs](https://developer.pinelabs.com/in/instore/cloud-integration)) | Terminal rental + MDR, set by Pine Labs | Partner integration |
| Tally | TallyPrime imports Excel (Release 4.0+) and XML/JSON vouchers ([help](https://help.tallysolutions.com/import-data-from-xml-or-json/), [FAQ](https://help.tallysolutions.com/import-data-faq/)) | Free on our side | Open file formats |
| WhatsApp receipt, free | Share a PDF or text through the phone's share sheet (Web Share API) to the owner's own WhatsApp ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share)) | Free | Open |
| WhatsApp receipt, automatic | WhatsApp Business Platform, charged per delivered message ([Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)). India utility template about ₹0.145, marketing ₹1.09 via a BSP ([AiSensy](https://aisensy.com/pricing)) | Per message + BSP fee | Locked to Meta |
| Zomato / Swiggy orders | Zomato POS Integration API, with named key partners Petpooja, UrbanPiper, Restroworks, DotPe ([Zomato](https://www.zomato.com/developer/integration/)) | Partner approval | Gated. Small POS usually goes through an aggregator hub like UrbanPiper |
| ONDC | Sellers join through a Seller Network Participant app ([ONDC](https://www.ondc.org/pages/seller-network-participants.html)) | Varies by seller app | Open network, but needs an SNP partner |

### App shell options

| Option | Printer reach | Offline | Size / speed | Verdict |
|---|---|---|---|---|
| PWA on Android Chrome | Web Bluetooth (BLE only) supported on Chrome Android ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Bluetooth_API)). Web Serial over Bluetooth Classic (RFCOMM, where most cheap printers live) on Android since Chrome 138 ([Chrome status](https://cr-status.appspot.com/feature/5139978918821888?gate=6303617830879232), [caniuse issue](https://github.com/Fyrd/caniuse/issues/7413)). WebUSB on Chrome Android ([caniuse](https://caniuse.com/#search=Webusb)) | IndexedDB or SQLite WASM | Smallest; no store install | Best default for Android |
| PWA on iPhone / iPad | Safari on iOS: no Web Bluetooth ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Bluetooth_API)), no WebUSB ([caniuse](https://caniuse.com/#search=Webusb)) | Yes | Small | Selling works, direct printing does not. LAN printers via a small bridge, or a native shell |
| PWA on desktop Chrome / Edge | Web Bluetooth, WebUSB, Web Serial incl. RFCOMM since Chrome 117 ([Chrome blog](https://developer.chrome.com/blog/bluetooth-rfcomm-updates-web-serial)) | Yes | Small | Good for counter PCs |
| Capacitor / WebView wrapper | Android WebView has no Web Bluetooth ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Bluetooth)); needs a native printer plugin | Yes | Medium | Use when Play Store presence or iOS printing is needed |
| Tauri 2 | Android and iOS support since 2.0; not all plugins on mobile ([release](https://v2.tauri.app/blog/tauri-20/)); apps can be ~600 KB ([Tauri](https://v2.tauri.app/)) | Yes | Smallest native | Good for desktop counters; mobile maturity mixed ([discussion](https://github.com/orgs/tauri-apps/discussions/10197)) |
| React Native / Flutter | Native Bluetooth plugins | Yes | Larger | Not researched in this pass |

### Offline-first sync

| Option | What it is | Cost |
|---|---|---|
| IndexedDB + own sync queue | Browser store; write sales locally, push when online | Free, more code |
| SQLite in the browser (WASM + OPFS) | Real SQL on device | Free |
| PowerSync | Keeps a client SQLite in sync with Postgres/MongoDB/MySQL; self-hostable ([PowerSync](https://powersync.com/), [Reddit](https://www.reddit.com/r/reactnative/comments/1qc1sz5/powersync_vs_electric_sql_for_localfirst/)) | Free tier 2 GB/month synced, Pro $49/month ([third-party summary](https://queryplane.com/blog/powersync-offline-first-sync/)) |

Note: Shopify POS downloads the whole catalog on first login ([help](https://help.shopify.com/en/manual/intro-to-shopify/shopify-pos-launch-checklist)). Same idea fits here: catalog on device, sales queued.

## C. Pricing

### Current prices

| Product | Model | Price | Payment cut | Source |
|---|---|---|---|---|
| Shopify | Store plan + POS Pro per location + payments | Basic $39/mo ($29 yearly), Grow $105 ($79), Advanced $399 ($299). POS Lite free with any plan; POS Pro $89/mo per location | Shopify Payments; in-person card 1.5% to 1.7% (UK page) | [POS pricing](https://www.shopify.com/pos/pricing), [plans](https://www.shopify.com/pricing), [ecomm.design](https://ecomm.design/shopify-pricing-guide/) |
| Squarespace | Website plan, no free plan | Basic $25/mo ($19 yearly), Core $39 ($29), Plus $65 ($49), Advanced $139 ($99). 14-day trial | Basic adds 2% store fee; cards from 2.9% + $0.30 | [pricing](https://www.squarespace.com/pricing) |
| Square | Free plan + paid tiers + processing; per-device add-ons | Free $0, Plus $49/mo per location, Premium $149/mo. KDS $20 to $30/device, Kiosk $99/device | In person 2.6% + 15¢ (Free), 2.5% (Plus), 2.4% (Premium) | [pricing](https://squareup.com/us/en/pricing), [fees](https://squareup.com/help/us/en/article/5068-what-are-square-s-fees) |
| Toast | Software + processing + hardware | Starter Kit $0/mo, Point of Sale from $69/mo, Build Your Own quote | 2.49% + $0.15 in person on the $69 plan | [pricing](https://pos.toasttab.com/pricing), [blog](https://pos.toasttab.com/blog/on-the-line/small-business-pos-software) |
| Clover | Hardware bundle + software + processing, sold via resellers | Restaurant bundles $179 to $354/mo for 36 months (third-party) | Varies by business type | [pricing](https://www.clover.com/pricing), [Maple](https://maple.inc/blog/clover-pos-pricing) |
| Lightspeed | Per location tiers | Retail $89 / $149 / $289 per month yearly | Lightspeed Payments | [pricing](https://www.lightspeedhq.com/pos/retail/pricing/) |
| Loyverse | Free core + paid add-ons | Free; Employee management $25/mo, Advanced inventory $25/mo | US card 1.99% to 2.49% + 15¢ | [pricing](https://loyverse.com/en-us/pricing) |
| Odoo | Per user per month, one app free | India Standard about ₹580/user/mo yearly, Custom ₹1,080 (third-party) | None | [Odoo](https://www.odoo.com/pricing), [OEC.sh](https://oec.sh/odoo-pricing/india) |
| Zoho POS | Tiers + per extra user and register | From ₹649/mo; Free plan for one user with limits | None | [pricing](https://www.zoho.com/en-in/pos/retail/pricing.html) |
| Petpooja | Yearly per outlet + paid add-on products | Core about ₹10K/yr, Growth ₹20K, Scale ₹40K (see market doc). Add-ons +₹16K for one product per outlet per year (price sheet copy) | None | [pricing](https://www.petpooja.com/poss/pricing), [Scribd](https://www.scribd.com/document/912865682/Petpooja-Pricing), [G2](https://www.g2.com/products/petpooja-poss/pricing) |
| Vyapar | Yearly licence by tier | ₹3,999 to ₹11,999/yr (see market doc) | None | [pricing](https://vyaparapp.in/pricing) |
| myBillBook | Yearly tiers, multi-year discounts | Plus ₹3,490/yr, Pro ₹3,990/yr; POS on Pro Max only | None | [pricing](https://mybillbook.in/pricing-plans) |
| Khatabook | Free ledger + premium | Price not verified | None | [site](https://khatabook.com/) |
| Gofrugal | Monthly or yearly cloud, pay-as-you-go | From about $7/user/mo (third-party); page under maintenance | None | [pricing](https://www.gofrugal.com/plans-pricing.html), [Software Advice](https://www.softwareadvice.com/retail/gofrugal-pos-profile/) |
| DotPe (Rista) | Quote only | Around ₹2,000/mo per licence (third-party, wide spread) | Payments ecosystem | [DotPe](https://dotpe.in/rista-restaurant-management-software.html), [dineomAI](https://dineomai.com/blog/dotpe-pricing) |

### How each really makes money

| Company | Main earner | Evidence |
|---|---|---|
| Square (Block) | Payments | Square segment 2024: transaction revenue $6.26B vs subscription and services $1.28B ([10-K](https://www.sec.gov/Archives/edgar/data/1512673/000162828025007376/sq-20241231.htm)) |
| Toast | Payments | 2025: fintech revenue $5.04B vs subscription $0.94B of $6.15B ([results](https://investors.toasttab.com/financials/quarterly-results/default.aspx)) |
| Shopify | Payments and merchant services | 2025: merchant solutions $8.80B vs subscription $2.75B of $11.56B ([results](https://www.sec.gov/Archives/edgar/data/1594805/000159480526000006/exhibit991pressreleaseq420.htm)). Apps billed through Shopify, recurring or usage ([dev docs](https://shopify.dev/docs/apps/launch/billing/shopify-app-pricing)) |
| Squarespace, Lightspeed, Clover | Subscriptions + payments + hardware | From pricing pages above |
| Loyverse | Add-ons + card payments | [pricing](https://loyverse.com/en-us/pricing) |
| Indian tools | Yearly licences, renewals, add-ons, multi-year plans | Pricing pages above |

Takeaway: the US model is "cheap software, earn on payments". In India, UPI has zero MDR for small merchants, so that model does not carry over. Indian tools charge for the software.

### Tactics people hate and praise

| Tactic | Reaction | Evidence |
|---|---|---|
| Per-location add-on on top of a plan | Hate | Shopify POS Pro per location (market doc) |
| App and add-on stacking | Hate | Shopify merchants complain every app charges monthly ([Reddit](https://www.reddit.com/r/shopify/comments/e5g1tv/is_it_really_necessary_for_all_the_apps_in_the/), [Reddit](https://www.reddit.com/r/shopify/comments/1fn4urj/is_it_just_me_or_is_the_price_for_some_apps/)) |
| Auto-trial on a wrong switch | Hate | Square restaurant mode starting a paid trial ([community](https://community.squareup.com/t5/Square-Terminal/Square-Terminal-New-Feature-for-Modes/m-p/782024)) |
| Hidden fees, cancellation fees, contracts | Hate | Toast FTC case, Clover leases (market doc) |
| Paywall pop-ups, renewal 2 to 3x | Hate | Vyapar, Petpooja (market doc) |
| Key screen on top tier only | Hate | myBillBook POS only on Pro Max ([pricing](https://mybillbook.in/pricing-plans)) |
| Gateway fee on "free" UPI | Confusing | Razorpay 2% platform fee on UPI ([blog](https://razorpay.com/blog/razorpay-payment-gateway-pricing-explained/)) |
| Free core, clear add-ons | Praise | Loyverse calls add-ons "a reasonable fee"; users praise ease (market doc, [pricing](https://loyverse.com/en-us/pricing)) |
| Free plan with no card | Praise | Square Free, Squarespace trial without card ([Square](https://squareup.com/us/en/pricing), [Squarespace](https://www.squarespace.com/pricing)) |
| Cancel anytime, change takes effect at cycle end | Praise | Squarespace FAQ ([pricing](https://www.squarespace.com/pricing)) |

### Indian pricing realities

| Fact | Source |
|---|---|
| Yearly is the norm; myBillBook gives up to 20% off yearly and more for multi-year | [myBillBook](https://mybillbook.in/pricing-plans) |
| Price anchors for small shops: ₹2,600 to ₹12,000/yr (myBillBook, Vyapar); restaurants ₹10K to ₹40K/yr (Petpooja) | Market doc, pricing pages above |
| Small UPI merchants pay zero MDR, so payment cuts are not expected | Market doc (NPCI) |
| Soundbox rentals set a ₹50/month anchor for "a device that just works" | [PhonePe](https://www.phonepe.com/press/phonepe-launches-smart-speaker-for-reliable-convenient-payment-tracking-at-stores/) |
| MSME owners pay for tasks done and results, not for information: willingness 1/10 for info, 7/10 for task completion | [Ken Research](https://www.kenresearch.com/articles/indian-msme-digital-transformation-barriers) |
| Fees and settlement transparency shape merchant trust in semi-urban areas | [ACR review](https://acr-journal.com/article/retailers-and-upi-in-india-a-systematic-review-of-adoption-barriers-and-opportunities-1952/) |

### Candidate pricing models for POS

All three: no payment cut, same renewal price, no pop-ups during a sale, export anytime.

| Model | Shape | Pros | Cons |
|---|---|---|---|
| 1. Free core + one flat yearly plan | Free: 1 device, all store types, up to about 300 bills/month. Pro: ₹1,499/yr per store, unlimited bills, all modules, 3 devices | One price to explain. Store-type modules stay free so flexibility is not a paywall. Under the ₹2,600 market floor | Cap must be generous or it feels like Khatabook's 9-entry limit. Revenue grows only with shop count |
| 2. Free core + paid modules | Core free. Modules like tables/KOT, batch/expiry, appointments at ₹499/yr each | Pay only for what you use, like Loyverse | Becomes add-on stacking people hate. Pushes the owner to price-check every switch, which breaks "flexible" |
| 3. Flat yearly, no free tier | ₹999/yr per store, 30-day trial | Simplest, honest, funds support | Harder first install in a market used to free apps. Fewer word-of-mouth users |

Recommended: Model 1. Price on what the owner gets done (bills, devices), never on store type or modules. Optional paid extras only where we pay a third party, sold at cost plus a small margin: automatic WhatsApp receipts (Meta charges per message) and gateway UPI with auto-confirm.

## Recommended v1 architecture

### Core (every store)

| Part | Contents |
|---|---|
| Sale screen | Item grid + search, cart, discount, hold bill, Charge |
| Pay | Cash, UPI QR (own `upi://` link), split, mark paid |
| Bill | GST or plain bill, thermal print, PDF, share to WhatsApp |
| Catalog | Items, categories, price, tax |
| Day | Today total, cash vs UPI, day close |
| Store | Owner PIN, language, printer, store details |
| Data | Local-first store, opt-in backup sync, export (CSV, Tally Excel) |

### Modules (switches over the core)

| Module | Adds |
|---|---|
| Variants | Size/colour grid on item, variant picker at sale |
| Weight | kg/g units, price per kg, scale input later |
| Batch + expiry | Batch and expiry on stock-in, nearest-expiry first, expiry list |
| Serial / IMEI | Serial on sale line, warranty lookup |
| Tables + KOT | Table map, open orders, kitchen ticket print |
| Modifiers | Add-ons and options on items (extra cheese, sugar level) |
| Appointments + staff | Calendar, staff per service, commission note |
| Udhar | Customer credit balance, reminders by WhatsApp share |
| Stock | Stock count, low stock, stock-in |
| Barcode | Scanner input (HID) and camera scan, label print later |
| Tips | Tip on payment sheet |

Implementation: a store keeps `modules: string[]`. Store type only seeds that list. Each module registers into three slots, home tile, sale action, receipt block, after Shopify's target model ([docs](https://shopify.dev/docs/api/pos-ui-extensions/latest)). Item fields stay optional in one schema.

### Onboarding (6 questions max)

| # | Question | Sets |
|---|---|---|
| 1 | What do you sell? (Cafe, Restaurant, Grocery, Clothes, Salon, Pharmacy, Mobiles, Bakery, Shop, Repair, Other) | Module preset + sample categories |
| 2 | Shop name and phone | Bill header |
| 3 | Do you have GST? (GSTIN or No) | GST bill vs plain bill |
| 4 | Your UPI ID | QR on screen and bill |
| 5 | Do you give udhar? (Yes / No) | Udhar module |
| 6 | Language | UI and bill language |

Printer, staff and stock come later, from a quiet checklist, not the first run.

## Open questions

| Question | Why it matters |
|---|---|
| Bill cap for the free tier: 300, 500, or unlimited on one device? | Decides whether free feels generous or like Khatabook's limit |
| ₹999 or ₹1,499 per store per year? | Both sit below the ₹2,600 Indian floor; higher funds support |
| Android PWA first, or a Play Store app from day one? | PWA reaches Bluetooth Classic printers on Chrome 138+; Play Store builds trust with owners |
| iPhone printing in v1? | Needs a native shell; Safari has no Bluetooth or USB APIs |
| Plain UPI QR with "Mark paid", or gateway auto-confirm as a paid extra? | Zero cost vs 2% gateway fee |
| Zomato/Swiggy for restaurants: skip, or via a hub like UrbanPiper? | Direct API is partner-gated |
| Let owners mix presets (cafe that sells packed goods)? | Square forbids mixing; allowing it is a cheap edge |
| Public extension API ever, or internal modules only? | Shopify-style ecosystem is costly to run |
