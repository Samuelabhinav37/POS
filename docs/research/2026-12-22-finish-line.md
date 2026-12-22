# What is left before the first online test

User, 2026-12-22: build the whole thing first, then test it on the Cloudflare account. Nothing goes online before that.

| Step | What | Why in this place |
|---|---|---|
| 1 | Staff and PINs | Every later record says who did it |
| 2 | Customers, coupons, gift cards | New kinds of data, so they exist before everything is shared |
| 3 | More than one till, owner sign-in, online backup | Shares all of the above once, instead of twice |
| 4 | Card payments, Stripe smart reader | Needs the server from step 3; built against Stripe's test mode, which needs a Stripe account |
| 5 | Full check: every flow, every size, security, speed | Then online |

After the first test, not before: marketing emails and texts (need consent rules and a sending service), online ordering, in-store box for days without internet, Play Store.

## Step 1: staff and PINs

What the research says (search summaries, pages not opened in full):
- Square: owner passcode, one shared team passcode, or a personal 4-digit one. The shared one cannot tell who sold what. Asking again after each sale or after a while is a setting. https://squareup.com/help/us/en/article/8357-require-passcodes-at-point-of-sale
- Toast: whoever may not do something gets asked for a manager's code on the spot. https://support.toasttab.com/en/article/Voiding-Items-Payments-and-Checks
- Shopify: refunds and discounts are allowed, denied or need approval; the manager types their own PIN on the same screen, and it is logged. https://help.shopify.com/en/manual/sell-in-person/setup/staff-permissions
- PIN screens: name, four boxes, big number pad, switch person. https://mobbin.com/screens/f2f0a7d0-581a-4305-826d-5e6835eba979

Decided:
- Off until the owner adds a second person with a PIN. A one-person shop never sees any of it.
- Two levels, owner and staff. No table of permissions.
- Staff: sell, take payment, print, bookings, sold out, close the day by counting cash. Not totals.
- Needs the owner's PIN: refunds, discounts, deleting an order that was sent, cash taken out, Today, Menu changes, Settings. The owner types it where it happens and the work goes on; nobody has to switch. Sales, Menu or Settings opened this way close again on leaving, and the till stays with the staff member.
- The till locks after 5 minutes without a touch, or with one tap on the name. The order on screen waits.
- Every sale, refund, discount and close keeps who did it, and who approved it. Today shows sales per person.
- Five wrong tries, then 30 seconds' wait. PINs are kept scrambled, never as typed.
- Forgotten owner PIN: a recovery code shown once when the PIN is made; from step 3 also by email.
- Honest limit: a PIN keeps staff out of screens. Someone who can open the browser's own tools on the till can get past it.
- The people for bookings and the people with PINs become one list.

Built 2026-12-22 (src/people.ts, src/people-view.tsx). Settled while building:
- Staff open the Menu as a plain list to switch items on and off sale; anything else there needs the owner.
- Taking a sent item off an order, undoing a guest's payment or a refund, changing the table layout and adding an item from an unknown barcode need the owner too.
- Staff close the day blind: they type what they count and do not see what should be there. The day report is only printed for an owner.
- Sales per person have refunds taken off whoever made the sale, so they add up to the day's sales.
- In a salon someone can be in the calendar without a PIN.
- Closing the day still saves a backup file on the till, whoever closes it, and that file holds all sales.
- Deleted orders leave no record of who deleted them.

## Step 2: customers, coupons, gift cards

Built 2026-12-22 (src/customers.ts, src/coupons.ts, src/gift-cards.ts and their views). Settled while building:

- Plan for step 3: 2026-12-22-more-tills-and-backup.md
- How often a coupon was used is counted from the orders, so a refund or an undone payment never leaves a wrong count.
- A coupon is checked when typed and again at the first payment. A table that has started paying keeps its price.
- Every change of a card balance goes through one function that also writes a history line; a test adds the lines up.
- Selling a card is not a sale: sales + tips + cards sold = cash + QR + cards used. A test checks this after each case.
- A sold card can be refunded only while nothing on it is spent.
- Paid with two gift cards: a refund goes back on the first one.
- A card works only on the till that sold it until step 3.
- Before real use: an accountant should check the gift card and coupon tax rules.

## Step 5: full check

Done 2026-12-22, on this computer only, against our own server and the pretend Stripe.

Found and fixed:
- One card payment noted by two tills could vanish from both: each removed the copy the other kept. A copy now only goes once the one that stays is confirmed by the server (`cardsOnce` in `src/rows.ts`).
- An item could be missing on the kitchen screen after a joined bill was deleted or taken apart (`tied` and `mendTickets` in `src/rows.ts`).
- Searching past orders took 28 s with two years of sales on a slowed-down computer, and said "Nothing found" meanwhile. Now under 1 s when there is something, 4 s when there is not (`findPaid`).
- No protective headers on the page. They are in `public/_headers` now, and every screen test fails when they block something of ours.
- The size limit of small requests could be avoided by leaving out the length.
- Two tests failed by chance: a card answer that came just before the internet went, and digits of a price inside a random id.

Speed, computer slowed down 6 times, 59,860 sales: open 0.6 to 1.5 s, adding an item and paying under 0.2 s each, 30-day report 0.3 s. Not slowed down, 10,002 orders: 9 s to go online the first time, with the sign-in window open that long; 3 s to come to a new till.

Checked and fine: nothing in what the shop gets has a known hole (npm audit; 10 warnings are in build tools only), no keys in the project, codes and emails have limits, a kitchen screen gets no prices or names, `wrangler deploy --dry-run`.

Not checked: a real reader, printer, scanner, camera, phone, email; real Stripe; Cloudflare itself; screen readers.

Needed to go online: the Cloudflare account, an address for sign-in emails (`MAIL_FROM`, on a domain Cloudflare may send from), and `STRIPE_KEY` as a secret once cards are tried.

## Online

2026-12-22: live at https://pos.samuelabhinav37.workers.dev (Cloudflare Worker `pos`; again with `npm run build && npx wrangler deploy`). Results and the comparison with Toast and Square: 2026-12-22-toast-square-comparison.md. Still missing there: `STRIPE_KEY`.

Sign-in emails: Cloudflare Email Sending is on for samuelabhinav.com, from pos@samuelabhinav.com (records only under cf-bounce; IONOS mail, Resend and DMARC untouched). The account is on the free Workers plan, which only emails addresses verified in the account (error 10208). For shop owners it needs Workers Paid, $5 a month with 3,000 emails, or another sender.
