# Card payments: research and plan

Checked 2026-12-22. Decided on 2026-12-20: Stripe smart readers, run by our server.

## What Stripe says
- Our server tells the reader what to charge; the till only waits for the result. Works from any browser. No card payments without internet this way. [Collect card payments](https://docs.stripe.com/terminal/payments/collect-card-payment)
- One payment object per sale, used again after a decline. That is Stripe's own guard against charging twice.
- A payment cannot be cancelled while the card is being checked; the reader answers "busy" and we wait.
- The result comes by webhook, or by asking for the reader and the payment. Stripe supports both.
- Each shop has its own Stripe account under our platform. With direct charges the shop pays Stripe's fees, refunds and chargebacks. [Terminal with Connect](https://docs.stripe.com/terminal/features/connect)
- When Stripe handles pricing for the shops there is no fee for the platform. When we set the prices: $2 per active account a month and 0.25% + 25¢ per payout. [Connect pricing](https://stripe.com/connect/pricing)
- 2.7% + 5¢ per US card payment, +1.5% for international cards. [Terminal](https://stripe.com/terminal)
- S700 and S710 are $299 there, but Stripe's S700 page was also seen at $349. Check before buying. WisePOS E: no US price found on Stripe's pages.
- The reader can ask for the tip; it can be skipped per payment. [Tips on the reader](https://docs.stripe.com/terminal/features/collecting-tips/on-reader)
- US card refunds are made from the server, without the card. [Refunds](https://docs.stripe.com/terminal/features/refunds)
- A pretend reader and test cards exist in a sandbox. [Testing](https://docs.stripe.com/terminal/references/testing)

## What others do
- Square: a checkout that timed out can still turn out paid, and a cancel is only a request. Ask for the final state before charging again. [Square forum](https://developer.squareup.com/forums/t/terminal-api-when-is-a-canceled-handheld-or-terminal-checkout-safe-to-retry/28575)
- Mobbin has no useful screens of a till waiting for a reader; the look follows our own approved screens.
- Shopify POS and Toast: nothing found on what staff see here.

## Plan
1. Connect: Settings, Payments, "Take cards" opens Stripe's own sign-up page. Stripe keeps the bank and identity details; we keep only the account id.
2. Reader: type the code shown on the reader. Each till remembers its reader.
3. Pay: Card on the pay screen, amount goes to the reader, till shows waiting, then paid. Works for split bills and next to gift cards.
4. Tip on the reader, so the customer picks it. Cash and QR keep the tip buttons on the till.
5. Trouble: declined (try again or pay another way), reader off, no internet, cancel. When the result is unknown the till says it is checking and does not offer to charge again until Stripe has answered. A till that was closed half way picks the payment up again.
6. Refunds go back to the card. Today, closing and the CSV show cards apart from cash.
7. Test with a pretend Stripe in our own tests, then Stripe's pretend reader, then a real reader.

Left out: tap to pay on the phone itself, cards without internet, typing card numbers, tabs with a card held, our own cut of each payment.
