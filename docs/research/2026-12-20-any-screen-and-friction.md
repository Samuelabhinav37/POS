# Any screen, less friction

## What breaks today

Checked at 1440 x 900 in Chrome.

| Screen | Problem | Cause |
|---|---|---|
| Setup | Buttons and fields stretch the full width; language cards shrink to their text | Setup renders outside the 560 px column |
| Sell | Thin phone strip in the middle, empty sides, tabs at the bottom | `.app` is capped at 560 px for every screen |
| Cart | Hidden behind Charge; one extra step to see the order | Phone pattern kept on a big screen |
| Pay sheet | Slides up from the bottom edge of a monitor | Bottom sheet kept on a big screen |
| Keyboard | Nothing works without a mouse | No keyboard handling |

## What owners like

| Like | Who says it | Source |
|---|---|---|
| Easy to use, quick to train new staff | Top reason across Cake, Square, PayPal, Clover, Lavu, Petpooja | [Forbes Advisor](https://www.forbes.com/advisor/business/software/best-pos-system-for-small-business/), [G2 Petpooja](https://www.g2.com/products/petpooja-poss/reviews?qs=pros-and-cons) |
| Fast billing in rush hour | Petpooja reviewers; "three clicks" for order, KOT, bill | [G2 Petpooja](https://www.g2.com/products/petpooja-poss/reviews?qs=pros-and-cons), [Petpooja billing](https://www.petpooja.com/billing) |
| Everything in one place, no jumping between screens | Petpooja reviewers | [G2 Petpooja](https://www.g2.com/products/petpooja-poss/reviews?qs=pros-and-cons) |
| Easy setup, start with a device you own | Square, PayPal, Loyverse ("an account and a tablet is enough") | [Forbes Advisor](https://www.forbes.com/advisor/business/software/best-pos-system-for-small-business/), [Capterra Loyverse](https://www.capterra.com/p/150632/Loyverse-POS/reviews) |
| Interface built for the job, not generic | Shopify POS called "a breath of fresh air"; Petpooja "built for restaurants" | [Forbes Advisor](https://www.forbes.com/advisor/business/software/best-pos-system-for-small-business/) |
| Usable by people who are not tech savvy | Square restaurant guide lists it as the first thing to check | [Square](https://squareup.com/ca/en/the-bottom-line/operating-your-business/what-is-pos-system-in-a-restaurant) |

## What owners dislike

| Dislike | Who says it | Source |
|---|---|---|
| Slow or unreliable at peak times | Lavu, Petpooja | [Forbes Advisor](https://www.forbes.com/advisor/business/software/best-pos-system-for-small-business/), [SoftwareSuggest](https://www.softwaresuggest.com/petpooja/reviews) |
| Crashes, disconnects, weak offline | Shopify, PayPal | [Forbes Advisor](https://www.forbes.com/advisor/business/software/best-pos-system-for-small-business/) |
| Too many options on first open, confusing setup | Petpooja, Korona, Lightspeed | [G2 Petpooja](https://www.g2.com/products/petpooja-poss/reviews?qs=pros-and-cons), [Forbes Advisor](https://www.forbes.com/advisor/business/software/best-pos-system-for-small-business/) |
| Outdated look | Petpooja, Korona | [G2 Petpooja](https://www.g2.com/products/petpooja-poss/reviews?qs=pros-and-cons), [Forbes Advisor](https://www.forbes.com/advisor/business/software/best-pos-system-for-small-business/) |
| Phone app weaker than desktop | Petpooja | [G2 Petpooja](https://www.g2.com/products/petpooja-poss/reviews?qs=pros-and-cons) |
| Runs on tablet only, not on a touchscreen laptop | Loyverse | [Capterra Loyverse](https://www.capterra.com/p/150632/Loyverse-POS/reviews) |
| Data lost with a lost tablet | Loyverse | [Capterra Loyverse](https://www.capterra.com/p/150632/Loyverse-POS/reviews) |
| Too many taps for a simple order ("six taps for a glass of wine"), tedious input | Servers and owners | [Medium](https://medium.com/@scottsally657/whats-the-most-annoying-thing-about-restaurant-pos-software-a-server-s-honest-take-ce100c1af54e), [RestaurantOwner 2022 survey](https://www.restaurantowner.com/public/2022-RestaurantOwnercom-Member-POS-Survey.cfm) |
| Fees, contracts, poor support | Square, Clover, Lavu, Shopify | [Forbes Advisor](https://www.forbes.com/advisor/business/software/best-pos-system-for-small-business/) |

A 2016 study found a better menu layout cut both time and key presses significantly ([ASU](https://keep-24.lib.asu.edu/node/141019)).

## How others handle screen sizes

| Product | Phone | Tablet or computer | Source |
|---|---|---|---|
| Square | Item grid, cart opens on Charge | Grid left, order always on the right, one Charge button | [Mobbin](https://mobbin.com/screens/8acf34b5-ee7f-4224-91c8-e4425e728680) |
| Fresha | n/a (web) | Side menu, grid middle, order panel right with "Continue to payment" | [Mobbin](https://mobbin.com/screens/45f24034-843e-467a-adf6-b4489e665a53) |
| Sweatpals | n/a (web) | Side menu, search and grid middle, cart panel right, Checkout at bottom | [Mobbin](https://mobbin.com/screens/7eae57a4-fe73-45de-a0a6-d83d56289617) |
| 7-Eleven | Grid with + on each tile, floating "View Basket" bar | n/a | [Mobbin](https://mobbin.com/screens/4a59b9ce-edb4-4f66-b61e-a49d391c1448) |
| Petpooja | Phone app, fewer features | Windows desktop; touchscreen view or keyboard view with item shortcodes | [Petpooja](https://www.petpooja.com/billing), [blog](https://blog.petpooja.com/glossary/quick-billing-shortcut/) |
| Shopify POS | Same app | Keyboard: Esc back, Cmd+F search, Cmd+Enter checkout, Cmd +/- quantity, arrows and Enter in lists and dialogs | [Shopify help](https://help.shopify.com/en/manual/sell-in-person/getting-started/keyboard-shortcuts) |
| Android guidance | Under 600 px compact | 600-839 medium, 840+ expanded; pick by window width, not device type | [Android](https://developer.android.com/develop/adaptive-apps/guides/use-window-size-classes) |

Indian counter software (Petpooja, Gofrugal, Marg) is Windows desktop first, so many cafe counters already have a PC or laptop ([our stack research](2026-12-15-competitor-tech-stacks.md)). The big-screen layout is a main use, not an extra.

## What this tells us

| Finding | What we do |
|---|---|
| Ease and training speed win reviews | Same look and same places on every screen size; one black button per screen stays |
| Owners hate jumping between screens | On big screens the order is always visible next to the items; no Review step |
| Too many taps is the top staff complaint | Count taps per sale and keep phone at today's count, big screens one fewer |
| Keyboard counters bill faster with typed codes | Type to search, Enter to charge, Esc to close, number keys for cash. No codes to learn |
| Tablet-only and phone-weaker-than-desktop are complaints | One app, every feature on every size |
| Slow at peak | Layout change is CSS plus one panel; no extra weight at the counter |
| Overwhelming first open | Setup stays a narrow, calm column on any screen |
| Lost tablet loses data | Backup stays the next big job after this |

Sources also read: [Square restaurant POS guide](https://squareup.com/ca/en/the-bottom-line/operating-your-business/what-is-pos-system-in-a-restaurant) (benefits and disadvantages: hard to learn, internet outages), [Forbes Advisor best POS 2026](https://www.forbes.com/advisor/business/software/best-pos-system-for-small-business/) (24 systems, Consumer Sentiment Index).
