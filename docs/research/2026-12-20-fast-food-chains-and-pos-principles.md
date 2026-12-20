# Fast food chains and the 10 POS principles

## How the big chains make their POS easy

| Chain | What they do | Confidence |
|---|---|---|
| McDonald's (NP6 / NewPOS, own code since 2007) | Menu layout, button positions and order flow are the same in every store, so crew move between stores without relearning; category buttons, one tap adds an item; size and "make it a meal" keys sit in fixed places | Secondary sources (ConnectPOS, simulator projects), no official docs |
| Subway (SubwayPOS on PAR) | Screens follow the sandwich line: bread and size first, then filling, cheese, toasting, veggies, sauce, the same order the sandwich is made in; training is a 3 minute video plus a 10 minute module | Training sites and vendor page |
| Starbucks | The register follows the order people say a drink and the boxes on the cup: size, temperature, drink, then changes | Training flashcards, barista blog |
| Chick-fil-A | 4 to 8 staff take orders on handhelds in the drive-thru line; each order is tagged to the car's place in the queue | QSR.pro, PaymentNerds |
| Taco Bell, Starbucks drive-thru | Tablets in the line ("bellhops") to take orders before the window | QSR Magazine 2020 |

What it teaches us:
- Never move buttons. The same item stays in the same place on every device and after every update.
- Ask choices in the order the item is made (size, then milk, then extras), set by shop type.
- Let staff take orders on a phone away from the counter, with a name or table tag on each order.
- Short training is possible when the screen follows the real job step by step.

## The 10 principles checked against round 10

| Principle | Round 10 | Gap |
|---|---|---|
| 1 Simplify | Yes: one sidebar, item grid, order panel, one main button | None big |
| 2 Follow the staff steps | Partly: order, options, kitchen, pay, receipt | Voids, refunds, split bill and sold-out items not shown |
| 3 Design for a new hire | Partly: words on every icon, sample menu | No first-day tips |
| 4 Consistency | Yes: same layout every size, 8/16/24 spacing, fixed grid pages | None |
| 5 Colour and shape coding | Partly: soft category colour is optional | Make it the default; keep items as rounded squares and choices as pills |
| 6 Easy navigation, red badges | Partly | No red dot for sold-out items or team notes |
| 7 Upsell | No | One quiet suggestion in the order panel by time of day |
| 8 Gamify | No | Keep it quiet: a short end-of-shift summary, no badges or leaderboards |
| 9 Permissions | No | Staff PIN; cashier vs manager for voids, refunds, discounts |
| 10 Light mode for daylight | Light only | Add a dark mode and a high-contrast daylight mode |

## Sources

- https://www.connectpos.com/mcdonalds-pos-system/
- https://github.com/crashbash111/mcdonalds-registersimulator
- https://thetrainingassociates.com/services/system-implementation-training/
- https://www.orga-systems.com/subway-pos-system/
- https://4w1hsandwichmaker.store/subway-training-overview-and-insights-pos-01/
- https://baristalife.co/blogs/blog/how-to-order-at-starbucks-like-a-regular
- https://quizlet.com/206640857/starbucks-training-flash-cards/
- https://qsr.pro/articles/chick-fil-a-drive-thru-throughput-30-cars
- https://paymentnerds.com/blog/what-pos-system-does-chick-fil-a-use-and-why-it-works/
- https://www.qsrmagazine.com/operations/design/taco-bell-unveils-new-restaurant-built-digital-future/
- Mobbin: McDonald's customise https://mobbin.com/screens/eeb9d402-6ce0-4178-800a-299624310733

## Round 12-13 findings (2026-12-20)

| Topic | What real systems do | What we copy |
|---|---|---|
| Sold out | Toast: button greyed, 0 on it, cannot be tapped | Grey stripes, red "Sold out" label, price struck, tap blocked |
| Repeat order | NCR Aloha "Repeat item" keeps modifiers; Starbucks saved drinks; SkyTab "Order again" by phone; Square for Restaurants recalls past orders | + on a line copies options; customer usual and last order one tap; usual on top of options |
| Delivery apps | Uber Eats on Square: orders land in POS, sold out syncs, pause when busy; cancels happen in the app; Otter/Deliverect/Chowly merge apps | One Orders board with source label, ring until accepted with ready time, pause, connect per app, +% app prices |
| Table number at counter | McDonald's: numbered tent, number typed at kiosk/counter, staff bring food; Chick-fil-A: tap or type table number in app | Table number keypad, number on the order and kitchen ticket, kitchen pass "Bring to tables" |
| Order number | Counter shops show numbers on receipt and a ready screen | Preparing / Ready TV screen |
| Floor plan | Toast: tables change colour by status; Square: time since bill opened, merged tables shown linked | Tables where they stand, seated = dark with bill and time, bill printed, food ready dot, Move/Merge/Split, edit layout on a grid |
| Cash | Quick buttons below the total are useless; change must never go negative | Exact, then next notes above total; "Still to pay" in red, Done waits |

Sources: support.toasttab.com/en/article/86-an-Item, docs.ncrvoyix.com/restaurant/aloha-cloud/using/repeating_an_item, releasenotes.shift4.com/announcements/ann_WUz6AFqoS5vuT, merchants.ubereats.com (Square integration relaunch May 2025), squareup.com/help/us/en/article/8445, mcdonalds.com/gb/en-gb/help/faq/how-does-table-service-work.html, chick-fil-a.com/customer-support (Mobile Dine-In), support.toasttab.com/en/article/New-POS-Managing-Tables, squareup.com/help/us/en/article/8146. KFC's table-number process was not found in any source.
