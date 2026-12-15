# Klarna reference study for POS

Date: 2026-12-15. Platform studied: Klarna iOS app (Mobbin captures, 2023 to 2026 versions), Klarna brand and help pages, App Store, Trustpilot and Reddit.

## Summary

1. Klarna makes money feel calm with one pattern used everywhere: a small grey label, one huge number, one short line that says what it means ("Total you owe / $0.00 / Sit back and relax, nothing to pay").
2. Every money item has a visible state (In progress, Paid yesterday, Return in progress) and long jobs get a vertical timeline with done, now and next steps.
3. Sign up is phone number, 6-digit code, then a 6-digit app PIN; each screen has one field and one black button, and the code screen tells you how long to wait.
4. Users praise the clear layout and the reminders; they complain about limits that change without a reason, refunds that stay "paused", and a home screen crowded with shopping promos.
5. For POS: copy the label/number/meaning stack, state chips, the return timeline, sheet-based choices and the "That doesn't look right" error style; leave out the shopping feed, promos, upsell banners and gamified rewards.

## Sources

### Mobbin flows (iOS, app_name Klarna)

| Flow | Screens | Link |
|---|---|---|
| Onboarding (splash, story, value list, phone, code, PIN) | 15 | https://mobbin.com/flows/f54dd9a7-f004-424b-a866-9f9e99620ee2 |
| Onboarding (short) | 5 | https://mobbin.com/flows/ece82567-bc12-4466-8b01-35cf7132c1a0 |
| Onboarding (UK, email code, PIN repeat) | 13 | https://mobbin.com/flows/db0651f0-9728-4e35-88a8-3a6be289329d |
| Creating an account | 15 | https://mobbin.com/flows/21001ba9-0cb7-4eb2-9f4f-83b030d02029 |
| Logging in (PIN "Welcome back") | 7 | https://mobbin.com/flows/449bb065-4057-4c18-a180-56be23c7009f |
| Logging in (signed-out More tab) | 9 | https://mobbin.com/flows/706c2d46-e012-450e-90fb-f69d7e07628a |
| Logging in (code then home) | 5 | https://mobbin.com/flows/4f38848d-919f-41db-a1b4-ee33ddf727d7 |
| Payments tab (Total you owe, In progress) | 4 | https://mobbin.com/flows/cb8b6681-068a-4724-8637-2f55c1b2fc88 |
| Payments tab ($0.00, Completed list) | 4 | https://mobbin.com/flows/5e1df571-6dbe-4cf4-b0d9-d2f886a3b4f8 |
| All purchases (search, filters, More sheet) | 3 | https://mobbin.com/flows/040bab61-7257-4419-9597-9e90c8673b80 |
| Purchase detail (receipt) | 3 | https://mobbin.com/flows/396ca290-9b96-4dad-98cd-000f5c214d71 |
| Order details (in progress, support links) | 3 | https://mobbin.com/flows/d4271d64-23eb-4017-81ee-ab026d9e139b |
| Activating a purchase plan (amount, plan, terms, ready) | 14 | https://mobbin.com/flows/9e64ccd4-a7e1-473f-b973-2b1499632372 |
| Payment calculator (pie per installment) | 3 | https://mobbin.com/flows/e9084420-c5f9-4567-aaf8-a448802af449 |
| How to pay in store | 4 | https://mobbin.com/flows/199c602f-909d-4609-a3c0-fd9e8ed124f1 |
| Scan Klarna QR code | 4 | https://mobbin.com/flows/d465f7a3-78f3-43dd-b324-7637ae50e527 |
| Purchasing a product (checkout, Choose how to pay, Confirm and pay) | 23 | https://mobbin.com/flows/11775ff3-1ecd-4565-85b5-c719b1e373d0 |
| Purchasing an item (Expedia, pay in full) | 10 | https://mobbin.com/flows/04cfd525-bc02-4a0d-9488-e01287e80f4a |
| Adding a payment method | 7 | https://mobbin.com/flows/43425eb4-f399-41a5-888f-0cbdf4a7d7be |
| Return and refunds (timeline) | 4 | https://mobbin.com/flows/54db0f61-950c-455e-988c-94b7c4c54284 |
| Returns and refunds (tabs In progress / Completed) | 7 | https://mobbin.com/flows/1cd544d5-82d8-4c02-af72-737d0655e564 |
| Refunds and returns (empty) | 2 | https://mobbin.com/flows/58f57d5b-bb96-48a1-be70-2e4fb1b2a539 |
| Insights (empty) | 2 | https://mobbin.com/flows/7279086a-7810-466e-a9de-701dac8cca65 |
| Insights (bar chart, categories) | 3 | https://mobbin.com/flows/16d2e3c5-975c-494a-8ca0-1494b1761764 |
| Notifications (empty, list, Mark all as read) | 4 | https://mobbin.com/flows/731d68dc-feb0-4442-a508-a9207eb8a3f2 |
| Notifications (customize tooltip) | 3 | https://mobbin.com/flows/49d23d61-b5eb-4e80-b4fb-04b428fadf5c |
| Communication preferences | 4 | https://mobbin.com/flows/ccc1592b-d7ec-4620-87e6-0c841fd67f42 |
| Connecting to email (auto-tracking) | 6 | https://mobbin.com/flows/6c9e0db6-0b37-4a38-a52d-a6ab0ee87683 |
| Join a mobile plan (More tab, profile) | 4 | https://mobbin.com/flows/219fb6a4-85ef-43c6-bbf2-37bc2a045f90 |

