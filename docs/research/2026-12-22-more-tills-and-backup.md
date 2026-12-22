# More than one till, owner sign-in, online backup

Step 3 of the finish line. A plan only: nothing is built. Same server as the kitchen screen, running on this computer until everything is ready to go online.

## What the research says

From search summaries and Cloudflare's documentation; the help pages were not opened in full.

- Toast, plain offline mode: tills cannot see each other's orders. Staff are told to pick one device and stay on it. Each till uses its own range of check numbers. https://doc.toasttab.com/doc/platformguide/platformOfflineMode.html
- Toast, local sync: one device on the shop's network passes orders on without internet. https://doc.toasttab.com/doc/platformguide/platformOfflineModeLocalSync.html
- Loyverse: open tickets show on every device of the shop; offline they still work, but are not shared. https://help.loyverse.com/help/offline-work-of-pos
- Gift cards cannot be used offline at Square, Toast or Shopify. Shopify also stops discount codes offline. https://squareup.com/help/us/en/article/7777-process-card-payments-with-offline-mode https://help.shopify.com/en/manual/sell-in-person/shopify-pos/selling-offline/offline-payments
- Square: cash drawer reports belong to one device each (community answers). https://community.squareup.com/t5/Questions-How-To/Shared-Cash-Drawers/td-p/280735
- What Toast or Square do when two tills changed the same order while offline: not found. The rule below is ours.
- Cloudflare: 10 GB for each shop, and a shop's data can be put back to any moment of the last 30 days. https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/
- Email to any address needs the paid plan: $5 a month for the account, 3,000 emails included, then $0.35 per 1,000. Needs a domain on Cloudflare. Still marked beta. https://developers.cloudflare.com/email-service/platform/pricing/
- Email codes: short life, few tries, one use. A vendor article says the strictest standards do not accept email as proof; not checked at the source. https://auth0.com/docs/authenticate/passwordless/best-practices

## Decided

Sign-in
- Optional. A shop that never signs in keeps working as today, on one till, with nothing leaving it.
- The owner types an email and gets a 6-digit code: 10 minutes, five tries, one use. No password.
- Staff never sign in; they keep their PINs. A new till joins with a code from the first one, like the kitchen screen.
- Signing in says plainly what goes online: sales, menu, customers, and staff names.
- The email also resets a forgotten owner PIN. Delete everything online is in the same place.
- Until the app is online, the code shows up in the server's own window on this computer. No email is sent.
- Limit: whoever can read the owner's email can get in. Passkeys later.

Numbers
- The first till keeps 1, 2, 3. The second counts B1, B2, the third C1, C2, for order and receipt numbers. They cannot clash, even offline.

What is shared, and who wins
- Finished things (sales, refunds, cash moves, closed days): only ever added. Nothing to clash.
- Menu, customers, bookings, settings: the last change of each one wins.
- Stock: tills send "2 sold", never "8 left", so two tills selling at once add up.
- Open orders: open on one till at a time. Others see whose it is and can take it over.
- Changed on two tills while offline: neither version is dropped. The second becomes an order of its own, marked, for staff to sort out. A payment is never lost.
- The cash drawer and closing the day belong to each till. Today shows the whole shop, or one till.
- Printer and look belong to each device.

Offline
- Selling, cash and QR always work. The till says when others cannot see its orders.
- In a shop with two or more tills, gift cards and coupons with a limit need internet, because only the server knows what is left. With one till they keep working offline.

Backup
- Online backup is the same shared data, always up to date, not a separate file. The file download stays.
- A lost or broken till: sign in on a new device, and the shop is back.

## Order of building

1. Mockup round 24: sign in, online backup, add a till, order open elsewhere, changed on two tills, restore on a new device
2. Sign-in and online copy for one till, and restore on a new device
3. Second till: menu, customers, settings, finished sales, numbers, drawers
4. Open orders and tables, stock, gift cards, coupons
5. A test that lets three tills sell, lose internet and come back in random order, many times: every till must end the same, and no cent may be missing

## Not in this step

- Tills finding each other without internet (needs a box or an app in the shop)
- More than one location
- A separate website for the owner's reports; signing in on any device shows Today

## Built so far

Sign-in, online copy, restore (part 2 of the order above).

- Every change of a record is noted in the `outbox` table in the same step as the record itself (`src/outbox.ts`), then sent and ticked off by `src/rows.ts`. The server keeps the newest version of each record (`worker/room.ts`, table `data`).
- Settings travel one by one; printer and paper never leave the device.
- Going online later: set `MAIL_FROM` to an address on a domain allowed to send with Cloudflare Email Service. `SHOW_CODES` must stay unset there: it puts the code in the answer, which is only right on our own computer.
- The email itself is not stored on the server, only a scrambled form. It can still be guessed by someone who has the database and a list of emails.
- Sales on a replaced till that were not sent yet stay on it. They go up when the owner signs in on it again; their receipt numbers can then exist twice.
- Deleted online data can still be brought back by Cloudflare's own 30-day history until that runs out.
- Anyone can make the server send up to five emails an hour to an address, which also blocks that owner's sign-in for the rest of the hour. Selling is not affected.

## Built: several tills

- Every till has a letter, its own order and receipt numbers (B12), its own drawer and its own close of the day.
- An order is on one screen at a time; another till can take it over. Items added and not saved become an order of their own.
- Changed on two tills while one was offline: nothing is dropped, and the staff put it together or keep two orders. Paid on both: both payments stay.
- Gift cards are held on the server before they are spent. Coupons with a limit need internet.
- `src/tills.test.ts` plays three tills at random. The same `SEED` gives the same round; `ROUNDS` says how many.

Known limits
- A till that was replaced while it still had unsent sales can lead to a receipt number used twice.
- Paid in parts on two offline tills for more than the bill: an open order is left with a payment on it, to be undone in Split.
- Paid here, changed there and then paid there too, all before this till has sent anything: the added items can stay behind on an open order as well.
- A 6-digit till code opens the whole shop for ten minutes, once. Make it longer, or ask on the first till, before there are many shops.
- Two offline tills can book the same time in the calendar.
