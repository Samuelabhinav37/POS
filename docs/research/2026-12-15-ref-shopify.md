# Reference study: Shopify (POS and admin app)

Date: 2026-12-15. Scope: what a simple POS for Indian cafes and kirana shops can learn from Shopify POS and the Shopify admin app. Compared against `mockups/round-4.html`.

## Summary

- Shopify splits the job in two: a fast till (POS app, PIN login, smart grid, cart, checkout) and a calm back office (admin app: home, orders, products, analytics, settings). Our helper/admin split matches this, and it is the right call
- The best Shopify moments are small and plain: one black button per sheet, the amount inside the button ("Refund $24.99"), a dashed-circle setup checklist that turns into the home dashboard, and a toast after every save
- The order timeline is Shopify's best trust tool: every action (paid, refunded, receipt sent) is a dated line, with who did it. Our bills need the same
- Merchants love "it just works with my online store" and hate anything that freezes mid-sale: card readers, updates that move buttons, a frozen checkout, being locked out after a forgotten PIN
- Most of Shopify does not fit a kirana shop: card readers, Shopify Payments (not in India), shipping, markets, 60+ reports, custom roles with 20+ permissions. Copy the patterns, not the scope

## Sources and method

| Source | What it gave | Note |
|---|---|---|
| Mobbin, Shopify iOS (admin app) | 25 flows: orders, create order, refund, edit order, products, variants, inventory, onboarding, setup guide, analytics, reports, users, settings | Mobbin has no screens of the Shopify POS app itself. The POS-related screens are the POS sales channel inside the admin app, Quick Sale, and the web staff pages |
| Mobbin, Shopify web | Staff list, staff detail with PIN, POS role permissions | The only place POS staff and PIN setup is shown |
| Shopify Help Center (sell in person) | Split and partial payments, smart grid, staff and PINs, POS permissions, offline, cash sessions, returns | help.shopify.com, cited inline |
| Polaris (archived source on GitHub) | Content fundamentals, error messages, empty state, common actions, data visualizations | polaris.shopify.com now redirects to shopify.dev; the guideline text lives in the archived repo |
| shopify.dev POS UI extensions | Tile, action, block targets; tile best practices | Shows how Shopify thinks about the home grid |
| App Store reviews (Shopify POS, app id 686830644) | 30 reviews: most helpful, most critical, most favorable | Pulled through the App Store reviews API |
| Reddit, Shopify Community | Sentiment snippets | Reddit pages could not be scraped; only search snippets used |

## Flow map

Each step links to the Mobbin flow it comes from. Screen numbers are positions inside that flow.

### 1. Onboarding (new store)

