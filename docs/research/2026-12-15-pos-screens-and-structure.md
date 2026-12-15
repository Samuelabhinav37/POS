# POS screens and structure

2026-12-15. Follows [POS market research](2026-12-15-pos-market.md) and [Flexible, works with everything, pricing](2026-12-15-pos-flexible-and-pricing.md). Those docs cover praise and hate per product, store type to module map, onboarding questions and pricing. This one turns them into a screen list for the first mockups.

## Summary

1. The counter runs one loop hundreds of times a day: add items, Charge, pick UPI or cash, done. Everything else happens a few times a day or less, so it can sit one or two levels down.
2. Big POS apps keep 3 to 5 tabs and push the rest into a More menu. Users get angry when a redesign moves Charge or adds taps to a sale ([Square community](https://community.squareup.com/t5/Point-of-Sale-Group/New-Square-POS-App-interface-is-awful/td-p/663234)), and when a sale screen carries ads ([Vyapar teardown](https://www.scribd.com/document/902028186/Vyapar-App-Product-Teardown)).
3. Proposed sections: **Sell, Bills, Items, Day, Store**. A cashier sees Sell, Bills and Day. Items and Store open after the owner PIN. Modules never add a tab; they change what is inside a section.
4. Store type mainly changes the Sell screen (item grid, table map, appointment list, or weight entry) and the extra fields inside Add item. Payment, Bills, Day and Store stay the same for everyone.
5. Round one mockups: 10 screens, led by the phone Sell screen for a cafe, the payment sheet with UPI QR, and the tablet Sell screen for a kirana with weight entry.

## Method

| Item | Detail |
|---|---|
| Sources | Official help centres and docs for Square, Shopify, Loyverse, Toast, Odoo, Zoho POS. Vyapar from a public product teardown. Petpooja from its Play listing |
| Not repeated | Product praise and hate, pain tally, module matrix, onboarding questions, pricing. See the two earlier docs |
| Limits | Petpooja billing runs on its Windows POS and its help centre is not public, so its billing screen is described from the Play listing only. Shopify does not publish the full v10 tab list; what is below is from its help pages and blog. Tap counts in flows are this team's design, not measured |

## 1. Problem breakdown

### People

| Person | Where | Wants | Fears |
|---|---|---|---|
| Owner | Counter and back of shop, often the same person as the cashier | Today's money, no theft, simple setup | Losing data, hidden fees, staff misuse |
| Cashier or helper | Counter | Finish the line fast, not make mistakes | Wrong change, a stuck printer, being blamed |
| Kitchen or staff (cafe, restaurant, salon) | Kitchen, chair, floor | Know what to make or who is next | Missed or unreadable orders |
| Customer | Across the counter | Pay the way they like, get a bill | Being overcharged, waiting |

### Jobs

Frequency: S = every sale, D = daily, W = weekly, O = once or rarely. Pressure: H = customer waiting, M = some waiting, L = none.

| # | Job | Person | Freq | Where | Pressure | Tap budget |
|---|---|---|---|---|---|---|
| 1 | Add an item to the bill | Cashier | S (many per sale) | Counter | H | 1 tap or 1 scan |
| 2 | Change quantity | Cashier | S | Counter | H | 1 tap |
| 3 | Find an item not on screen | Cashier | S | Counter | H | Search always visible |
| 4 | Pick size, add-on, or weight | Cashier | S (module) | Counter | H | 1 sheet, 2 to 3 taps |
| 5 | Charge and take UPI or cash | Cashier | S | Counter | H | 3 taps after the cart |
| 6 | Give change | Cashier | S (cash) | Counter | H | Change shown big, no maths |
| 7 | Hand over a bill (print or WhatsApp) | Cashier, Customer | S | Counter | H | 1 tap, or automatic |
| 8 | Send order to kitchen (KOT) | Cashier, Kitchen | S (tables) | Counter to kitchen | H | 1 tap |
| 9 | Hold a bill and serve the next person | Cashier | D (many) | Counter | H | 1 tap |
| 10 | Sell on udhar | Cashier | D | Counter | M | Payment option, pick customer |
| 11 | Discount | Cashier | D | Counter | M | Inside cart |
| 12 | Sell something not in the list | Cashier | D | Counter | H | Quick amount on Sell |
| 13 | Find and reprint a bill | Cashier | D | Counter | M | Bills, 2 taps |
| 14 | Refund or return | Cashier, Owner | W | Counter | M | Bills, owner PIN |
| 15 | Take an udhar repayment | Cashier | D (kirana) | Counter | M | 3 to 4 taps |
| 16 | Check today's total | Owner | D (several) | Anywhere | L | 1 tap to Day |
| 17 | Close the day and count cash | Owner, Cashier | D | Counter | L | Day, 3 taps plus typing |
| 18 | Record cash taken out (supplies) | Owner | D | Counter | L | Day, 2 taps |
| 19 | Add or change an item or price | Owner | W | Back office or quiet hour | L | Items, 2 taps |
| 20 | Stock in a delivery | Owner | W | Back office | L | Items, 2 taps |
| 21 | See low stock or expiring items | Owner | W | Back office | L | Items, 1 chip |
| 22 | Remind udhar customers | Owner | W | Anywhere | L | Bills, Udhar |
| 23 | Monthly sales and GST numbers | Owner, accountant | Monthly | Back office | L | Day, Reports |
| 24 | Book or check appointments | Staff, Cashier | D (salon) | Counter, chair | M | Sell screen in salon |
| 25 | Set up printer, UPI, GST | Owner | O | Back office | L | Store |
| 26 | Add staff and PINs | Owner | O | Back office | L | Store |
| 27 | Turn a module on or off | Owner | O | Back office | L | Store, Modules |
| 28 | Back up, move to a new phone | Owner | O | Back office | L | Store, Backup |

### Ranking

| Tier | Rule | Jobs |
|---|---|---|
| Always on screen | Customer is waiting and it happens every sale | 1, 2, 3, 5, 9, 12, plus total and Charge |
| One sheet away | Every sale for some store types, or daily under some pressure | 4, 6, 7, 8, 10, 11, 15 |
| One tab away | Daily, no customer waiting | 13, 14, 16, 17, 18, 24 |
| Behind owner PIN | Weekly or rare, changes money or setup | 14 (approve), 19 to 23, 25 to 28 |

## 2. Competitor navigation

### Per product

| Product | Top-level nav | Main sale screen | Settings and reports | Counter vs back office | Mode screens |
|---|---|---|---|---|---|
| Square POS | Bottom bar: Checkout, Transactions, Notifications, More. Owner can add Orders, Invoices or Reports to the bar ([blog](https://squareup.com/us/en/the-bottom-line/inside-square/square-pos-redesign), [community](https://community.squareup.com/t5/Point-of-Sale-Group/New-Square-POS-App-interface-is-awful/td-p/663234)) | Keypad, Library and Favorites tabs across the top; custom item grid; Charge button ([blog](https://squareup.com/us/en/the-bottom-line/inside-square/square-pos-redesign)) | More, then Settings, then Checkout, Security or Appearance ([help](https://squareup.com/help/us/en/article/8114-create-and-manage-device-profiles)) | Web Dashboard for items, staff, reports; app is the counter | One app with modes (Retail, Quick service, Full service, Bookings and more), switched per device ([help](https://squareup.com/help/us/en/article/8458-use-modes-with-square-point-of-sale)) |
| Shopify POS | Home is the smart grid of tiles ([help](https://help.shopify.com/en/manual/sell-in-person/getting-started/smart-grid)). Navigation bar has Orders and Products icons ([orders](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/order-management/search-orders), [products](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/inventory-management/searching-for-products)) and More ([help](https://help.shopify.com/en/manual/sell-in-person/hardware/card-readers/tap-chip/set-up)). v10 moved it to a vertical side bar with Register, Lock screen and Connectivity one tap away ([blog](https://www.shopify.com/blog/shopify-pos-design-update)) | Smart grid tiles: product, discount, action tiles, swipe for more pages; cart on the side | Shopify Admin on the web | Admin is the back office; POS app is the counter | Tiles per location template; extensions add tiles and actions |
| Loyverse | Hamburger menu top left: Sales, Receipts, Shift, Items, Settings ([refund](https://help.loyverse.com/help/how-issue-refund-loyverse-pos), [items](https://help.loyverse.com/help/items-categories), [shift](https://help.loyverse.com/help/shift-report-sales-summary-pos)) | Item grid or list, chosen in Settings, General ([help](https://help.loyverse.com/help/home-sale-screen-layouts)); ticket on the right on tablets | Features switched on in web Back Office, Settings, Features ([help](https://help.loyverse.com/help/setting-your-shop-loyverse-back)) | Strong split: app sells, web Back Office configures and reports | Open tickets, dining options and kitchen printers appear when switched on ([help](https://help.loyverse.com/help/dining-options)) |
| Toast | Order screen with a top-right overflow menu of about 16 actions: Switch user, All checks, Split, Discount, Void, Lookup check, Device status and more ([help](https://support.toasttab.com/en/article/New-POS-Experience-Ordering-Screens)) | Menus, groups, items; search bar; check on the left; Hold, Stay, Send, then Print and Pay below the check ([help](https://support.toasttab.com/en/article/New-POS-Experience-Ordering-Screens)) | Toast Web back end with a left navigation menu; Reports opens a weekly overview ([help](https://support.toasttab.com/en/article/Getting-Started-with-Analytics-and-Reports)) | Terminal is the counter; Toast Web for menu, staff, reports | Quick Order screen vs Table Order screen; Table Service mode adds table actions ([help](https://support.toasttab.com/en/article/New-POS-Managing-Tables)) |
| Petpooja | Billing on Windows POSS with dine-in, takeaway and delivery; owner uses a separate Merchant app to check business ([Play](https://play.google.com/store/apps/details?id=com.petpooja.billing)) | Not verified from public help | Merchant app for reports; plus separate apps for purchase, tasks, attendance ([Play](https://play.google.com/store/apps/details?id=com.petpooja.billing)) | Split across many apps | Restaurant only; table and KOT flows built in |
| Vyapar | 4 bottom tabs: Home, Dashboard, Items, Menu ([teardown](https://www.scribd.com/document/902028186/Vyapar-App-Product-Teardown)) | Home is a transaction list with a red "Add New Sale" button and quick actions that include a "60% OFF" upsell ([teardown](https://www.scribd.com/document/902028186/Vyapar-App-Product-Teardown)) | Menu tab holds settings, reports and tools | One app for everything | Optional item fields (batch, serial, size) ([guide](https://vyaparapp.in/guides/how-to-add-item-batches-serial-numbers-in-vyapar)) |
| Zoho POS | Home is a grid or list of items with search, barcode and voice search icons ([help](https://www.zoho.com/en-in/pos/retail/resources/help/sell-using-apps.html)) | Tap items, then Go to Cart; Checkout; payment Cash, Card or Credit Sale; Tender ([help](https://www.zoho.com/en-in/pos/retail/resources/help/sell-using-apps.html)) | Web admin | App sells, web configures | Hold Cart and Delivery Options sit under the cart's More; Recall top right ([help](https://www.zoho.com/en-in/pos/retail/resources/help/sell-using-apps.html)) |
| Odoo POS | Register with three buttons: Plan, Table, new order ([docs](https://www.odoo.com/documentation/18.0/applications/sales/point_of_sale/restaurant.html)) | In restaurant mode the floor plan is the first screen; tables show free, booked, sent to kitchen, late ([docs](https://www.odoo.com/documentation/18.0/applications/sales/point_of_sale/restaurant.html)) | Point of Sale, Configuration, Settings in the web backend | Backend vs register | One setting "Is a Bar/Restaurant" turns on floors and tables; Actions menu holds Split, Transfer, Cancel ([docs](https://www.odoo.com/documentation/18.0/applications/sales/point_of_sale/restaurant.html)) |

### Navigation complaints

| Complaint | Source | Lesson for POS |
|---|---|---|
| Charge button moved up to fit a More button; staff hit the menu by habit every sale | [Square community](https://community.squareup.com/t5/Point-of-Sale-Group/New-Square-POS-App-interface-is-awful/td-p/663234) | Charge lives bottom right and never moves. Tab bar is never directly under it on phones |
| Search limited to the open category; Favorites has no search | Same thread | One search across all items, always at the top of Sell |
| Swipeable Keypad, Library and Favorites trigger by accident while scrolling | Same thread | No swipe between sale views. Taps only |
| Variant change made "4 pints" take 5 taps instead of 2 | Same thread | Variant pills on the sheet; qty stepper on the same sheet |
| Upsell tile on the home screen next to "Add New Sale" | [Vyapar teardown](https://www.scribd.com/document/902028186/Vyapar-App-Product-Teardown), [Play review](https://play.google.com/store/apps/details?id=in.android.vyapar&reviewId=eccc72ed-88f1-4458-ad92-74522f68e270) | No plan or offer content on Sell, Bills or Day. Plan lives in Store only |
| Owner functions spread over many apps (billing, merchant, purchase, tasks, attendance) | [Petpooja Play](https://play.google.com/store/apps/details?id=com.petpooja.billing) | One app. Owner tools behind a PIN, not a second download |
| Toast overflow menu carries about 16 mixed actions | [Toast help](https://support.toasttab.com/en/article/New-POS-Experience-Ordering-Screens) | Cart actions limited to what the store's modules need; rare actions sit on the bill in Bills |
| Hold and Recall hidden under the cart's More | [Zoho help](https://www.zoho.com/en-in/pos/retail/resources/help/sell-using-apps.html) | Hold is a visible button in the cart; held bills show as a count on Sell |

### Patterns to keep

| Pattern | From | Keep as |
|---|---|---|
| Small fixed bottom bar, rest in More | Square, Vyapar | 5 tabs, nothing hidden in a catch-all More |
| Side bar on big screens | Shopify v10 | Left rail on tablets |
| Floor plan as the first screen for restaurants | Odoo | Table map replaces the item grid as Sell's first view |
| Quick Order vs Table Order | Toast | Same Sell section, two starting views |
| Grid or list choice | Loyverse | Grid default, list option for kirana with many items |
| Counter app vs web back office | Loyverse, Square, Toast | Same app, owner PIN opens Items and Store. Web back office is a later add, not a requirement |

## 3. Information architecture

### Sections

| Section | One line | Why it is top level | Who sees it |
|---|---|---|---|
| Sell | Make a bill and take money | Every sale starts here; app opens here | Everyone |
| Bills | Past bills, refunds, udhar | Reprint, refund and udhar repayment happen daily at the counter | Everyone; refund needs owner PIN |
| Items | What you sell, stock, prices | Weekly owner work; stock-in and price changes | Owner, or staff if allowed |
| Day | Today's money and day close | Owner checks it many times a day; close is daily | Everyone sees Close; totals follow a staff setting |
| Store | Setup: shop, GST, UPI, printer, staff, modules, backup | Rare, but owners must find it without a manual | Owner only |

Left out as tabs: Customers (inside Bills as Udhar, and a chip in the cart), Reports (inside Day), Kitchen (KOT print in v1; a kitchen screen is a later module), Appointments (it becomes the Sell view in salons), Settings (named Store, plainer for a shop owner).

### Screens

Freq: S every sale, D daily, W weekly, O once. Module blank means core.

#### Onboarding

Language is asked first so the rest is readable. The other five questions come from the [onboarding table](2026-12-15-pos-flexible-and-pricing.md#onboarding-6-questions-max).

| ID | Screen | Purpose | Key elements | Module | Freq |
|---|---|---|---|---|---|
| O1 | Language | Pick UI and bill language | Big list of languages in their own script; one black Next | | O |
| O2 | Shop type | Seed modules and sample items | Serif caps title, 11 outline pills or a list (Cafe, Restaurant, Grocery, Clothes, Salon, Pharmacy, Mobiles, Bakery, Shop, Repair, Other) | | O |
| O3 | Shop | Bill header | Shop name, phone | | O |
| O4 | GST | GST or plain bill | Two stacked buttons: Have GST, No GST; GSTIN field if yes | | O |
| O5 | UPI | QR on screen and bill | UPI ID field, payee name read back, Skip quiet | | O |
| O6 | Udhar | Turn on credit | Yes, No stacked buttons; preset by shop type | Udhar | O |
| O7 | Ready | Show what is on, start | Short list of switched-on modules with +/- rows, "Use sample items" or "Start empty", black Start selling | | O |

#### Sell

| ID | Screen | Purpose | Key elements | Module | Freq |
|---|---|---|---|---|---|
| S1 | Sell, grid | Default sale view | Search bar, category pills, item tiles (name, price), Quick amount tile, held count, cart strip with total and Charge | | S |
| S2 | Sell, tables | Restaurant first view | Table map in a plain grid, table states (free, running, bill printed), Takeaway pill; tap table opens S1 for that table | Tables | S |
| S3 | Sell, appointments | Salon first view | Today's list by time, staff pills, Walk-in button opens S1 with services | Appointments | S |
| S4 | Sell, list | Kirana with many items | One-line rows, search first, barcode ready | Barcode | S |
| S5 | Weight entry | Sell loose goods | Keypad, kg or g toggle, or type ₹ amount; price per kg as caption; Add | Weight | S |
| S6 | Item options | Size, colour, add-ons | Variant pills, modifier pills with price captions, qty stepper, note, Add | Variants, Modifiers | S |
| S7 | Scan | Camera barcode | Full camera with frame; beep and adds; hardware scanners skip this and type into search | Barcode | S |
| S8 | Quick amount | Unlisted item | Keypad, optional name, tax pill, Add | | D |
| S9 | Cart | Review bill | Lines as +/- accordion rows, customer chip, discount row, total big, Hold, Charge (black). Phone full screen, tablet right panel | | S |
| S10 | Line edit | Change one line | Opens inside the row: qty, price (if allowed), line discount, note, Remove; serial field or batch pick when on | Serial, Batch | D |
| S11 | Discount | Bill discount | % pills (5, 10, 15), ₹ field, reason pill | | D |
| S12 | Customer | Attach a customer | Search by phone, recent list, Add new (name, phone), udhar balance caption | Udhar (balance) | D |
| S13 | Held bills | Resume parked bills | Rows: name or table, time, amount; tap to resume | | D |
| S14 | Send to kitchen | KOT | Prints KOT, shows "Sent" on table; Add more, Bill | Tables | S |
| S15 | Pay | Choose payment | Frosted sheet; total big; stacked full-width buttons: UPI, Cash, Split, Udhar; tip row when on | Udhar, Tips | S |
| S16 | UPI | Show QR | Large QR, amount big, payee caption, black Paid, quiet Not paid | | S |
| S17 | Cash | Change | Given amount keypad, note pills (₹100, ₹200, ₹500, Exact), change due big, black Done | | S |
| S18 | Split | Mixed payment | Two rows UPI and Cash with amounts, remaining big, Done | | D |
| S19 | Done | Close the sale | "Paid" small caption, amount big, Print, WhatsApp, black New sale; returns to Sell after a few seconds | | S |

#### Bills

| ID | Screen | Purpose | Key elements | Module | Freq |
|---|---|---|---|---|---|
| B1 | Bills | Find a past bill | Search (bill no, phone, amount), date pills (Today, Yesterday, Pick), filter pills (Paid, Udhar, Refunded) | | D |
| B2 | Bill | One bill | Lines, payment, time, staff; Print, WhatsApp, Refund; Cancel for owner | | D |
| B3 | Refund | Return money or goods | Lines with qty steppers (all by default), reason pills, refund as Cash, UPI or Udhar credit, owner PIN | | W |
| B4 | Udhar | Who owes | Total due big, customer rows with amounts, Remind all quiet | Udhar | D |
| B5 | Customer | Ledger | Balance big, entries list, Take payment (black), Send reminder (WhatsApp) | Udhar | D |
| B6 | Take payment | Repayment | Amount keypad, Full pill, UPI or Cash buttons, Done | Udhar | D |

#### Items

| ID | Screen | Purpose | Key elements | Module | Freq |
|---|---|---|---|---|---|
| I1 | Items | Catalog | Search, category pills, rows (name, price, stock when on), Add item; chips Low stock, Expiring when on | | W |
| I2 | Item | Add or edit | Name, price, category, GST rate pills, photo optional; module fields in +/- accordion rows: Sizes and colours, Add-ons, Sold by weight, Barcode, Stock, Batch and expiry, Serial number, Service time and staff | All item modules | W |
| I3 | Categories | Group items | Rows, reorder, rename | | O |
| I4 | Add-on groups | Modifier sets | Group rows (Sugar, Size, Extras), options with prices, required toggle | Modifiers | O |
| I5 | Stock in | Record a delivery | Search or scan item, qty, cost, batch and expiry when on, supplier optional, Save | Stock, Batch | W |
| I6 | Low stock | Reorder list | Rows with stock and alert level, Share list | Stock | W |
| I7 | Expiring | Near expiry | Rows by date | Batch | W |
| I8 | Import | Many items at once | Paste or Excel file, preview, Add all | | O |

#### Day

| ID | Screen | Purpose | Key elements | Module | Freq |
|---|---|---|---|---|---|
| D1 | Today | Money now | Total big, rows Cash, UPI, Udhar, Bills count, top 3 items; Cash in or out; black Close day | | D |
| D2 | Cash in or out | Petty cash | Amount, reason pills (Supplies, Owner took, Change added), Save | | D |
| D3 | Close day | Count the drawer | Expected cash caption, counted keypad, difference big, note, Close | | D |
| D4 | Day closed | Summary | Summary card, Print, WhatsApp to owner | | D |
| D5 | Reports | Longer view | Range pills (Week, Month, Pick), sales by day rows, items, payment types, GST summary, Export (Excel, Tally) | | W |

#### Store

| ID | Screen | Purpose | Key elements | Module | Freq |
|---|---|---|---|---|---|
| T1 | Store | Setup list | +/- rows: Shop, Bill and GST, UPI, Printer, Staff, Modules, Language, Backup, Plan, Help | | O |
| T2 | Shop | Details | Name, address, phone, logo | | O |
| T3 | Bill and GST | Bill look and tax | GSTIN, prices include tax toggle, footer text, 58 or 80 mm, live bill preview | | O |
| T4 | UPI | Payments | UPI ID, payee name, Test QR | | O |
| T5 | Printer | Hardware | Find printer (Bluetooth, USB), Test print, Print every bill toggle, kitchen printer when Tables is on | Tables (kitchen) | O |
| T6 | Staff | People and PINs | Owner PIN, staff rows with name and PIN, three switches: Refunds, Discounts, See totals | | O |
| T7 | Modules | Switch features | Rows with switch and one-line caption per module; turning one on opens a one-screen setup | | O |
| T8 | Tables setup | Floor | Number of tables, names, areas | Tables | O |
| T9 | Staff hours | Salon schedule | Staff rows, working days, services they do | Appointments | O |
| T10 | Backup | Data | Backup on or off, last backup time, Export, Restore, Add a device | | O |
| T11 | Plan | Billing | Bills used this month, price, Renew | | O |
| T12 | Help | Support | WhatsApp support, short guides | | O |
| T13 | Language | Switch | Same list as O1 | | O |

#### System

| ID | Screen | Purpose | Key elements | Freq |
|---|---|---|---|---|
| X1 | Lock | Who is selling | Staff name pills, 4-digit keypad, owner pill | D |
| X2 | Owner PIN | Gate for Items, Store, refunds | Small frosted keypad over the current screen | D |
| X3 | Offline | Trust | Quiet dot in the top bar; tap opens sheet: "Saved on this phone", bills waiting to back up | D |
| X4 | Empty states | First use | Sell: "No items yet", Add item and Quick amount. Bills: "No bills today". Items: Add item, Import. Day: "No sales yet" | O |
| X5 | Errors | Recover | Printer not found (Try again, Send on WhatsApp instead), UPI not confirmed (Mark paid, Cancel), low storage, wrong PIN, backup failed | D |
| X6 | Setup checklist | Finish setup later | Quiet card on Day: Printer, Owner PIN, Logo, Backup; disappears when done | O |

### Navigation pattern

| Device | Pattern | Detail |
|---|---|---|
| Phone | Bottom bar, text labels | Sell, Bills, Items, Day, Store. Labels plain text, 50% ink, active in #111. Cart strip with Charge sits above the bar, full width, so Charge never shares a row with a tab |
| Phone in a sale | Bar hides | Once the cart has items the bar hides on Sell; the cart strip takes the bottom. Bar returns on empty cart or swipe up |
| Tablet | Left rail | Five text labels top to bottom, lock at the foot. Sell is split: grid left, cart right, Charge bottom right |
| Counter mode | Cashier signed in | Rail or bar shows Sell, Bills, Day. Items and Store are hidden, not greyed |
| Owner mode | Owner PIN | All five sections. Times out to counter mode after a set time on shared devices; stays on for a one-person shop |
| One-person shop | No staff added | No PIN asked at all until a staff member is added |

### Key flows

Taps count the owner's or cashier's touches. Typing a field counts as one.

#### First sale after install (cafe)

1. Open app, O1 tap Hindi or English, Next
2. O2 tap Cafe
3. O3 type shop name and phone, Next
4. O4 tap No GST
5. O5 type UPI ID, Next
6. O6 tap No
7. O7 tap Use sample items, Start selling
8. S1 tap Chai
9. Tap Charge
10. S15 tap UPI
11. S16 customer scans, tap Paid
12. S19 tap WhatsApp or New sale

About 14 touches from install to a paid bill.

#### Cafe sale with a modifier

1. S1 tap Cold coffee, S6 opens because it has required add-ons
2. Tap Large
3. Tap Extra shot
4. Tap Add
5. Tap Charge
6. Tap Cash
7. Tap ₹200 pill, change shows big
8. Tap Done, back to Sell

#### Kirana sale by barcode and weight

1. Scanner reads Maggi, it adds (no tap)
2. Scan again, qty becomes 2 (no tap)
3. S1 or S4 tap Onion, S5 opens
4. Type 1.5, kg is preset
5. Tap Add
6. Tap Charge
7. Tap UPI
8. Tap Paid
9. Print happens on its own if Print every bill is on

#### Udhar sale and repayment

Sale:
1. Add items, tap Charge
2. S15 tap Udhar
3. S12 type phone digits, tap the customer (or Add new)
4. Tap Done; S19 shows new balance as caption, WhatsApp bill sends the balance too

Repayment:
1. Bills, tap Udhar pill
2. B4 tap the customer
3. B5 tap Take payment
4. B6 tap Full or type amount
5. Tap UPI or Cash, then Paid

#### Refund

1. Bills
2. Tap the bill (search if not today)
3. Tap Refund
4. Untick lines or lower qty if partial
5. Tap a reason pill
6. Tap Cash or UPI
7. Owner PIN on X2
8. Done; refund bill prints or shares

#### Day close

1. Day
2. Tap Close day
3. Type cash counted
4. Tap Close
5. D4 tap WhatsApp to send the summary to the owner, or Print

#### Turn on a module later (weight for a bakery)

1. Store, owner PIN if staff exist
2. Tap Modules
3. Switch on Sold by weight
4. One screen asks "Which items sell by weight?" with item pills
5. Tap the items, tap Done
6. Those tiles on Sell now show "per kg" and open S5

### Store type changes

| Store type | Sell first view | Cart and Pay | Item fields shown | Extra screens |
|---|---|---|---|---|
| Cafe, QSR | S1 grid, big tiles | Token number on bill optional; tip off | Add-ons | I4, S6 |
| Restaurant | S2 tables, Takeaway pill | Send to kitchen before Charge; split by item | Add-ons | S14, T8, kitchen printer in T5 |
| Grocery, kirana | S4 list or S1 grid, search and scan first | Udhar in Pay | Sold by weight, Barcode, Stock, Batch and expiry (offered) | S5, S7, I5, I6, B4 to B6 |
| Clothes, footwear | S1 grid | Exchange inside Refund | Sizes and colours, Barcode, Stock | S6 variant pills, I5 |
| Salon, spa | S3 appointments, Walk-in | Tip row; staff on each line | Service time and staff | T9 |
| Pharmacy | S4 list, search first | Batch pick on line | Batch and expiry, Barcode, Stock | I7, batch in S10 |
| Mobiles, electronics | S1 grid | Serial on line, warranty on bill | Serial number, Barcode, Stock | Serial field in S10 |
| Bakery, sweets | S1 grid | Weight lines | Sold by weight, Stock, Add-ons (offered) | S5 |
| Shop, stationery | S1 grid | Core only | Barcode, Stock | I5 |
| Repair, services | S1 grid with Quick amount up front | Udhar common | Serial (offered) | Job notes on the bill |

## 4. Mockup plan

Round one, in order. Phone means a 6.5 inch Android at 1x; tablet means a 10 inch landscape.

| # | Screen | Store type | Device | Leading Gentle Monster rule | Why first |
|---|---|---|---|---|---|
| 1 | S1 Sell, grid with cart strip | Cafe | Phone | One black button: Charge is the only black element | The screen used hundreds of times a day |
| 2 | S6 Item options | Cafe | Phone | Outline pill chips for size and add-ons | Proves modifiers stay at 2 to 3 taps |
| 3 | S15 Pay and S16 UPI | Cafe | Phone | Frosted modal with stacked full-width buttons | The money moment; UPI is the default in India |
| 4 | S19 Done | Cafe | Phone | Big object, small caption: amount huge, "Paid" small | Sets the calm finish tone |
| 5 | S1 with S5 Weight entry | Kirana | Tablet | Big object, small caption: weight and price large, per kg as caption | Tablet split layout plus the second most common module |
| 6 | S9 Cart with one line open | Kirana | Phone | +/- accordion rows | Shows qty, discount and remove without new screens |
| 7 | O2 Shop type | Any | Phone | Serif caps title, weight 400, outline pills | First impression; decides the whole app |
| 8 | D1 Today and D3 Close day | Cafe | Phone | #F3F4F6 page, #111 ink, 50% quiet ink, one number | Owner's daily check |
| 9 | B1 Bills and B3 Refund | Clothes | Phone | Plain rows, quiet ink captions | Covers history, refund and owner PIN |
| 10 | I2 Item with module rows | Clothes | Phone | +/- accordion rows for each module field | Shows how one form grows with modules |

Round two: S2 table map (Restaurant), S3 appointments (Salon), B5 udhar ledger (Kirana), T7 Modules, X1 Lock, X3 Offline, X4 empty Sell.

## Open questions

| Question | Why it matters |
|---|---|
| Should the tab bar hide during a sale on phones, or stay with the cart strip above it? | Hiding gives room and protects Charge; staying is easier to learn |
| Cashier sees Day totals by default, or only Close? | Many owners hide revenue from staff ([market doc](2026-12-15-pos-market.md#pain-themes)) |
| Udhar under Bills, or its own tab for kirana only? | Kirana owners use it daily; a sixth tab breaks the 5 limit |
| Text-only tab labels, or icons with labels? | Gentle Monster uses plain text; low-literacy users may need icons |
| Should store type switch Sell to list view by default for kirana? | Big catalogs vs the calm grid look |
| Does Kai appear anywhere, for example in Help or setup? | Fits the other products, must never sit on Sell |
