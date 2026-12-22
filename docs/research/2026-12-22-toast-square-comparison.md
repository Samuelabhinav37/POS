# Our POS next to Toast and Square

Written 2026-12-22, the day it first went online (https://pos.samuelabhinav37.workers.dev).
Ours was tried live. Toast and Square were not tried: their side comes from their own pages and one review.

## How ours did online
| Test | Result |
|---|---|
| Our own screen tests on the live address, computer and phone | 74 passed, 0 failed, 4 skipped by design |
| First open | 0.7 s; 1.9 s on slow 4G with a slow phone |
| Restart and sell without internet | Works |
| Payment to kitchen screen | about 0.1 s, the first one 0.5 s |
| Requests to the server | 450 of 450 right. In the first minute after going online 3 of about 25 got a Cloudflare error (1042, 1101); not seen since, cause not proven |
| Sign-in email | Off until there is a sender address, so no online backup, second till or cards online yet |

## Side by side
| | Ours | Square | Toast |
|---|---|---|---|
| Per month | nothing set yet | $0, $49 or $149 a location | from $0 or $69, more by quote |
| Card in person | Stripe: 2.7% + 5¢, pretend Stripe only so far | 2.6%, 2.5% or 2.4% + 15¢ | 2.49% + 15¢, or 3.09% + 15¢ with no money up front |
| Contract | none | none | two to three years |
| Devices | any with a browser | iPad, phone or their own | their own only |
| Kitchen screen | included | $30 or $20 a device, not in Free | own product, price not published |
| Cards without internet | no | yes, up to 24 h | yes, swiped only |
| Kitchen screen without internet | no, tickets wait until it is back | not checked | yes, over the shop's own network |
| Gift cards without internet | on a single till | no | no |
| Orders shared between tills without internet | no, put together afterwards | not checked | no, each device keeps its own |
| Online ordering | no | in every plan | paid extra |
| Loyalty, marketing, payroll, time clock | no | yes, partly paid | yes, partly paid |
| Courses at a table | no | Premium | yes |
| Several shops under one owner | no | yes | yes |
| Help | none | phone hours by plan, 24/7 in Premium | 24/7 |
| Proven | no shop yet | many | many |

Example, 2,000 card sales of $15 a month ($30,000), software and card fees, no devices:
- Ours at Stripe's price: $910, before anything we would charge
- Square Free $1,080; Square Plus with one kitchen screen $1,129
- Toast $69 plan at 2.49% + 15¢: $1,116; Starter Kit at 3.09% + 15¢: $1,227

## What this says
- Ahead: price on small sales, any device, no contract, kitchen screen included.
- Behind where it hurts: cards without internet, online ordering, somebody to call.
- Next, in this order: emails for sign-in, Stripe's practice reader, one real shop on a quiet day. Then cards without internet, then online ordering.

## Sources
- https://squareup.com/us/en/point-of-sale/restaurants/pricing
- https://squareup.com/help/us/en/article/7777-process-card-payments-with-offline-mode
- https://pos.toasttab.com/pricing
- https://doc.toasttab.com/doc/platformguide/platformOfflineMode.html
- https://doc.toasttab.com/doc/platformguide/platformOfflineModeLocalSync.html
- https://www.nerdwallet.com/business/software/learn/toast-vs-square (contract, own hardware)
- https://www.nerdwallet.com/business/software/reviews/toast-pos (Toast's card prices)
- https://stripe.com/terminal