[Onboarding, 9 screens](https://mobbin.com/flows/e230250f-1694-41dc-8dda-b4d0f93a8d3b?tab=screens) and [Onboarding, 19 screens](https://mobbin.com/flows/5d834cad-e1a4-4893-a1bf-e50ac56090ab?tab=screens)

1. Splash, then "Try Shopify for free" with Get started (black) and Log in (white)
2. Account: email, then password with a strength bar. Country picker below
3. One question per screen: "Where do you want to sell?" (In person, existing website, social, marketplaces, I'm not sure). Next (black), Skip and Skip All below
4. "Where's your business located?" One row, Next
5. "Building your store" wait screen with a rotating value card ("View live insights and data reports") and a spinner. The wait is used to teach
6. Lands on Home with the "Get ready to sell" guide

### 2. Setup guide on Home

[Completing onboarding checklist](https://mobbin.com/flows/5765019a-6165-4113-bf57-46cb6d0b2b6e?tab=screens), [Adding a new store](https://mobbin.com/flows/3cef1ae5-b1dc-4e5e-9a81-8212b15540f8?tab=screens)

1. Home shows "Get ready to sell", one line of help, "0 / 6 completed"
2. Six rows, each a dashed circle + verb phrase: Add your first product, Design your store, Customize your domain, Set up Tap to Pay on iPhone, Add store name, Set up Shopify Payments
3. Each row opens the real screen. On return the circle becomes a filled check
4. The guide collapses (chevron) once mostly done and the metrics row appears above it
5. When done, the guide leaves and Home becomes the analytics home (flow 9)
6. Trial nudge sits as a black pill above the tab bar: "Subscribe for $1" + "3 days left"

### 3. POS channel setup (inside the admin app)

[Point of sale, 8 screens](https://mobbin.com/flows/d4ec200e-6878-4a17-8084-c9879c03b562?tab=screens)

1. Menu sheet lists Sales channels: Online Store, Point of Sale, Shop
2. Point of Sale asks which POS you used before (Clover, Lightspeed, Vend, ShopKeep, Other, "I'm selling in person without a POS platform", "I'm not selling in person yet"). Back and Get started
3. Its own small checklist: "1 / 4 completed"
4. Placeholder card: "An overview of your POS analytics and cash tracking sessions will be displayed here after setup". The empty dashboard says what will appear, not "No data"
5. A swipeable value carousel ("Sell anywhere from a single back-office") with a link to learn more

### 4. Sell (create order and collect payment)

[Creating an order, 11 screens](https://mobbin.com/flows/692ed2c6-d91b-4376-8aba-568048415be1?tab=screens), [Adding products](https://mobbin.com/flows/2dfb8ab2-b8e2-4287-ab61-ea64ba13f6b6?tab=screens), [Creating new order (older UI)](https://mobbin.com/flows/3a45d99f-42ab-46e7-9dd1-59673adc2e7f?tab=screens)

1. Orders tab empty state: illustration, "Get your first order", one sentence, one black button "Set up Quick Sale" ([screen](https://mobbin.com/screens/eb6621e4-0513-440e-98ec-4a59bc34aa83))
2. Create order: sections Customer, Products, Payment. Products has two buttons side by side: Add products (black) and Add custom item (white)
3. Add products: search, then products with variants nested under them. Each variant row shows "$24.99 SGD" and "99 available"; out of stock shows a yellow warning "0 available". Bottom bar: "1 product selected"
4. Variant picker for one product: checkbox rows "Black, $24,99 • 100 available"
5. Cart lines: name, variant chip, a Quantity field with − and + inside it, unit price × qty on the left, line total on the right, an × to remove
6. Payment block: Subtotal, Discount, Shipping, Estimated tax, Total. Sticky black "Collect payment"
7. Mark as paid sheet: one sentence "Mark this order as paid if you received $49.98 from another payment method. This will create an order." One black button "Create order"
8. Order page opens with a timeline: "You manually marked $49.98 SGD as paid for this order", confirmation number, email sent, all with times

### 5. Orders list and order detail

[Orders](https://mobbin.com/flows/b800b30c-10c1-4e63-8eb7-81a4e688295d?tab=screens), [Draft orders](https://mobbin.com/flows/57a0df4e-e909-4359-a6c8-9c7ab6e05221?tab=screens), [orders list screen](https://mobbin.com/screens/cf802ffa-8e23-4fab-9aff-c096f01327e2), [order detail screen](https://mobbin.com/screens/b1bce388-5468-4881-9e33-827b4581cb3b)

1. Title is a dropdown: Orders, Draft orders, Abandoned checkouts ([screen](https://mobbin.com/screens/ff016813-d7d7-4e02-b27d-4170390b6225))
2. Search, sort and filter icons, then pill tabs: All, Unfulfilled, Unpaid, Open, Archived
3. Rows grouped by day ("Today"). Row: "#1002", amount right, "Sam Lee • 5 items • 12:31 PM", status pills (yellow Unfulfilled, grey Paid, Partially refunded)
4. Older UI had a stats strip on top: Today / 7 days / 30 days with Orders, Ordered items, Returns and % change
5. Order detail: number + status pills, date and channel ("Shopify Mobile for iPhone"), customer card with Email and Phone buttons, private note, fulfilment card, items, payment, then Timeline with a staff-only comment box

### 6. Refund and return

[Refunding an item](https://mobbin.com/flows/83590505-4f2c-4cc9-b0cd-984cb9a749de?tab=screens), [Editing an order](https://mobbin.com/flows/cc729934-40a6-4427-b0c4-f4a5c4188225?tab=screens), [Turning on return rules](https://mobbin.com/flows/dd9d1b8b-ad3b-4ce2-97e4-9bcda6cbc799?tab=screens)

1. Order "..." opens an action sheet: Edit, Duplicate, Refund, Return, Unarchive, Add note, View order status, Share order with staff. Then Receipt: Email order receipt, Text order receipt
2. Refund screen: Reason for refund ("Only you and other staff can see this reason"), Summary, Refund total, Refund method (Original payment), Refund amount with "$49.98 available for refund", Send notification checkbox
3. One black button with the amount: "Refund $24.99"
4. Order shows "Partially refunded" pill and a timeline line
5. Edit order: new lines get an "Added" badge, fulfilled lines are locked ("Fulfilled item quantities can't be changed"), a floating black "Review changes" pill confirms before saving ([screen](https://mobbin.com/screens/f7844fba-b65f-4a38-9534-89b69ab3d3c0))
6. In the POS app ([help](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/payment-management/store-credit/returns-and-exchanges)): Orders, pick order, Return, − and + per item, Restock at this location toggle, Next, Select reason (Unknown if skipped), Next, refund method, Refund, receipt, Done

### 7. Products, variants, inventory

[Adding a new product, 36 screens](https://mobbin.com/flows/7a2dbb1a-6052-4498-84c4-18c00c8493ad?tab=screens), [Adding variants](https://mobbin.com/flows/9453e693-70b2-4346-88f8-715e72433732?tab=screens), inventory screens [list](https://mobbin.com/screens/efe633f4-e96d-48f4-8bbb-9b32b8b8d554), [saved](https://mobbin.com/screens/e817f82a-6ffa-4818-b9b3-d63d9fddf8f7), [product](https://mobbin.com/screens/f736b711-925d-41d8-8750-a7ca6298ca42)

1. Products tab: search, then rows All products, Collections, Inventory, Purchase orders, Transfers, Gift cards, then "Inventory scanner", then "Last-updated products" cards
2. Product: Media, title, description, price row, Sales channels, Variants ("+ Add options (color, size, etc.)"), Inventory with "Available − 0 +", Metafields, Shipping, Type, Vendor, Collections, Tags, SEO
3. Add option sheet: Name (Color), Values with suggested chips (Beige, Black, Blue, Bronze)
4. After save: Options shows value chips, Variants row says "3 variants", toast "Option created"
5. Variant stock: one row per variant with "− 99 +" (shown in the Adding a new product flow)
6. Inventory list: name, variant, a number pill on the right. Tap the pill, change, toast "Changes saved"
7. Barcode icon at top right of Inventory opens the scanner

### 8. Staff, roles, PIN

Web: [Adding staff](https://mobbin.com/flows/349f9528-92f7-4b9d-947e-b1cc15008619?tab=screens), [Staff detail](https://mobbin.com/flows/9d973318-7b73-4ff8-a82c-5a06f568a340?tab=screens), [Copying a PIN](https://mobbin.com/flows/4ff96e74-1e53-4228-bb1d-70c9d9d90502?tab=screens). iOS: [Users and permissions](https://mobbin.com/flows/451ebc4e-d816-4255-829b-ecdb07f9d1e7?tab=screens), [User activity logs](https://mobbin.com/flows/58cb3301-8736-4a64-b265-38902f03e28f?tab=screens), [Transfer ownership](https://mobbin.com/flows/f177e807-a39a-4249-9978-53efad49b6dd?tab=screens)

1. Point of Sale > Staff: table Name, Access (pills "POS app", "Admin"), POS role (Store owner, Associate). Buttons: Manage POS roles, Add staff (black)
2. Staff detail: Contact, then "Point of Sale access": "Staff need a unique 4-6 digit PIN to access the Point of Sale app", PIN field + "Generate random PIN"
3. POS role dropdown "Associate (default)", then Show permissions: Manager approval, Checkout "0 of 3 allowed" (Add custom sales, Ship to customer, Edit taxes: Denied), Discounts "0 of 2 allowed", Orders "1 of 4 allowed"
4. Admin app Users and permissions: Store owner with last login, "POS app-only staff: add staff that only have access to the POS app"
5. Activity log: "Monitor and review user activities"
6. On the till: staff type their PIN on a lock screen. A manager PIN can approve one blocked action without logging the cashier out ([help](https://help.shopify.com/en/manual/your-account/users/roles/permissions/pos-permissions))

### 9. Home and analytics

[Analytics, 7 screens](https://mobbin.com/flows/1e432844-c854-441e-b82d-49740525fff4?tab=screens), [Reports](https://mobbin.com/flows/a021f540-5d36-4dcf-a125-5b87874945af?tab=screens), [View reports detail](https://mobbin.com/flows/997404ae-cef5-4edf-87e8-04bde6afeffd?tab=screens), [home screen](https://mobbin.com/screens/b19e402a-5a39-4dff-9afb-17dad2b76ddb)

1. Home: date chip "Last 30 days", "Live View" chip, a metric row (Sessions 21, Total sales $149.94, Orders 2). Tap a metric to switch the chart
2. One line chart for the chosen metric, dotted line for the compare period
3. A task card: "1 Order to fulfill"
4. End of feed: check icon, "That's it for now", "Check back later for more insights and advice about your business". The feed has an end
5. Analytics: "Today" + "Compare to: Yesterday" chips, Auto-refresh checkbox, Total sales chart, Sales by channel
6. Cards with a number and a sparkline (Gross sales, Returning customer rate, Orders fulfilled, Orders)
7. Total sales breakdown table: Gross sales, Discounts, Sales reversals, Net sales, Shipping, Return fees, Taxes, Total sales
8. Donut with the total in the middle and "↗ 300%" (sessions by device), legend right. Horizontal bar list for sessions by location
9. Reports: a long searchable list of report names with pin icons (Sessions by location, Bounce rate over time, ...)

### 10. Settings

[Edit checkout settings](https://mobbin.com/flows/ff3f8816-8592-47cb-9949-b8c82d573416?tab=screens), [Checkout](https://mobbin.com/flows/205e1d72-8d7d-4041-97d0-96959a460aae?tab=screens)

1. Settings: search box on top, App settings (Push notifications, App icon, Biometric unlock), Store settings (General, Plan, Billing, Users, Roles, Security, Payments, Checkout, ...). 15+ rows
2. Each settings page: sections with a bold heading, one help sentence, controls. Save at the bottom, disabled until something changes
3. "Recommended" badge on a switch (Add-to-cart limit) with an On/Off pill under it

## Patterns

| Pattern | Where | Why it works | How merchants feel | How POS could use it | Risk for small Indian shops |
|---|---|---|---|---|---|
| Two apps, two jobs | POS app (till) vs admin app (back office) | The till stays fast and locked down; owners do setup and analytics elsewhere | Liked: "the online store on your physical location". Disliked: two apps to learn | Keep one app, two modes. Helper sees Sell, Bills, Close shift. Admin sees all 5 tabs. Same as round-4 | Two installs would confuse. One app, role picked by PIN |
| PIN per person, PIN pad lock screen | POS lock screen, [staff detail](https://mobbin.com/flows/9d973318-7b73-4ff8-a82c-5a06f568a340?tab=screens) | Each sale and cash action is tied to a person without passwords | Hate: "Forgotten pin… locked out forever" (App Store, 2026-06). Hate: first user stuck on the PIN screen | 4-digit PIN per helper, owner can reset from their phone with OTP. Never lock the owner out | Shared phones are common. Make "Who is selling" one tap, not a login |
| Manager approval by PIN | [POS permissions](https://help.shopify.com/en/manual/your-account/users/roles/permissions/pos-permissions) | A helper can finish a refund if the owner types a PIN on the same device | Liked by stores with seasonal staff ([staff management](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/staff-management/understanding-pos-staff-management)) | "Ask owner" on refund or discount: owner types PIN, or approves from their phone | Owner is often not in the shop. Remote approve matters more than same-device PIN |
| Roles, not single permissions | "You can't assign individual permissions to Point of Sale staff, you need to assign a role" | Fewer decisions; one choice per person | Admins find 20+ permissions heavy | Two roles (Helper, Admin) plus 3 trust switches, as round-4 | Any more than 3 switches is noise |
| Setup checklist that becomes Home | [Setup guide](https://mobbin.com/flows/5765019a-6165-4113-bf57-46cb6d0b2b6e?tab=screens) | Shows progress (0 / 6), each row is a real task, it disappears when done | Neutral to positive; the trial pill adds pressure | After OTP: "Ready to sell" with 4 rows (Add 5 items, Add UPI ID, Print a test bill, Add a helper). Turns into Today when done | Keep it to 4. Never block selling on it |
| Amount inside the action button | "Refund $24.99", "Collect payment" | The merchant reads the number they are about to commit | Trust; no surprise totals | "Charge ₹240", "Refund ₹60", "Mark ₹240 paid" | None |
| One black button per sheet | Mark as paid, Refund, Transfer ownership | One obvious next step; Polaris: "Use only one primary call-to-action button" | Calm | Already our rule. Keep it on every sheet | None |
| Mark as paid with a sentence | [Mark as paid sheet](https://mobbin.com/flows/692ed2c6-d91b-4376-8aba-568048415be1?tab=screens) | Says what will happen ("This will create an order") before it happens | Clear | UPI step: "Mark ₹240 paid if the customer's UPI shows success. This makes the bill." Then Paid | Fake UPI screenshots. Pair with soundbox or bank SMS later |
| Order timeline | Order detail | Every event has a time and an actor. Nothing silent | Strong trust; disputes settled by scrolling | Bill page: Made 6:42 pm by Ravi, Paid UPI, Printed, Sent on WhatsApp, Refunded ₹60 by owner | Keep lines short; no " · " stat lines |
| Status pills on rows | Orders list | Scan state without opening | Yellow "Unfulfilled" draws the eye | Only two states we need: Refunded, Not paid (credit). Paid is the default and gets no pill | Too many pills turn rows into noise |
| Pill tabs as filters | Orders (All, Unfulfilled, Unpaid, Open, Archived) | Filters are one tap and always visible | Fine | Bills: All, UPI, Cash, Refunds | Keep to 4 |
| Stepper inside quantity field | Cart lines, variant stock "− 99 +" | Tap targets are big and the number is editable by typing | Good for small counts | Already in round-4. Allow typing for 25 packets | Kirana sells by weight too; a stepper alone cannot do 0.75 kg |
| Variants nested under product with stock | Add products picker | One product, many sizes, each with price and stock | Works; but "app locks up when showing variants" (App Store, 2026-04) | Atta 1 kg / 5 kg / 10 kg as size chips on one tile. Long-press opens sizes | Keep variants local and fast; no network call to show them |
| Custom item next to Add products | Create order | Sell something not in the list without leaving the sale | Loved by markets and pop-ups | "Quick amount" tile: type ₹, optional name. Goes to the admin's "Items to check" list | Helpers may overuse it. Show count to admin |
| Toast after save | "Changes saved", "Customer created", "Option created" | Confirms without a dialog; dark pill at the bottom | Quiet confidence | Same: "Item saved", "Bill sent". One noun + past verb, no full stop | No toast for every tap during a rush |
| Empty state with one action | "Get your first order" + Set up Quick Sale | Explains the benefit, one button | Polaris: "never make merchants feel unsuccessful" | Bills empty: "Your bills show here" + Start selling | Use our own calm drawing, no 3D coins |
| Placeholder that says what will appear | POS channel: "An overview of your POS analytics and cash tracking sessions will be displayed here after setup" | Sets expectations for an empty dashboard | Better than "No data" | Today before first sale: "Your first sale shows here" | None |
| Feed with an end | Home: "That's it for now" | The owner knows they have seen everything | Relief, less doom-scrolling | Today ends with one line: "That's today" | None |
| Metric row that drives one chart | Home: Sessions, Total sales, Orders | One chart, the merchant picks which number | Easy | Today: tap Sales, Bills, Avg bill to switch the one chart | Keep 3 metrics max |
| Compare to yesterday | Analytics chips | A number alone means little; vs yesterday gives meaning | Liked | "₹8,240 today. ₹1,100 more than last Tuesday" (same weekday is fairer for shops) | Green/red only for up/down |
| Split payment, remaining amount pre-filled | [Split and partial payments](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/payment-management/multiple-partial-payments) | "After the first payment, the amount is the outstanding balance by default" | Reviews call split buttons "buggy" and mistakes "impossible to fix" | Split: first method + amount, rest pre-filled for the second. Undo before Done | Must be fixable. Allow "Change payment" on a bill for the admin |
| Partial payment kept on the order | "Mark as partially paid", collect later | Real credit sales without a separate ledger | Liked by service shops | "Udhaar": customer name + phone, rest due. Shows on Bills with "Due ₹120" | Must link to a customer, or it gets lost |
| Return with − and + per item and Restock toggle | POS returns | Partial returns are normal; restock is a choice | The 2026 exchange redesign is hated: "impossible to figure out how to do an exchange" | Refund: pick lines with −/+, Restock on by default, one button "Refund ₹60". Credit note made | Keep exchange as refund + new sale. No combined flow in v1 |
| Reason for refund, staff-only | Refund screen | Records why without showing the customer | Fine | 4 chips: Wrong item, Damaged, Customer changed mind, Other | Optional, never blocking |
| Register session: open, count, close | [Cash register management](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/cash-register-management) | Expected cash = opening count + cash sales; discrepancy shown | Liked as a control; hate when the notes field is unreachable (App Store, 2024-09) | Close shift: helper counts notes, admin sees match or not (round-4). Opening float optional | Owners rarely count at open. Default float from yesterday |
| Offline checkout | [Offline checkout](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/selling-offline/offline-checkout) | Cash and manual payments keep working without internet; card needs opt-in | Slowness on bad Wi-Fi is a top Reddit complaint | Cash and UPI (QR is static) work offline. Bills sync later with a small "Saved on phone" line | Indian shops have patchy data; offline must be the default, not a setting |
| Smart grid tiles, editable by long-press | [Smart grid](https://help.shopify.com/en/manual/sell-in-person/getting-started/smart-grid) | Shop decides what is one tap away; tiles shake to edit like iOS | Power users love it; updates that move tiles are hated | Sell grid: top sellers first, long-press to pin or recolor. Admin-only edit | Helpers must not rearrange the grid by accident |
| Tile heading as action, subheading as status | [Tile best practices](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/tile) | "Write action-oriented headings", "Show dynamic information like cart totals" | n/a (dev docs) | Item tile: name, price; stock as subheading only when low | Keep counts only for things to act on |
| Inventory number pill, tap to edit | Inventory list | Change stock in place, toast confirms | Fast | Items: tap stock number, type new count, Saved | Weight-based stock needs kg with decimals |
| Inventory scanner entry | Products > Inventory scanner | Scan to find or count | Hate: "Can't search by barcode scan anymore" after an update (App Store, 2026-10) | Scan is a first-class button on Sell and Items, never hidden by an update | Many kirana items have no barcode; scan cannot be the only path |
| Settings with search and a disabled Save | Settings | Find any setting; Save only lights up when something changed | Fine for admins | Store: 8 rows max. Switches save instantly with a toast, no Save button | Long settings lists overwhelm |
| Floating tab bar + persistent Quick sale | Admin app tab bar, "Quick sale" pill in the menu drawer | Selling is reachable from anywhere | Good | Admin on Today can tap Sell at any time. Sell is the first tab | None |
| Push notification with sound per order | "Cha-ching" sound and "You have a sale" voice ([community](https://community.shopify.com/t/you-have-a-sale-voice-now-on-push-notification/159308)) | Emotional reward; the owner knows the shop is alive | Merchants love it, even buy apps for louder versions ([Cha-Ching app](https://apps.shopify.com/order-cha-ching)) | Owner's phone: optional "Sale ₹240 by Ravi" ping, or a 9 pm daily summary. Default: daily summary | A ping per chai is too much. Batch it |

## Polaris rules worth adopting

Source: archived Polaris guidelines ([fundamentals](https://github.com/Shopify/polaris-react-archive/blob/main/polaris.shopify.com/content/content/fundamentals.mdx), [error messages](https://github.com/Shopify/polaris-react-archive/blob/main/polaris.shopify.com/content/content/error-messages.mdx), [empty state](https://github.com/Shopify/polaris-react-archive/blob/main/polaris.shopify.com/content/components/layout-and-structure/empty-state.mdx), [common actions](https://github.com/Shopify/polaris-react-archive/blob/main/polaris.shopify.com/content/patterns/common-actions/variants/best-practices.mdx), [data visualizations](https://github.com/Shopify/polaris-react-archive/blob/main/polaris.shopify.com/content/design/data-visualizations.mdx)).

### Copy

| Rule (Polaris words) | What it means for POS |
|---|---|
| "Only add content that's necessary for clarity" | Cut captions under screen titles |
| "Could this header, subcopy, and button just be a button?" | Many of our cards could be one row with a button |
| "Skip the punctuation (exceptions: questions or text with 2+ sentences)" | Matches our no-full-stop rule |
| "Aim for a 7th grade reading level" | Plain English, and short Hindi/Tamil strings later |
| "Focus on the one thing merchants need to know or do next" | One job per screen |
| "Start sentences with verbs" / "Be direct ('add apps' not 'you can add apps')" | "Add helper" not "You can add a helper" |
| "Some jargon is okay, as long as it's what actual merchants say" | Use "udhaar", "bill", "GST", "CA". Avoid "order", "fulfilment", "SKU" |

### Actions

| Rule | What it means for POS |
|---|---|
| Verb + noun on buttons ("Create order", "Add customer"), except Save, Close, Cancel, OK | "Add item", "Print bill", "Close shift" |
| No articles in buttons ("Add menu item" not "Add a menu item") | Same |
| "Avoid using more than two shaped or filled buttons within a card" | One black + at most one outline per sheet |
| "Use a tertiary icon button for items and rows in a list" | Row actions as quiet icons, not buttons |
| Icons alone for common actions (add, edit, delete, copy) | "+" on Items, pencil on a row |

### Errors

| Rule | Example for POS |
|---|---|
| Say what's wrong and what to do, be specific, use the merchant's own data | "UPI ID needs @, like shop@okaxis" |
| Don't overapologize or say "we" unless we caused it | "Printer not found" not "Sorry, we couldn't find your printer" |
| Avoid "invalid" | "Phone number needs 10 digits" not "Invalid phone" |
| Place the error next to the field | Under the input, not in a toast |
| Red for harm to the business now, yellow for daily warnings | Red: bill not saved. Yellow: low stock |
| Toast example: "Connection timed out" not "Sorry, the connection time out. Try again later." | "No internet. Bills saved on phone" |

### Empty states

| Rule | Example for POS |
|---|---|
| Title is action-oriented ("Create orders and send invoices" not "Orders and invoices") | Items empty: "Add what you sell" |
| Never make merchants feel unsuccessful or guilty | No "You have no sales yet" |
| Only one primary button | "Add item" |
| Explain the steps to activate the feature | One line under the title |

### Data visualization

| Rule | What it means for Today |
|---|---|
| "Each visualization should focus on answering a single question" | Donut answers only "How did people pay today?" |
| Test with 1 to 2 data points and with sparse or spiky data | A donut with one slice (all cash) must still read well; show "All cash" as text |
| Display metric: pair with its unit, scope it in time, optional comparison; green up, red down | "₹8,240 today" with "₹1,100 more than last Tue" |
| Horizontal bars for discrete categories, not more than 6; else use a table | Top items: 5 bars max, then "All items" |
| Column charts for under 30 points (hourly sales); line charts above 30 | Busy hours: 12 to 16 columns, one color |
| One color for all bars | No rainbow |
| Skip axis labels at regular intervals; 12-hour lowercase ("12am, 6pm"); Mon, Tue | Same |
| Y-axis "k" abbreviations, max 3 digits + 1 decimal + 1 letter | India needs its own: ₹1.2L, ₹12k. Never "$1.0k" style with lakh-scale numbers |
| Tables: numbers right-aligned, totals as the first row in bold, light row lines | Taxes and Close shift tables |
| Polaris gives no pie guidance; Shopify still ships a donut with the total in the middle ([analytics flow](https://mobbin.com/flows/1e432844-c854-441e-b82d-49740525fff4?tab=screens)) | Keep our donut for 2 to 3 payment types only. Anything more becomes bars |

## How Shopify keeps merchants updated

| Channel | What Shopify does | Source | Take for POS |
|---|---|---|---|
| Order timeline | Every event dated, with actor; staff-only comments | [Creating an order](https://mobbin.com/flows/692ed2c6-d91b-4376-8aba-568048415be1?tab=screens) | Bill timeline, same idea |
| Status pills | Paid, Unfulfilled, Partially refunded, Archived on list and detail | [orders list](https://mobbin.com/screens/cf802ffa-8e23-4fab-9aff-c096f01327e2) | Pill only for exceptions |
| Toasts | Dark pill bottom with ×: "Changes saved", "Customer created", "Return rules saved" | Inventory, customers, policies flows | Same style, no ×, auto-hide |
| Push + sound | "Cha-ching" sound and a "You have a sale" voice on new orders, set in app Settings > Notifications | [community thread](https://community.shopify.com/t/how-to-turn-on-notifications-on-my-phone-so-i-know-when-a-sale-is-made/395642) | Owner opt-in: per-sale ping or daily summary at closing |
| Task cards on Home | "1 Order to fulfill" | [home screen](https://mobbin.com/screens/b19e402a-5a39-4dff-9afb-17dad2b76ddb) | "3 items to check", "Shift not closed" |
| Live View and Auto-refresh | Analytics updates while open | [Analytics](https://mobbin.com/flows/1e432844-c854-441e-b82d-49740525fff4?tab=screens) | Today refreshes on its own; no refresh button |
| Activity log | Admin can review every user's actions | [User activity logs](https://mobbin.com/flows/58cb3301-8736-4a64-b265-38902f03e28f?tab=screens) | Admin: "What Ravi did today" from bill timelines |
| Offline sync | Cash and manual payments save offline; card payments process on reconnect | [Offline checkout](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/selling-offline/offline-checkout) | One quiet line on Sell: "Offline. Bills saved on phone" |
| Cash session reports | Opening and closing discrepancy per session, per location | [Cash tracking reports](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/cash-register-management/cash-tracking-reports-by-location) | Close shift result for the owner only |
| Weak spot: app updates | Layout changes ship with "very little notification to the POS side" | App Store review, 2026-07 | Never move Sell, Charge or Paid. Changes announced once on Today |

## Merchant sentiment

From Shopify POS App Store reviews (US, pulled 2026-12-15, app id 686830644) and Reddit search snippets.

| Theme | Quote | Lesson |
|---|---|---|
| Freeze at checkout | "the buttons for cash go away… we have to force close the app between every purchase" (2026-05) | The pay step must never depend on the network or a modal that can stick |
| Updates move things | "random updates they make that change the layout of the screen and other buttons" (2026-09) | Freeze the layout of Sell and Pay |
| Exchange redesign | "So confusing and impossible to figure out how to do an exchange" (2026-05) | Keep refund simple; exchange = refund + new sale |
| Lost scan | "Can't search by barcode scan anymore, very bad" (2026-10) | Scan is core, test it every release |
| Variants hang | "the app locks up when showing variants, and never loads them" (2026-04) | Variants load from the phone, not the server |
| Locked out | "Will not let you log in to change pin number if you forget" (2026-06) | Owner reset by OTP, always |
| No training mode | "no kind of training mode… train new employees… without corrupting data on daily sales" (2026-09) | Add "Practice mode" for helpers: bills not counted |
| Split payment mistakes | "Mistakes made on these at checkout are impossible to fix on POS" (2026-09) | Admin can fix the payment method on a bill, logged in the timeline |
| Cash drawer notes | "The window… is too big… I cannot access" the notes field (2024-09) | Test sheets on small Android screens with the keyboard open |
| Card readers | "We are on #5… FIFTH card reader" (2023-06) | Our UPI QR avoids hardware; keep it that way |
| Payout holds | "holding over $3k in funds" (2025-09) | We do not touch money. Say so in onboarding |
| Praise | "Easy to use" (2021), "The user interface is intuitive and easy to navigate, even for someone like me who is not a tech expert" (Shopify app, 2026), "Shopify's the better tool for the storefront and Square's a faster, simpler register in person" ([Reddit](https://www.reddit.com/r/ecommerce/comments/1wjvh25/i_run_shopify_online_and_square_in_person_got/)) | People praise the admin's clarity, and want the till to be faster and simpler |
| India | "Shopify Payments isn't available in India, which limits how we can process in-person transactions via Shopify POS" ([Reddit](https://www.reddit.com/r/shopify/comments/1l3i942/calling_indian_shopify_pos_users_how_are_you/)) | The gap we fill: UPI-first, no card hardware |

## Compared with round-4

| Area | Round-4 today | Shopify does | Change for POS |
|---|---|---|---|
| Onboarding | Phone + OTP, shop type, shop name + UPI | Email + password, one question per screen, wait screen that teaches, then a checklist | Keep ours. Add a 4-row "Ready to sell" checklist on Today after setup |
| Sell grid | Text tiles, tap twice = qty 2, long-press for many | Smart grid of tiles + search + scan; custom item next to products | Add a "Quick amount" tile. Admin-only grid edit by long-press |
| Bill | −/+ per line, amount on its own row | Qty field with −/+ inside, unit × qty left, total right | Allow typing the qty; show "₹40 × 3" small on the left |
| Pay | Cards per method, one tap goes on | Payment options screen; split pre-fills the rest | Split with pre-filled remainder; one-line "Mark ₹240 paid" sentence on UPI |
| Done | Amount + Paid, Print, WhatsApp | Receipt choices, then Done | Same; add "Change payment" for admin later |
| Bills | Helper sees own bills today; admin sees all | Orders list with pill filters, day groups, status pills; timeline per order | Add pill filters and a timeline on bill detail |
| Refund | Credit note linked to bill (admin) | Reason, method, amount available, "Refund $24.99" | Add "₹X available to refund" and the amount in the button |
| Close shift | Helper counts notes; admin sees match | Register session with opening and closing discrepancy | Same; add optional opening float |
| Today | Label, big number, donut, ideas | Metric row drives one chart, compare chip, task cards, "That's it for now" | Add compare to same weekday, 1 to 2 task cards, an end line |
| Items | Name, price, GST, feature rows | Long product form, variants as options + chips, stock per variant | Keep our short form. Borrow option chips for sizes |
| Staff | 2 roles + 3 switches | Roles only, 20+ permissions, manager PIN approval | Keep ours. Add "Ask owner" approval for refunds and discounts |
| Store | Switches, one price | Searchable settings, Save button | Instant-save switches with toast |
| Notifications | Not designed yet | Cha-ching push per order | Daily summary default, per-sale ping optional |

## What does not fit our users

| Shopify thing | Why it does not fit |
|---|---|
| Card readers, Tap to Pay, Shopify Payments | Not available in India; kirana sales are UPI and cash |
| Email + password login, admin vs POS-only accounts | Owners use phone numbers; helpers may not have email |
| Fulfilment, shipping, tracking numbers, markets, duties | Over-the-counter sales are fulfilled on the spot |
| Draft orders, abandoned checkouts, sales channels | Online-store concepts |
| Metafields, SEO, collections, vendors, tags | Back-office depth no shop owner will fill |
| 60+ reports with pins | Decision fatigue. We need Today, Taxes, and one export to the CA |
| Sessions, conversion rate, bounce rate | Website metrics. A shop has footfall, not sessions |
| Custom roles with 20+ permissions, POS Pro paywall for roles | Two roles is enough; no feature behind a higher tier |
| Gift cards, store credit, unverified returns | Rare in kirana; credit is "udhaar" with a name and phone |
| Locations, transfers, purchase orders | One shop, one phone in v1 |
| Combined return-or-exchange flow | Merchants find it confusing even at Shopify scale |
| USD-style "$1.0k" axis labels | Indian numbers use lakh and crore |
| 3D coin illustrations, trial countdown pills | Off our calm Gentle Monster style |

## Top 10 lessons for POS

Ranked by impact on speed at the counter, trust and owner calm.

| Rank | Lesson | Evidence | Where it lands |
|---|---|---|---|
| 1 | The pay step must never freeze. Bill saves on the phone first, sync later, UPI QR and cash work offline | Top App Store complaints are checkout freezes; Shopify offline checkout keeps cash working | Sell, Pay, Done |
| 2 | Never move Sell, Charge, Paid or Scan in an update | "random updates… change the layout", "Can't search by barcode scan anymore" | Release rule |
| 3 | Every bill has a timeline: made, paid, printed, sent, refunded, with who and when | Shopify order timeline | Bill detail |
| 4 | Put the amount in the action button: "Charge ₹240", "Refund ₹60", "Mark ₹240 paid" | "Refund $24.99", Mark as paid sentence | Pay, Refund, UPI |
| 5 | Owner can always get back in and reset any PIN with OTP | "Forgotten pin… locked out forever" | Staff, Login |
| 6 | Helper actions above their role ask the owner: PIN on the spot, or approve from the owner's phone | POS manager approval | Refund, discount |
| 7 | A 4-row setup checklist on Today that disappears when done; Today ends with "That's today" | Shopify setup guide, "That's it for now" | Today |
| 8 | Today answers one question per chart: big number with same-weekday compare, payment donut (2 to 3 slices), top 5 items as bars | Polaris data viz rules | Today |
| 9 | Practice mode for new helpers; bills made in it never count | Most-helpful critical review asks for training mode | Staff |
| 10 | Refund stays simple: pick lines with −/+, restock on, "₹X available to refund", one button. Exchange = refund + new sale | Shopify refund screen; exchange redesign backlash | Bills, Refund |

Not checked: the Shopify POS app's own cart and smart grid screens (not on Mobbin), Play Store reviews (no provider pulled), full Reddit threads (scraping blocked, snippets only).
