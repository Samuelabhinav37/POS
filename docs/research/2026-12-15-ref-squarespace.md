# Squarespace reference study for POS

Date: 2026-12-15. Sources: Mobbin (Squarespace iOS app and web admin), support.squarespace.com, App Store reviews, Reddit, Trustpilot. Compared against `mockups/round-4.html`.

## Summary

1. Squarespace onboards with 2 short questions (topic, goals), then builds a ready site and turns the answers into a home checklist grouped by goal.
2. Its admin is black, white and grey with one filled black button per screen, caps labels and no decoration except real product photos.
3. In-person selling hides behind a "+" sheet: Start new transaction, tap items into a bag, Charge, choose payment, receipt or Skip.
4. Analytics is a stack of quiet cards: 3 numbers in a row, a thin sparkline, a day/day change, then one suggested action.
5. Users love the look and the desktop builder; they hate the mobile app's bugs, slow payouts, US-only POS and needing Square hardware.

## Flow map

| Step | What the user sees | Mobbin link |
|---|---|---|
| Web landing | Full-bleed photo, one line "A website makes it real", one button | [Web onboarding flow](https://mobbin.com/flows/e76d1476-38c5-4a6e-9f4c-478f90b52825) |
| Topic | "What's your site about?" one search field, progress line, "I'm just browsing" escape | [Web onboarding flow](https://mobbin.com/flows/e76d1476-38c5-4a6e-9f4c-478f90b52825) |
| Goals | "What do you want to do with your website?" 14 checkbox tiles, Back and Finish | [Goals screen](https://mobbin.com/screens/b823aac9-73db-4166-aa5f-cba5c0f5401c) |
| Account | First name, last name, email, password, one black Continue | [Web onboarding flow](https://mobbin.com/flows/e76d1476-38c5-4a6e-9f4c-478f90b52825) |
| Loading | One black square, "Setting things up..." | [Web onboarding flow](https://mobbin.com/flows/e76d1476-38c5-4a6e-9f4c-478f90b52825) |
| Blueprint builder | Live preview left, one question right, step tabs at bottom (Topic, Goals, Site Info, Homepage, Pages, Colors, Fonts) | [Brand personality](https://mobbin.com/screens/fe67f9a7-4ef7-4263-b458-47292ffefc0a), [Build homepage](https://mobbin.com/screens/b4adc629-4f6b-4021-8434-83e626a2818b), [Building a website flow](https://mobbin.com/flows/6a0880c9-76a2-4390-9a6a-5cce826e77f4) |
| Home checklist | "Welcome, Alex", Get started groups with 2/7 bars, site card on the right | [Home checklist](https://mobbin.com/screens/f34a38f9-59b1-49bd-8980-7870a54e28af), [Home flow](https://mobbin.com/flows/c2242f68-1259-49c7-a766-e5f33714e4d0) |
| Template path | Template picker, then preview with palette and font packs, "Start with this design" | [Template flow](https://mobbin.com/flows/504a7a46-a696-4520-80f9-fb7b3fd6090c) |
| Login | Email + password or Google, Apple, Facebook; 6-digit email code | [Logging in flow](https://mobbin.com/flows/99f505d6-af33-4e7e-856a-8014612313a3) |
| iOS app home | Traffic 3-up, one promo card, floating black + | [iOS onboarding flow](https://mobbin.com/flows/69fc924f-852d-4a66-b4bf-2fc2f7cc99ae) |
| Create sheet | + opens a sheet: Start new transaction, Add new product, Create discount code | [Create flow](https://mobbin.com/flows/6a870397-7a95-4304-a769-8b8a90659080) |
| POS intro | "Sell In Person", phone mock, Get started, Not now | [Sell in person](https://mobbin.com/screens/9b96b59f-e743-4506-b430-5e63e52ca05e) |
| POS permissions | "Turn On Permissions", 1 of 4, Location, Microphone, Bluetooth rows with Allow | [Permissions](https://mobbin.com/screens/53205d35-5340-48df-8bce-831a9464d8e6) |
| POS item list | Grid or List toggle, Custom Amount row first, items with photo and price | [Starting a new transaction flow](https://mobbin.com/flows/0547e610-a54a-48c8-9e16-eee9ae8ca8f2) |
| Selling tab | Orders, Products, Payments, Payouts, Discounts as text tabs | [Selling payments](https://mobbin.com/screens/560da204-3839-4bd6-9af8-428822e5f5c5), [No orders](https://mobbin.com/screens/ed662c8b-29fc-4ca9-a726-86717dd6cba1) |
| Add product (iOS) | Cancel / Add Product / Save; photo carousel, Name, Price, On Sale, Track Stock, SKU | [Add product](https://mobbin.com/screens/49f04e8e-b1f6-4ab3-a7e4-a31add91b61d), [With image](https://mobbin.com/screens/eabedb0f-7486-43ea-aa0b-fb3f7c0623a7), [Variants](https://mobbin.com/screens/eca88463-ff97-46d5-81cf-5865e6eacde4) |
| Analytics (iOS) | Sales overview 3-up, traffic 3-up, activity log, geography | [Analytics](https://mobbin.com/screens/95c1e09a-7efe-4d29-a1f8-ddd422d40d61), [Suggested action](https://mobbin.com/screens/27e8977f-e470-4822-8199-56af9a3d8987), [Funnel](https://mobbin.com/screens/fc6e23fa-132b-442d-9ef7-38c313fdc918), [Drag cards toast](https://mobbin.com/screens/ef2ce923-dfe4-4bc4-a2df-bcda986384c9) |
| Orders (web) | Tabs All, Pending, Fulfilled, Canceled; search; table; Export data | [Orders](https://mobbin.com/screens/d845441d-6b98-4bad-b5f1-6aa32a21383f), [Export modal](https://mobbin.com/screens/e61c74a4-d86b-474f-b37d-aac8828783ca), [Sort](https://mobbin.com/screens/dfa931ac-9a70-4f2a-83b9-da510cf13213) |
| Products (web) | Tabs Physical, Services, Downloads, Gift Cards; Stock and Price columns | [Products](https://mobbin.com/screens/dd9e833f-3677-4b5d-be37-241d0ed07bf7), [Creating a product flow](https://mobbin.com/flows/a6f2928b-4639-4b93-a49f-3d029a57d8d3) |
| Payments setup | Split modal: left "Squarespace Payments" + help card, right one form, "Close and save for later" | [Industry dropdown](https://mobbin.com/screens/d4fef770-6317-4099-8230-9c918e140a50), [Business details](https://mobbin.com/screens/edc0080e-acf3-4812-aad8-770c593da41d) |
| Staff | Permissions: Owner, Invite contributor; invite form with role toggles | [Inviting a contributor flow](https://mobbin.com/flows/7a081c0a-d78a-442f-8e0f-11799d88b4ba) |
| Notifications | Analytics Insights toggle, per site Traffic Alerts and Store Alerts | [Notifications](https://mobbin.com/screens/56eb4b9d-fcd2-4559-80a7-7fbf30e4da02), [Traffic alerts intro](https://mobbin.com/screens/5fa03a92-d212-4d3d-8710-8b41b5bc7216), [Site alerts](https://mobbin.com/screens/14dd584f-5a5f-4143-bfea-3cd7f37e8504) |
| Empty states | "No orders yet / When you make your first sale, it will show up here." | [Discounts empty](https://mobbin.com/screens/ee58f3e5-38c9-4d25-84a9-0fda54c5548b), [Web onboarding p2 flows](https://mobbin.com/flows/8f62c82d-8af1-4048-b57e-38095d186e26) |

## In-person selling, from the docs

Source: [Selling in person with Squarespace](https://support.squarespace.com/hc/en-us/articles/360035711431-Selling-in-person-with-Squarespace) (updated 2026-10-29).

| Step | Squarespace | POS today (round-4) |
|---|---|---|
| Start | + then Start new transaction | Sell is the home tab |
| Add | Tap items into a bag, or search | Tap tiles, -/+ on bill |
| Charge | Charge, then pick method: Tap to Pay, Square Reader, cash, manual card | Pay sheet: UPI, Cash |
| Cash | Enter amount given, Tender, app shows change due | Cash entry |
| Receipt | Asks for email, Skip allowed; merchant gets copy | Done screen |
| Custom amount | Quick Pay: keypad, optional note, Charge | Not a first-class path |
| Pay later | Pay Links: link or QR, fixed or flexible amount, stock not updated | UPI QR on screen |
| Refund | Exit POS, Commerce, Orders, Fulfilled, order, Manage, Issue refund, amount, Refund (9 steps) | Bills screen |
| Stock | Tap to Pay and Reader update stock; Pay Links do not | Items screen |

Availability: US and UK only; Square Reader is US only; cash still needs a Square account ([Square Reader](https://support.squarespace.com/hc/en-us/articles/41203307826445-Accepting-payments-with-a-Square-Reader), [Connect a payment processor](https://support.squarespace.com/hc/en-us/articles/235161188-Connect-a-payment-processor)).

## Patterns

| Pattern | Where | Why it works | How users feel | How POS could use it | Risk for small Indian shops |
|---|---|---|---|---|---|
| 2-question setup | Topic + Goals ([goals](https://mobbin.com/screens/b823aac9-73db-4166-aa5f-cba5c0f5401c)) | Answers drive templates, pages and checklist; no blank start | Feels understood, quick | Keep "Shop type" one screen; add one multi-pick "What do you sell" (counter, takeaway, credit/udhaar, GST bills) | 14 options is too many; use 4 to 6 picture chips |
| Escape hatch | "I'm just browsing" top right | Removes pressure to answer | Safe to explore | "Skip, set up later" on shop type | Skipped setup leaves wrong tax defaults |
| Recommended tags | Build homepage, Add pages ([screen](https://mobbin.com/screens/b4adc629-4f6b-4021-8434-83e626a2818b)) | Pre-checked defaults with a small "Recommended" pill | Low effort, still in control | Pre-tick common items per shop type (chai, samosa; atta, rice) | Pre-filled prices may be wrong; mark them "edit price" |
| Live preview beside question | Blueprint | Each answer shows its effect at once | Confidence, delight | Show the Sell grid filling as owner adds items | Costly on cheap Android phones |
| Goal-grouped checklist | Home ([screen](https://mobbin.com/screens/f34a38f9-59b1-49bd-8980-7870a54e28af)) | 3 groups, each with a count bar 0/3; Show all collapses | Clear next step | Admin home: "Start selling" 3 steps (add items, UPI ID, first bill) | Hide once done; owners hate nag lists |
| "+" create sheet | iOS home ([flow](https://mobbin.com/flows/6a870397-7a95-4304-a769-8b8a90659080)) | All create actions in one place, icon + title + one line | Calm home, one known door | Admin only: New item, New staff, Discount | Helpers must not hunt for Sell; Sell stays the home |
| Custom Amount first row | POS item list | Unknown item never blocks a sale | Relief | "Other amount" tile first on Sell grid | Overuse hides item data; nudge to save as item later |
| Quick Pay keypad + note | Docs | Sell without catalog in 3 taps | Fast | Same, for kirana loose goods | Notes skipped; GST rate unknown, default to shop rate |
| Permission primer | POS permissions ([screen](https://mobbin.com/screens/53205d35-5340-48df-8bce-831a9464d8e6)) | Explains need before OS prompt, step 1 of 4 | Fewer denials | Camera (scan) and notifications primer with one line why | Location for tax does not apply in India; drop it |
| Change due | Cash Tender | App does the maths | Trust at counter | Show "Return ₹20" big on cash | Must handle ₹2000 notes, round off |
| Receipt Skip | After sale | Receipt optional, never blocks | Quick | WhatsApp or SMS bill, Skip default | Email receipts rare in India |
| 3-number row | Analytics, Products & Services ([screen](https://mobbin.com/screens/95c1e09a-7efe-4d29-a1f8-ddd422d40d61)) | Revenue, Units, Orders side by side with thin sparkline and day/day | Glanceable | Today: Sales, Bills, Avg bill under the donut | "0.0% day/day" on empty days reads as failure; hide change when 0 |
| Suggested action card | Analytics ([screen](https://mobbin.com/screens/27e8977f-e470-4822-8199-56af9a3d8987)) | One sentence, black button + Dismiss | Helpful, not pushy | "Atta is low. Add stock" one at a time | Too many tips feels like ads |
| Drag cards to rearrange | Analytics toast | Owner picks what matters | Ownership | Skip for v1 | Extra decision; conflicts with fewer choices goal |
| Status tabs + export | Orders web ([screen](https://mobbin.com/screens/e61c74a4-d86b-474f-b37d-aac8828783ca)) | Pending/Fulfilled/Canceled tabs; export asks only 3 things | Order and control | Bills: All, UPI, Cash, Refunded; Export for CA as CSV/PDF by month | Owners will not filter; CA needs GSTR-ready format |
| Text tabs, grey inactive | Selling tab | Many sections without boxes or icons | Calm | Items: All, Low stock, Hidden | Small grey text hard in sunlight; raise contrast |
| Split setup modal | Payments ([screen](https://mobbin.com/screens/edc0080e-acf3-4812-aad8-770c593da41d)) | Left: what you get + help; right: one form; Save for later | Not trapped | Store > Payments (UPI ID, bank) with "Finish later" | KYC style forms scare; ask only UPI ID first |
| Role toggles | Invite form ([flow](https://mobbin.com/flows/7a081c0a-d78a-442f-8e0f-11799d88b4ba)) | 8 toggles per person | Powerful | Use 2 roles only: Helper, Owner | 8 toggles is decision fatigue; keep presets |
| Empty state sentence | Orders, Discounts | Title + one line saying when it fills | No dead end | "No bills yet. Your first sale shows here" | Fine as is |
| Feature primer | Traffic Alerts intro ([screen](https://mobbin.com/screens/5fa03a92-d212-4d3d-8710-8b41b5bc7216)) | Shows example alert before asking | Knows the value | "Get a message at closing with today's total" | Notification spam risk |

## How Squarespace adapts to business type

| Input | Where asked | What it changes |
|---|---|---|
| Topic ("Food") | Step 1 search field | Imagery, copy and template ranking |
| Goals (sell products, appointments, invoices...) | Step 2 multi-pick | Recommended pages (Shop, Services), homepage sections, checklist groups ("Start selling your physical products" vs "Start selling services") |
| Brand personality | Blueprint | Colour palette and font pack recommendations, AI copy tone |
| Industry | Payments setup dropdown, grouped "Most popular", Retail, Food and drink | Risk and compliance only, not UI |
| Product type | Products tabs: Physical, Services, Downloads, Gift Cards | Fields shown (Stock only for physical) |

Notable: the services checklist shows "Add a service, Connect payment processor, Customize checkout" while the products one shows "Add a product, Connect a payment processor, Add a fulfillment method" ([services home](https://mobbin.com/flows/504a7a46-a696-4520-80f9-fb7b3fd6090c)). Same layout, different words. POS can do the same for cafe vs kirana.

## Visual rules observed

| Rule | Observation | POS match |
|---|---|---|
| Palette | White page, light grey card #F5 range, ink near black, mid grey secondary | Close; POS uses #F3F4F6 page |
| Accent | None in admin; only semantic: green "Strong password", yellow Pending, grey Fulfilled pills, red Delete | Keep; one green for paid at most |
| Buttons | One filled black rectangle per view (Continue, Next, Get started, Purchase). Secondary is outline or plain caps text (Not now, Back, Cancel) | Matches "one black button" |
| Shape | Mostly square corners on web; app buttons square; FAB is a black circle | POS uses pills; keep pills, it is our identity |
| Type | Sans throughout (Clarkson/Helvetica-like). Page title ~28 to 34px regular weight. Section labels 10 to 11px caps with tracking. Body 14 to 16px | POS serif caps titles are a deliberate difference; borrow the tiny caps section labels |
| Numbers | Big plain numerals, no colour, 3 per row with hairline dividers | Use for Today |
| Charts | Black bars on light grey track; funnel in black/grey only; one thin black sparkline | Donut in ink + greys, no rainbow |
| Spacing | Generous: 24 to 32px page margin, 16px card padding, rows 56 to 64px tall with hairline separators | Keep rows tall for thumbs |
| Imagery | Real product photos on warm beige; no illustrations, no icons in lists except tiny line icons | Item photos optional; never stock clipart |
| Motion | Minimal; loading is a single black square | Keep |
| Nav | iOS: 4 icon tabs (Home, Analytics, Selling, Menu), label only on active | Helper: 3 tabs max |

## Copy rules observed

| Rule | Example |
|---|---|
| Questions as headings in setup | "What's your site about?", "What do you want to do with your website?" |
| One-line promise under title | "We'll tailor content and advice to your site needs." |
| Verb-first buttons, caps | CONTINUE, GET STARTED, KEEP GOING, CREATE DISCOUNT |
| Soft exit next to every ask | NOT NOW, I'M JUST BROWSING, DISMISS, CLOSE AND SAVE FOR LATER |
| Rows: title + one short line | "Start new transaction / Sell products or services in person" |
| Empty states say when it fills | "When you make your first sale, it will show up here." |
| Reassure on changeable choices | "You can change it later." |
| Suggestions as one sentence | "Creating a discount code could increase sales." |

Copy to avoid copying: "Uniq. visitors", "0.0% day/day", "Fulfillment", "Payouts" vs "Payments" split. These confuse non-technical owners.

## User sentiment

| Source | Praise | Complaints |
|---|---|---|
| App Store, 4.6 from ~19K ratings ([listing](https://apps.apple.com/us/app/squarespace-run-your-business/id1361797894)) | "very user friendly", "Best app I ever used to sell & manage my products", years of stability, no hacks | Crashes and freezes when editing, "half of the features are cut off by the screen on mobile", update broke label purchase button, slow funds release on balance card, subscription cancel bugs, "good only for tracking traffic and discount codes" |
| Reddit r/squarespace ([POS hardware thread](https://www.reddit.com/r/squarespace/comments/10z889b/squarespace_pos_app_only_works_with_certain/), [Square POS thread](https://www.reddit.com/r/squarespace/comments/1bwhixq/stay_away_from_square_pos/)) | Quick start for small business | POS only works with certain Square hardware; disappointment after marketing promise; mobile editing misplaces elements |
| Trustpilot, ~5K reviews ([page](https://www.trustpilot.com/review/www.squarespace.com)) | Fast, kind support; "got what I needed done with as few steps as possible"; professional design | Rising prices; refund delays; cannot delete card info, "feels scammy" |

Takeaway: the look earns trust; reliability, money timing and hardware lock-in lose it.

## What does NOT fit our users

| Squarespace trait | Why it fails for a kirana or cafe |
|---|---|
| Email-first account, password | Owners use phone + OTP; many have no active email |
| POS behind "+" sheet | Selling is the main job; it must be the first screen |
| Card-first payments, Square Reader | India counter is UPI QR and cash; card is minor |
| Web traffic analytics (visits, geography, funnel) | No website; they need sales, top items, cash vs UPI |
| Receipt by email | WhatsApp or printed bill expected |
| Refund in 9 steps | Return at counter must be 2 or 3 taps from the bill |
| 8 permission toggles per staff | Owners want Helper or Owner, nothing else |
| Desktop-only setup steps ("Log in on desktop to continue") | Many owners have only a phone |
| English-only, US tax by location | Need Hindi and regional text, GST by item HSN rate |
| Trial + paywall in onboarding | Price shock before first sale; show value first |
| Drag to rearrange dashboards | Adds choices; we are cutting choices |

## Top 10 lessons for POS, ranked by impact

| Rank | Lesson | Apply in round-5 |
|---|---|---|
| 1 | Setup answers must change the product, visibly | Shop type picks the starter items, tax rate, and Sell grid layout; show the grid right after |
| 2 | Turn setup leftovers into a short goal checklist with a count bar | Admin Today shows "Start selling 1/3" until first bill, then disappears |
| 3 | Never block a sale on missing data | "Other amount" tile first on Sell; save as item later |
| 4 | Pay screen does the maths | Cash: type given, show "Return ₹X" large; UPI: QR + auto paid state |
| 5 | One black button plus a soft exit on every ask | Every setup and pay screen: one black pill + "Not now" text |
| 6 | Numbers in a quiet row, one change line, hide when zero | Today: Sales, Bills, Avg bill; no "0.0%" |
| 7 | One suggested action at a time, dismissable | Low stock or "top seller" tip, never a list |
| 8 | Two roles, not toggles | Helper: Sell, Bills. Owner: everything. Preset only |
| 9 | Empty states say when they fill | "No bills yet. Your first sale shows here" |
| 10 | Reliability is the brand | Offline-first billing; failed actions keep data; test on low-end Android before polish |