### Mobbin screens

| Screen | Link |
|---|---|
| Error sheet "That doesn't look right" (QR scan) | https://mobbin.com/screens/ed6691e4-8930-4cb1-b65c-f114c3f5cbcd |
| Inline field error "Card number does not match the expected format" | https://mobbin.com/screens/591b9aa8-fb19-42fc-8280-4afda221ee2f |
| Wait screen "Preparing the best plans... Please don't close this window" | https://mobbin.com/screens/71e01e95-a936-4fcf-bab4-459f2c4a7585 |
| Wait screen "Activating your new card and balance..." | https://mobbin.com/screens/10e2cc70-8a88-4a73-967d-6ac3c68eee5e |
| Success "Your Klarna balance is open..." | https://mobbin.com/screens/6d6e893d-c384-4fc1-a70b-feb6153dd318 |
| Confirm sheet "Purchase power is hidden" | https://mobbin.com/screens/c67aa7d6-387f-4480-98c9-470c4e61ca7a |
| Choose how to pay $0.53 | https://mobbin.com/screens/e51e460d-97d0-4a65-bd31-49a2dabc853b |
| Purchase detail top (logo, amount, Paid yesterday) | https://mobbin.com/screens/e08e62e4-09e0-49dc-b3e9-431d951c60f6 |
| Purchase detail bottom (subtotal, deal, total, reference) | https://mobbin.com/screens/e2cd9aa5-1feb-4304-80d1-7d5ab08ba94d |
| Purchase "More" sheet | https://mobbin.com/screens/efe449b8-32b2-4aea-aa0e-1cf3aaf0c9fe |
| Search results in purchases | https://mobbin.com/screens/d7d9db43-11c7-40aa-901b-c917319c98f5 |
| Search list "Choose card" | https://mobbin.com/screens/fc88f53a-fd85-4f5c-b599-d35e6672ead3 |
| Camera permission pre-ask | https://mobbin.com/screens/e79dc9e0-830c-460d-bd79-1e1fc419ab4c |
| Payment methods (preferred + others) | https://mobbin.com/screens/cd5dc1f3-491c-4901-baee-08bd0457b78f |
| Payment methods empty "Recommended / Add bank or card" | https://mobbin.com/screens/994af88a-2d4f-44d7-8439-b7d2cf5b2dee |
| Add payment method sheet (2 rows) | https://mobbin.com/screens/22b59300-13fd-4f46-947a-a14057889283 |
| Wallet with Offers feed | https://mobbin.com/screens/a4ea415d-da42-4950-9a1d-8eb3eb78dfa6 |
| AI shopping chat | https://mobbin.com/screens/f1d397ba-2ef4-4da5-994b-a2575c134d16 |

### Klarna material

| Source | What it gave |
|---|---|
| https://brand.klarna.com/how-we-speak | Voice: "Straight up... when we can say it in fewer words, we do". Word swaps: Money not funds, Use not utilize, Help not assist, Start not initiate. Not gloomy, not arrogant |
| https://www.bendaviesromano.com/klarna-voice-tone | Klarna content lead case study: tone spectrum from playful to reassuring, each tone has a "doesn't feel like" |
| https://brand.klarna.com/motion | Motion guideline exists; motion should clarify the message |
| https://www.klarna.com/us/help/delivery-and-returns/what-happens-when-i-report-a-return/ | Reporting a return pauses the bill at once; email plus app always show the up-to-date plan |
| https://www.klarna.com/us/buyer-protection/ | Return with tracking pauses payment for 21 days |
| https://www.klarna.com/us/help/refunds/how-long-do-refunds-take/ | Refund goes to balance or original method; app notification plus email; "still not here after 14 days? tell us" |
| https://www.klarna.com/us/klarna-app/ | Own marketing: "manage payments, track orders, get reminders, and find help if something's off"; 2.6m App Store ratings |

