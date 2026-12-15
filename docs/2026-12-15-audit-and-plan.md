# POS round 4 audit and round 5 plan

Audited: [mockups/round-4.html](../mockups/round-4.html) (round 3 + latest fixes). Against: [Klarna](research/2026-12-15-ref-klarna.md), [Shopify](research/2026-12-15-ref-shopify.md), [Squarespace](research/2026-12-15-ref-squarespace.md), plus UI rules (Android 48 dp tap targets, readable type, contrast, Nielsen heuristics).

## Summary

- The structure is right: one app, helper till and owner back office, like Shopify POS + admin
- The look is right: all three references use one black button, grey page, colour only for meaning
- Biggest gaps are trust and states: no bill timeline, no state words, no waiting/offline/error/empty screens, unexplained numbers
- Counter gaps: no "Other amount", cash change not worked out, UPI has no waiting state
- Touch gaps: pills and −/+ are 32 px, below the 48 px minimum for fingers at a busy counter

## Audit

Severity: 1 blocks real use, 2 causes mistakes or distrust, 3 polish.

| # | Screen | Problem | Sev | Reference | Fix |
|---|---|---|---|---|---|
| 1 | Sell | No way to bill an item that is not in the list | 1 | Squarespace custom amount | "Other amount" tile first in the grid |
| 2 | Pay, Cash | Change is not worked out | 1 | Squarespace, Shopify cash | Cash screen: type given, "Return ₹20" huge |
| 3 | UPI | No waiting, timeout or offline state | 1 | Klarna waiting states | "Waiting for ₹280", timer, Mark ₹280 paid, works offline |
| 4 | Whole app | −/+, pills and tab labels too small (32 px, 11 px) | 1 | Android 48 dp rule | 48 px targets, 13 px min text, 12 px tab labels |
| 5 | Bills | No state word on bills | 2 | Klarna top lesson 2 | Paid, Refunded, Udhar due, Held as words |
| 6 | Bill detail | No history of what happened | 2 | Shopify order timeline | Timeline: made, paid, printed, sent, refunded, who and when |
| 7 | Refund | Only a button; no flow | 2 | Shopify refund | Pick lines with −/+, restock, "Refund ₹60" |
| 8 | Refund, discount | Helper can't ask the owner | 2 | Shopify manager approval | Owner PIN on the spot |
| 9 | Today, Taxes | Totals can't be explained | 2 | Klarna top complaint | Tap any total for what makes it up |
| 10 | Today | No top items; ideas list can grow | 2 | Shopify data viz, Squarespace one tip | Top 5 items as bars; one tip at a time, dismissable |
| 11 | Today, first days | Empty screen for a new shop | 2 | Shopify setup guide, Squarespace 0/3 | Setup checklist 0/4 that goes away when done |
| 12 | Bills list | No day groups or day totals | 2 | Klarna ledger | Day headers with day totals |
| 13 | Close shift | Helper and owner see the same | 2 | Shopify cash sessions | Owner sees counted vs expected, with a reason line |
| 14 | Setup | Shop type choice has no visible effect | 2 | Squarespace lesson 1 | Show the ready grid with sample items right after |
| 15 | Login | No resend timer note; no PIN setup; no lost PIN path | 2 | Klarna OTP, Shopify lockouts | "Arrives in about 20 seconds", set PIN, reset by OTP |
| 16 | All | No offline, printer error, wrong code, empty states | 2 | Klarna soft error sheets | Soft sheet, plain title, two ways out |
| 17 | Buttons | Actions don't show the amount | 3 | Shopify "Refund $24.99" | "Charge ₹280", "Refund ₹60", "Mark ₹280 paid" |
| 18 | Today | No end marker | 3 | Shopify "That's it for now" | "That's today" at the bottom |
| 19 | Numbers | Western formats possible | 3 | Polaris number rules | Indian format: ₹1,24,500 and ₹1.2L in charts |
| 20 | Setup and asks | No soft exit | 3 | Squarespace "Not now" | Quiet "Not now" under the black button |
| 21 | Staff | New helpers learn on real bills | 3 | Shopify most-asked review | Practice mode, bills never count |

## Kept on purpose

| Choice | Why, against which reference |
|---|---|
| Pay is one tap per method, no Continue | Klarna uses select + Continue; at a counter one tap is faster (Shopify POS does one tap) |
| Two fixed roles plus 3 switches | Shopify has 20+ permissions; Squarespace and our users want presets |
| No promos, rewards, feeds | Klarna's crowded home is a top complaint |

## Release rules

- Sell, Charge, Paid and Scan never move in an update (Shopify's biggest backlash)
- The bill saves on the phone first; pay never waits for the network
- No upsell or pop-up during a sale

## Plan: round 5 mockups

Each step is a set of screens in [mockups/round-5.html](../mockups/round-5.html). Each screen names the reference it follows.

| Step | Screens | Fixes |
|---|---|---|
| 1 Touch and type | Every screen: 48 px targets, 13 px min text, Indian numbers | 4, 19 |
| 2 Counter | Sell with Other amount, Bill with bigger −/+, Pay, Cash with change, UPI waiting, UPI offline, Done with amount buttons | 1, 2, 3, 17 |
| 3 Setup | Welcome, phone, code with timer, shop type, your shop, ready grid preview, set PIN | 14, 15, 20 |
| 4 Bills | Ledger with day totals and state words, bill detail with timeline, refund flow, owner approval sheet | 5, 6, 7, 8, 12 |
| 5 Owner | Today with checklist, donut, top 5, one tip, "That's today"; total breakdown sheet; Close shift owner view; Taxes with tap-to-explain | 9, 10, 11, 13, 18 |
| 6 States | Offline bar, printer error sheet, wrong code, empty Bills, empty Today, lost PIN, practice mode | 15, 16, 21 |

About 36 screens. Round 4 stays for comparison. After you approve round 5, the build starts with plan step 2 in [plan.md](plan.md) (Sell).
