# POS plan

## Goals

Every screen and feature is checked against these five.

| Goal | What it means in the app |
|---|---|
| Easy to understand | Plain words, one black button per screen, no training needed |
| Grow sales | Day shows what sells, when, and what to do next (restock, push a slow item, collect udhar) |
| Less friction | 2 taps to charge, nothing asks mid-sale, works offline |
| Legal by default | Every bill follows GST rules (invoice fields, numbering, credit notes, bill of supply for non-GST shops). Records kept 8 years (72 months from the annual return due date) |
| Taxes made easy | Monthly GST summary ready for GSTR-1 and GSTR-3B, one tap to send to the CA, every bill and document stored and searchable |

## Status 2026-12-20

Cafe-only build done on `feat/foundations-2026-12`: setup, sell, options, UPI and cash, bill and kitchen printing, orders, today and close day, Hindi. Play Store steps in [play-store.md](play-store.md) wait on a domain and a Play account. Next: cafe visits and the 20-shop pilot ([make-it-work](research/2026-12-15-make-it-work.md)).

## Simple version

Four steps. Each ends with a demo.

| Step | What | Done when |
|---|---|---|
| 1. Look | 10 mockups | You like it |
| 2. Sell | Items, sell, UPI and cash, bill, print, WhatsApp, close day | A real shop sells for a day on one phone |
| 3. Fit | Shop types and their features | Cafe, kirana and clothes shop each feel made for them |
| 4. Grow | Backup, more phones, staff, launch | First paying shops |

## Decided (no choice needed)

One rule: pick the default that a shop owner never has to think about. Change later only if a real shop struggles.

| Question | Decision | Why |
|---|---|---|
| Bottom bar during a sale | Always visible | Same screen every time is easier to learn |
| Udhar | Inside Bills | Fewer tabs; kirana gets it switched on by default |
| Tab labels | Icon + word | Works for owners who read little English |
| Access | Two levels. Staff: Sell, Bills (print, resend), Close. Admin: everything, including Items, Day analytics, Taxes, refunds, Store | Workers sell; the owner runs and grows the business |
| Staff see today's total | No | Owners hide revenue from staff |
| Free plan | 300 bills a month, one phone | Generous for small shops |
| Paid plan | ₹1,499 a year, everything included | One number, below every rival |
| App type | Web app on Android first, Play Store later | Fastest to ship and change |
| Setup | 3 questions: what you sell, shop name, UPI ID. GST, language, udhar come with smart defaults and live in Store | Sell within 2 minutes |
| Kai | Not in v1 | Nothing on the counter that isn't selling |

## Simple for the owner

| Rule | Meaning |
|---|---|
| Defaults, not questions | Every setting starts right for the shop type |
| One way to do each thing | No two buttons that do the same job |
| One black button per screen | The next step is always obvious |
| Features appear, never menus | Turning on Weight adds a row, not a new screen |
| Nothing asks mid-sale | No pop-ups, no upsells, no confirmations except refunds |

## Detailed version

The rest of this doc is the full breakdown behind the four steps.

Built on the research in [docs/research](research/). Milestone details and tests: [engineering breakdown](research/2026-12-15-pos-engineering-breakdown.md#build-order). Rules per area: [what to follow](research/2026-12-15-pos-what-to-follow.md).

## How the problem divides

| Layer | Parts | Depends on |
|---|---|---|
| 1. Money core | Pricing + GST engine, bills ledger, bill numbers, refunds | Nothing; pure logic |
| 2. Counter | Sell screen, cart, payment sheet, Done, receipts, printing | Money core |
| 3. Shop data | Items, local database, day close, reports | Money core |
| 4. Flexibility | Setup questions, shop type presets, module system, the 11 modules | Counter + shop data |
| 5. People | Owner and cashier PINs, lock | Counter |
| 6. Cloud | Account, backup, sync between phones, licence | Everything local works first |
| 7. Business | Pricing plan, support, Play Store, launch | A tested app |

## Phases

| # | Phase | Output | Done when |
|---|---|---|---|
| 0 | Decisions | Answers to open questions; CA check on GST rules | Every open question has an answer |
| 1 | Design | Round one: 10 mockups (Sell, item options, Pay, Done, kirana weight, cart, shop type, Day, Bills, item form) | User approves the look |
| 2 | Foundations (M0-M1) | App shell, PWA install, Gentle Monster tokens, pricing engine with 50 worked carts | Installs offline on Android; all carts pass |
| 3 | First real sale (M2-M3) | Items, Sell grid, cart, cash, UPI QR, split, Done | A sale paid by UPI in GPay and PhonePe with the right amount |
| 4 | Bills and paper (M4-M5) | Bill history, refund as credit note, held bills, printing, WhatsApp | Hindi bill prints right on 2 cheap printers |
| 5 | Day (M6) | Today, cash in/out, close day, CSV export | Close day matches a hand count |
| 6 | Flexibility (M7) | Setup questions, presets, module slots, Weight + Modifiers first | Cafe and kirana show different Sell screens from one app |
| 7 | People (M8) | PINs, owner gate, lock | Cashier can't open Items or refund |
| 8 | Cloud (M9) | Account, pairing, sync, backup, restore | Two phones sell offline, reconnect, no lost or double bills |
| 9 | All modules (M10) | Variants, Stock, Barcode, Udhar, Batch, Serial, Tables + KOT, Appointments, Tips | Each shop type passes its flow |
| 10 | Field test (M11) | Speed pass on a 3 GB phone; 3-5 real shops for 2 weeks | Owners use it a full day with no help |
| 11 | Launch | Pricing live, Play Store wrapper, WhatsApp support | First paying shops |

Each phase ends with a demo and the user's go before the next one starts.

## How we work as engineers

| Rule | Why |
|---|---|
| Design first, then build | Mockups are approved before any screen is coded |
| Build in thin slices that work end to end | A real sale by phase 3, not 9 half-done screens |
| Money logic is pure code with tests first | A GST bug is a legal bug; 50 worked carts guard it |
| Local first, cloud last | Offline is the product; sync is added on top of a working app |
| One core, modules as switches | Shop types never fork the code |
| Paid bills never change | Refunds are new linked bills; no sync clashes, clean audit |
| Test on real cheap hardware early | Printing and slow phones are where rivals fail |
| Small budgets | App bundle, cold start and tap counts have limits checked in CI |
| Real shops before launch | Tests passing is not the same as a shop owner finishing a day |
| Small commits per step, on a branch | Easy review and rollback |

## Risks to retire early

| Risk | Retired in |
|---|---|
| GST rules read wrong | Phase 0 (CA) and phase 2 (worked carts) |
| Bluetooth printing on Android web | Phase 4, with real printers bought in phase 2 |
| UPI QR not opening in some apps | Phase 3 |
| Owners want a Play Store app | Phase 11 wrapper, decided in phase 0 |
| Sync clashes across phones | Phase 8 design: append-only bills, per-device numbers |

## Unknown barcodes

Checked 2026-12-15: Open Food Facts found 1 of 4 Indian barcodes tried, with rough names ("maggi", quantity "70"). GS1 India DataKart is where brands register product data; access is for GS1 members, no open lookup confirmed.

| Order | Source | Gives |
|---|---|---|
| 1 | This shop's own items | Name, price, GST |
| 2 | Our shared list: when several shops name the same barcode the same way | Suggested name and size |
| 3 | Open Food Facts (free, patchy for India) | Suggested name |
| 4 | Nothing found | Helper types the price and sells; admin names it later in Items to check |

Price and GST are never filled in for the owner. The price on the pack and the shop's GST rate can differ, so the owner always confirms them.