### Sentiment sources

| Source | Signal |
|---|---|
| https://www.trustpilot.com/review/klarna.com | 4.5 from about 648k reviews. AI summary: app "very easy to navigate"; complaints about limits that drop or decline without warning and rigid repayment rules |
| https://apps.apple.com/us/app/1115120118 (most helpful and most critical, read via App Store API) | Praise: clear schedule, reminders. Complaints: purchase power changing daily with no reason, declines after "approved", app "overwhelming and confusing with the amount of info and sales", support ping-pong on refunds |
| https://apps.apple.com/gb/app/1115120118?see-all=reviews | "Your payment schedule is clear and easy to remember through the apps reminders" |
| https://play.google.com/store/apps/details?id=com.myklarnamobile | 4.8 stars, 2.19M reviews; pitches Face ID and "bank-grade security" up front |
| https://www.reddit.com/r/klarna/comments/1ozwnon/klarna_payment_still_paused_after_three_months/ | Return reported, payment "paused" for months: a state with no end date erodes trust |
| https://www.reddit.com/r/klarna/ | Unexplained "order canceled, refunding" notifications; failed payment treated like a late one |

## Flow map

### 1. First open and sign up
1. Splash with logo only ([flow](https://mobbin.com/flows/f54dd9a7-f004-424b-a866-9f9e99620ee2)).
2. One story card "Meet your new Klarna app..." with a progress bar and X to skip.
3. Welcome: headline "Manage your payments and track deliveries", country picker, black "Create account", white "Sign in" ([flow](https://mobbin.com/flows/db0651f0-9728-4e35-88a8-3a6be289329d)).
4. Value list: three icon rows ("Your data stays private and secure", "You can control your privacy settings anytime"), one consent tick, "Continue".
5. Phone number, one field, "Continue", small legal lines under the button ([flow](https://mobbin.com/flows/ece82567-bc12-4466-8b01-35cf7132c1a0)).
6. "Enter the 6-digit code", shows the number with "Change", green box "Code sent to phone. You should get a text within 20 seconds", "Resend code in 00:29".
7. Create a 6-digit Klarna code, then "Repeat your Klarna code / To make sure it's correct".
8. "Choose how to get started": two radio cards with a fact pill each, "Continue" plus "Skip for now" ([flow](https://mobbin.com/flows/9e64ccd4-a7e1-473f-b973-2b1499632372)).
9. Success: pink circle tick, "Your Klarna balance is open..." ([screen](https://mobbin.com/screens/6d6e893d-c384-4fc1-a70b-feb6153dd318)).

### 2. Log in again
1. "Welcome back", lock icon, 6 dots, number pad, "Forgot?" bottom left, "Try another way" link ([flow](https://mobbin.com/flows/449bb065-4057-4c18-a180-56be23c7009f)).
2. Fallback: "Sign in / Phone number or email / Continue", then the 6-digit code screen ([flow](https://mobbin.com/flows/4f38848d-919f-41db-a1b4-ee33ddf727d7)).
3. Signed-out More tab shows one card "Log in to access the full Klarna experience" ([flow](https://mobbin.com/flows/706c2d46-e012-450e-90fb-f69d7e07628a)).

### 3. Payments home (money summary)
1. Label "Total you owe", huge "$43.69", grey line "All upcoming payments are scheduled" ([flow](https://mobbin.com/flows/cb8b6681-068a-4724-8637-2f55c1b2fc88)).
2. Zero state: "$0.00 / Sit back and relax, nothing to pay", black "Make a payment" ([flow](https://mobbin.com/flows/5e1df571-6dbe-4cf4-b0d9-d2f886a3b4f8)).
3. Row of shortcut cards, each with its own live status: "All purchases / Latest · Today", "Returns & refunds / None in progress", "Insights / $44 spent this month", "Deliveries / None in progress".
4. Grouped list: "In progress $43.69" then "Completed / Paid in June · $10.52", rows with green "Paid Jun 17".

### 4. Purchase list, search, detail (receipt)
1. "All purchases": search field, pill filters (Date, Source), day header with day total "Yesterday · $10.52" ([flow](https://mobbin.com/flows/040bab61-7257-4419-9597-9e90c8673b80)).
2. Row: logo, merchant, "10:02 AM · Pay by card", amount right.
3. Search: type, results keep the day header ([screen](https://mobbin.com/screens/d7d9db43-11c7-40aa-901b-c917319c98f5)).
4. Detail: logo, name, huge amount, "Jun 17, 10:02 AM · Pay by card", then cards: status "Paid yesterday", payment method, category (editable), line items, order reference with copy icon, Subtotal, deal, "Your total" ([flow](https://mobbin.com/flows/396ca290-9b96-4dad-98cd-000f5c214d71)).
5. In-progress detail: "In progress" plus a tinted note "It can take up to 7-8 business days before we receive your payment and update the payment status" ([flow](https://mobbin.com/flows/d4271d64-23eb-4017-81ee-ab026d9e139b)).
6. Bottom of detail: "Support" list: Report return, Report a problem.
7. "..." opens a More sheet with 2 rows ([screen](https://mobbin.com/screens/efe449b8-32b2-4aea-aa0e-1cf3aaf0c9fe)).

### 5. Choose how to pay and confirm
1. Sheet "Choose how to pay $0.53" with "$8 off deal applied" chip ([screen](https://mobbin.com/screens/e51e460d-97d0-4a65-bd31-49a2dabc853b)).
2. Selected card with black border and tick: "Pay in full / $0.53 today / Secure payment in seconds", card logos.
3. Divider "Approved pay later options", second card unselected.
4. "Continue", then "Confirm and pay": rows for account, store, deal, "Pay in full $0.53 today · Change", card; one black "Pay with Klarna" ([flow](https://mobbin.com/flows/04cfd525-bc02-4a0d-9488-e01287e80f4a)).
5. Shield tick animation, then store's thank-you page.

### 6. Plan a purchase (amount entry)
1. "How much would you like to spend?" with a large centered "$35", quick chips "+10% +15% +20% +25%", number pad ([flow](https://mobbin.com/flows/9e64ccd4-a7e1-473f-b973-2b1499632372)).
2. "Select the best plan for you": one card, "$8.75 every 2 weeks", "0% interest" chip, "Total $35.00".
3. Terms page with plain table rows, "Activate your plan".
4. "Preparing the best plans... Please don't close this window" with a moving illustration ([screen](https://mobbin.com/screens/71e01e95-a936-4fcf-bab4-459f2c4a7585)).
5. "You're ready to pay / Pay in 4 · Up to $35", primary button plus "Mark plan as used".
6. Payment calculator shows each installment as a small pie that fills up: Today, In 2 weeks, In 4 weeks, In 6 weeks ([flow](https://mobbin.com/flows/e9084420-c5f9-4567-aaf8-a448802af449)).

### 7. Pay in store with QR
1. Wallet: "Pay in-store" row ([flow](https://mobbin.com/flows/d465f7a3-78f3-43dd-b324-7637ae50e527)).
2. "How it works": three dotted steps "Ask to pay with Klarna / Point your camera at the QR code / Confirm order and pay", photo of the terminal, "Got it".
3. Full black camera, four corner brackets, "Point at Klarna QR code", torch icon.
4. Wrong code: sheet "That doesn't look right / Check that it's a Klarna QR code and try again. Or go back and choose your store from the list", "Try again" plus "Choose store" ([screen](https://mobbin.com/screens/ed6691e4-8930-4cb1-b65c-f114c3f5cbcd)).

### 8. Returns and refunds
1. Payments shortcut "Returns & refunds / None in progress" ([flow](https://mobbin.com/flows/54db0f61-950c-455e-988c-94b7c4c54284)).
2. List with "Report return" row and "In progress" group; row status in amber "Return in progress".
3. Return detail: title is the next deadline "Return your goods by Oct 25", vertical timeline: done "Return reported Oct 18", current "Return your goods by Oct 25" with two buttons, future greyed "Waiting for FARFETCH to confirm / Usually takes a few days", "Klarna updates your payment plan, any excess amount will be automatically refunded".
4. Story card shows the push you will get: "Your return has been registered" ([flow](https://mobbin.com/flows/1cd544d5-82d8-4c02-af72-737d0655e564)).
5. Tabs "In progress 1 / Completed".
6. Empty: icon, "None in progress / Can't find your refund? Request refund and let's get it sorted", "Report return" plus "Report problem" ([flow](https://mobbin.com/flows/58f57d5b-bb96-48a1-be70-2e4fb1b2a539)).

### 9. Insights
1. Empty: "Spent so far $0.00", ghost grey bars, card "No transactions found / Get a monthly overview of your deposits and refunds" ([flow](https://mobbin.com/flows/7279086a-7810-466e-a9de-701dac8cca65)).
2. Filled: "Spent in October $43.69", "Set budget" link, 6 month bars with the current month in the brand pink and others grey, value above each bar ([flow](https://mobbin.com/flows/16d2e3c5-975c-494a-8ca0-1494b1761764)).
3. Toggle pills "Categories / Transactions"; category row "Clothing 100% $43.69" expands to sub rows and "View transactions".

### 10. Notifications and updates
1. Bell top right with a count badge.
2. List grouped "Today / Most recent / Previously"; each card: logo, bold title with time, one sentence, unread dot ([flow](https://mobbin.com/flows/731d68dc-feb0-4442-a508-a9207eb8a3f2)).
3. Example of a money update: "$43.69 order at FARFETCH · 11:24 AM / When FARFETCH processes your order, your payment will be charged."
4. One black "Mark all as read" at the bottom.
5. Empty: mailbox icon, "No notifications yet / Your notifications will appear here once you've received them", "Missing notifications? Go to historical notifications" ([flow](https://mobbin.com/flows/49d23d61-b5eb-4e80-b4fb-04b428fadf5c)).
6. Gear opens Communication preferences: money alerts (Payment due, Purchase complete, Delivery updates) are separate from "Deals and offers" ([flow](https://mobbin.com/flows/ccc1592b-d7ec-4620-87e6-0c841fd67f42)).

### 11. Profile and settings
1. More tab: avatar letter, name, "Manage account", tiles (Insights, Saved), then Help list ([flow](https://mobbin.com/flows/219fb6a4-85ef-43c6-bbf2-37bc2a045f90)).
2. Settings in noun groups: "How you pay" (Payment methods, Autopay), "Control center" (Account info, Security and privacy, Language, Communication preferences).
3. Payment methods: preferred card on top with "Preferred card", divider "Other payment methods", "Add payment method" link ([screen](https://mobbin.com/screens/cd5dc1f3-491c-4901-baee-08bd0457b78f)).
4. Add opens a 2-row sheet, then a card form sheet with one "Continue" ([flow](https://mobbin.com/flows/43425eb4-f399-41a5-888f-0cbdf4a7d7be)).

## Patterns

| Pattern | Where in Klarna | Why it works | How users feel | How POS could use it | Risk for our users |
|---|---|---|---|---|---|
| Label, big number, meaning line | Payments: "Total you owe / $43.69 / All upcoming payments are scheduled" | Eye lands on one number; the grey line answers "is this OK?" | Calm, in control ("Sit back and relax") | Today: "Sales today / ₹23,640 / 3 more than yesterday" style meaning line, no second number | Meaning line can turn chatty; keep to one fact |
| Zero state that reassures | "$0.00 / Sit back and relax, nothing to pay" | Empty is a good outcome, not a blank | Relief | Bills before first sale: "No bills yet" plus one "Sell" button | A joke tone feels odd when sales are zero for a bad reason |
| Shortcut cards with live status | "Returns & refunds / None in progress" | You know without opening | Nothing hidden | Admin home cards: "Refunds / None today", "Taxes / GSTR-1 ready" | Too many cards becomes a dashboard wall; max 3 |
| Status word on every row | "Paid Jun 17" green, "In progress" grey, "Return in progress" amber | State is text, color only backs it | Trust; no guessing | Bill rows: Paid UPI, Paid cash, Refunded, Waiting | Color-only states fail outdoors in sun; always keep the word |
| Day headers with day totals | "Yesterday · $10.52" | List doubles as a ledger | Easy to check | Bills grouped by day with the day total on the header | Header totals must match Today exactly or trust breaks |
| Receipt-style detail | Purchase detail: amount, time, method, items, reference with copy, total | Same order every time | Feels like a real receipt | Bill detail: same order as the printed bill, with Reprint and WhatsApp | Long scroll on small phones; put actions at top |
| Support links at bottom of detail | "Report return / Report a problem" | Help sits where the problem is | Not abandoned | Bill detail bottom: "Refund", "Fix a mistake" (admin only) | Helpers must not see refund; role gate |
| Timeline for long jobs | Return: done, now, next steps with "Usually takes a few days" | Shows what is waiting and on whom | Patience, less support contact | Refund to customer, GST filing month, UPI not yet confirmed | Steps without dates feel stuck (Reddit "paused for months") |
| Title is the next deadline | "Return your goods by Oct 25" | Action and date in one line | Clear | Taxes: "File GSTR-1 by 11 Dec" as title | Dates must be correct per state; legal risk |
| Sheet for one choice | "Choose how to pay", "Add payment method", "More" | Keeps context behind, X to close | Light, fast | Pay sheet: UPI, Cash, Split as cards; selected gets black border and tick | Sheets over keyboards on cheap Android phones can clip |
| Selected card with border plus tick | Choose how to pay, Choose how to get started | Clear choice without color | Confident | Shop type, pay method | None |
| Fact pill inside a card | "Current balance $0.00", "0% interest", "3 min setup" | One fact, scannable | Informed | "No fee" on UPI, "GST 5%" on item | Pills everywhere become noise |
| Amount pad with quick chips | "$35" plus "+10% +15%..." | Common values in one tap | Fast | Custom price, cash received with ₹100, ₹200, ₹500 chips | Chips must match local notes |
| Pie that fills per part | Payment calculator: Today, 2 weeks, 4 weeks | Progress you can see at a glance | Understandable without math | Split pay: UPI part and cash part as two small pies; month GST paid | Pies with many slices are hard; max 2 to 3 |
| Bars with current period highlighted | Insights: 6 months grey, this month pink, value above | One color tells "now" | Easy | Today/Week bars: today black, past grey | Admin only; helpers do not need it |
| Wait screen that says what is happening | "Preparing the best plans... Please don't close this window" | Names the job and the one rule | Less panic | Waiting for UPI: "Waiting for payment... keep this screen open" | Never pretend success; show timeout and Retry |
| Error as a sheet with two ways out | "That doesn't look right" + "Try again" + "Choose store" | Blames nothing, gives a path | Not stuck | Unknown barcode: "Not in your items" + "Scan again" + "Type price" | Keep copy free of tech words |
| Inline field error | "Card number does not match the expected format" | Error sits next to the field | Fixable | GSTIN and UPI ID checks while typing | Do not block the sale on optional fields |
| Code screen tells you the wait | "You should get a text within 20 seconds", "Resend code in 00:29" | Sets expectation | Patient, not anxious | OTP screen: show number + Change + timer | SMS delays in India are longer; allow 30 to 60 s |
| PIN for return visits | "Welcome back", 6 dots, number pad, "Forgot?" | Fast, no SMS each time | Safe and quick | Helper PIN and admin PIN on shared phone | Shared phones; PIN must be per person |
| Pre-ask before system permission | "To search by image, Klarna needs to access your camera" + "Allow camera access" ([screen](https://mobbin.com/screens/e79dc9e0-830c-460d-bd79-1e1fc419ab4c)) | Explains before the OS box | Fewer denials | Camera for barcode, Bluetooth for printer | One line only |
| Money alerts separate from offers | Communication preferences | User keeps the useful pushes | Respected | Only operational alerts (shift closed, stock low, filing due) | Do not add marketing pushes at all |
| Preferred method first | Payment methods "Preferred card" | Default is obvious | Simple | Default pay method per shop type (UPI for kirana) | Wrong default for cafes with mostly cash |

## How Klarna keeps users updated

| Mechanism | Example (exact copy) | States used | Lesson for POS |
|---|---|---|---|
| Status word under the amount | "In progress", "Paid yesterday", "Paid Jun 17" | In progress, Paid, Completed | Every bill shows one state word: Paid, Waiting, Refunded |
| Explainer note on pending items | "It can take up to 7-8 business days before we receive your payment and update the payment status" | Pending | If UPI is not confirmed, say what happens next and how long |
| Summary line on the total | "All upcoming payments are scheduled" | Overall health | Today: one line that says if cash and sales agree |
| Card status on shortcuts | "None in progress", "Latest · Today" | Empty, latest | Admin cards show status without opening |
| Timeline with done/now/next | Return: "Return reported Oct 18" done, "Return your goods by Oct 25" now, "Waiting for FARFETCH to confirm" next | Done, current, future | Refund and tax filing flows |
| Push notification copy | "Your return has been registered" | Event confirmations | Short push: "Shift closed by Ravi" not a paragraph |
| In-app inbox | "Today / Most recent / Previously", unread dot, "Mark all as read" | Read, unread | Admin inbox only if we have more than 3 event types; else skip |
| Email plus app | Help: "You will receive an email with updated payment information or you can always log in to the app" | Source of truth = app | The app is the truth; SMS or WhatsApp only mirrors it |
| Pause state | Buyer protection: payment paused for 21 days after return reported | Paused | Any "paused" state needs an end date shown |
| Process wait screen | "Activating your new card and balance... Please don't close this screen" | Processing | Use for printer connect, GST file export |
| Success moment | Pink circle tick + "Your Klarna balance is open..." | Done | Done screen: tick, amount, how paid, Next sale |

Pending vs done rules seen:
- Pending is grey or amber text, never red.
- Done (paid) is green text with a date, "Paid Jun 17".
- Future steps in a timeline are greyed out, not hidden.
- The amount stays the same size in all states; only the state word changes.

## Copy and tone rules observed

| Rule | Klarna example | POS version |
|---|---|---|
| Title says the task | "Enter the 6-digit code", "Choose how to pay $0.53" | "Enter the code", "How to pay ₹280" |
| Title can carry the key number | "Choose how to pay $0.53" | Pay sheet title includes the total |
| Sub text answers "what now" or "how long", one sentence | "You should get a text within 20 seconds" | "Arrives in about 30 seconds" |
| Labels are nouns, small, above the number | "Total you owe", "Spent in October" | "Sales today", "GST collected" |
| Buttons are short verbs | "Continue", "Resend code", "Try again", "Got it", "Make a payment" | "Send code", "Paid", "Print", "Close shift" |
| Errors are soft and give a path | "That doesn't look right" | "Not in your items" |
| Empty states say why it is empty and what fills it | "Your notifications will appear here once you've received them" | "Bills you make today show here" |
| Plain words (brand guide) | Money not funds, Use not utilize, Help not assist, Start not initiate | Money not amount collected; Bill not invoice in UI (invoice only on print) |
| Fewer words when possible (brand guide) | "when we can say it in fewer words, we do" | Same |
| Playful only when nothing is at stake | "Sit back and relax, nothing to pay", "Good things are coming" | Avoid at the counter; neutral tone fits shop staff |
| Name the next step in the waiting text | "Please don't close this window" | "Keep this screen open" |
| Dates are relative when recent | "Paid yesterday", "Today", "Yesterday" | "Today 6:42 pm" |
| Metadata line with a middle dot | "10:02 AM · Pay by card" | Our own rule forbids " · " stat lines; use two lines or one fact instead |

## Visual rules observed

| Element | Klarna | POS mapping |
|---|---|---|
| Page | White or very light grey; cards white on light grey (#F2F2F5 like) | Grey page #F3F4F6, white cards: same idea |
| Hero number | About 36 to 44 pt, heavy, centered or left; condensed "Klarna Title" face on newer home | Serif caps title stays for headings; number in bold sans, 40 pt |
| Label over number | 13 to 15 pt grey | Same |
| Body | 15 to 17 pt regular; secondary 13 pt grey | Same |
| Screen title | 28 to 32 pt bold, left aligned on task screens; 17 pt centered in nav bar on list screens | Serif caps 22 px task titles already match |
| Cards | 16 to 20 px radius, no shadow or a very soft one, 16 px inner padding | Same |
| Grouped rows | Rows inside one card with hairline dividers, chevron right | Store and Staff lists |
| Primary button | Full width, black (#0B051D), pill, about 52 px tall, bottom of screen | One black button per screen: matches |
| Secondary button | White with thin grey border, same shape, under primary | "Skip for now", "Choose store" style |
| Links | Purple text ("Change", "Set budget") | Use ink underline instead of a brand color |
| Sheets | Rounded top, grabber, X top right, centered title, one black button | Pay sheet, item sheet |
| Chips | Pill outline for filters ("Date", "Source"); filled black for active toggle ("Categories") | Pill chips: matches Gentle Monster style |
| Status color | Green for paid, amber/olive for in-progress return, grey for pending, red badge only on bell count | Keep: green Paid, grey Waiting, red only for real errors |
| Tint boxes | Light purple for info notes, light green for "Code sent" | Light grey tint boxes for info; green only for success |
| Tab bar | 4 tabs, icon + label, floating pill on newest version | Helper 3 tabs max; admin 5 |
| Illustration | Friendly line art on wait and success screens | Skip; use a plain tick |
| Number pad | Large digits, no boxes, "Forgot?" in corner | PIN and price entry |
| Logos on rows | Round merchant logo at left | Item photo or first letter circle |

## What does NOT fit a shop counter

| Klarna element | Why it is wrong for POS |
|---|---|
| Shop tab with promoted hero banners, "Featured stores" grid ([flow](https://mobbin.com/flows/219fb6a4-85ef-43c6-bbf2-37bc2a045f90)) | Counter staff need speed; any promo steals the first tap |
| Offers feed inside Wallet ([screen](https://mobbin.com/screens/a4ea415d-da42-4950-9a1d-8eb3eb78dfa6)) | Reviews call the app "overwhelming... with the amount of info and sales" |
| Upsell cards in a receipt ("Pay with Klarna everywhere", "Earn cashback") | A bill detail must be a clean record for tax |
| "Upgrade" / membership pill on every tab | No paid tiers shown in daily use |
| Rewards club, missions, "Here's a reward as a thank you" | Gamification is noise for a shop owner |
| AI shopping chat ([screen](https://mobbin.com/screens/f1d397ba-2ef4-4da5-994b-a2575c134d16)) | Not a POS job |
| Story-style intro cards and big lifestyle photos | Slow on cheap phones and data; no information |
| Purple brand links and pink accents | Breaks our one-color calm style |
| Credit-limit style numbers that move without reason | Top complaint; our numbers must always add up and explain themselves |
| Email auto-tracking of orders | Privacy weight with no counter value |
| Playful copy on money screens | Shop staff read under pressure; neutral beats cute |
| Country picker on welcome | India only; drop it |

## User sentiment

| Theme | Praise | Complaint | POS takeaway |
|---|---|---|---|
| Layout | "Everything is clearly laid out" (App Store) | "overwhelming and confusing with the amount of info and sales" (App Store) | Clear when focused; cluttered when promos creep in |
| Reminders | "payment reminders are helpful", "clear and easy to remember through the apps reminders" | Unexplained cancellation notices (Reddit) | Notify only on real events, always say why |
| Limits | None | Purchase power drops "for no reason", declines after approval (App Store, Trustpilot) | Never show a number we cannot explain; tap any total to see its parts |
| Refunds | "reliable customer service" (klarna.com reviews) | Payment "paused" for months, merchant/Klarna ping-pong (Reddit, App Store) | Refund state needs owner and end date |
| Security | Face ID and "bank-grade security" on store page | Failed payment treated as late (Reddit) | PIN plus clear failed vs late states |
| Speed | "easy to setup" (Trustpilot) | Repeated identity checks mid-purchase | One OTP at setup, PIN after; no surprise re-checks during a sale |

## Top 10 lessons for POS, ranked by impact

| Rank | Lesson | Where in round-4 |
|---|---|---|
| 1 | Use the label, big number, one meaning line stack on every money screen; nothing else above the fold | Today, Close shift, Taxes |
| 2 | Every bill and refund shows one state word (Paid, Waiting, Refunded) in text, color only as backup | Bills list, bill detail, Done |
| 3 | Any total must be tappable to show what makes it up; never show an unexplained number (Klarna's top complaint) | Today, Close shift match/short line, Taxes |
| 4 | Pay sheet copies "Choose how to pay ₹280": cards with black border and tick, one fact pill each, one black button | Pay sheet, UPI QR |
| 5 | Waiting states name the job, the rule and the time: "Waiting for payment, keep this screen open", plus a timeout with Retry and "Mark paid" | UPI QR |
| 6 | Errors are sheets with a soft title and two ways out, no blame, no codes | Unknown barcode, printer not found, OTP wrong |
| 7 | Long jobs get a done/now/next timeline with a date on each step and the next deadline as title | Refund, GSTR-1 and GSTR-3B filing |
| 8 | OTP screen shows the number with Change, the expected wait and a resend timer; then a per-person PIN for daily use | Onboarding code, Who is selling |
| 9 | Bills list = ledger: day headers with day totals, search at top, rows with time and how paid, receipt-style detail with actions at the top | Bills (helper and admin) |
| 10 | Keep it a tool: no promos, rewards, upsells or playful copy; only operational alerts, split from anything optional | Whole app, Store settings |

## Notes

- Mobbin captures span several Klarna app versions (old 5-tab Shop/Purchases/Wallet/Budget/You and new 4-tab Home/Payments/Wallet/More); patterns above hold in both.
- Type sizes are estimated from screenshots at 375 pt width, not measured from code.
- Klarna's design system (Bubble UI) is internal; no public token docs were found, so visual rules come from screens.
