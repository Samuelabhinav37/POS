# POS market research

2026-12-15. Scope: small shops, cafes, kirana, small restaurants. India first.

## Summary

1. The big Western POS tools (Square, Toast, Clover) win on polish but lose trust on fees, contracts, payout freezes and support. Toast is now being sued by the FTC over hidden fees.
2. Indian budget tools (Vyapar, Khatabook, myBillBook, Petpooja, Marg, Gofrugal) are cheap and GST-ready, but users call them cluttered, English-heavy, slow at the counter, full of paywall pop-ups and weak on support.
3. The most repeated complaints in about 90 negative reviews sampled: bad support (about 18), surprise pricing and paywalls (about 15), missing basic flows (about 14), bugs and sync loss (about 12), poor UI (about 8).
4. Nobody owns "calm, fast, any phone, works offline, honest price" for a small Indian counter. Loyverse is closest on simplicity but has no GST or UPI depth.
5. Recommended v1: a quick-service cafe or small retail counter, one sale screen, UPI QR + cash, GST bill, WhatsApp receipt, thermal print, offline-first, flat yearly price, no processing cut.

## Method

| Item | Detail |
|---|---|
| Facts | Official pricing and help pages where reachable |
| Sentiment | Google Play 2-star and 1-star reviews (pulled directly), Reddit threads, Capterra, Software Advice, Trustpilot, G2 snippets |
| Sample | About 90 negative reviews and threads read in full or in part |
| Limits | Counts are hand tallies from this sample, not a statistical survey. eats365 and Zoho POS had thin public reviews. Some Reddit pages were read through an API mirror |

## Products

### Square

| Item | Detail |
|---|---|
| Target | US/UK/AU small retail, cafes, services. Not sold in India |
| Hardware | Any phone (Tap to Pay), Square readers, own Register and Terminal |
| Price | Free plan, Plus $49/mo per location. Card fees 2.6% + 15c in person on Free ([pricing](https://squareup.com/us/en/pricing), [fees](https://squareup.com/help/us/en/article/5068-what-are-square-s-fees)) |
| Lock-in | Payments must run through Square |
| Offline | Offline card payments, must sync within 24 to 72 hours ([help](https://squareup.com/help/us/en/article/7777-process-card-payments-with-offline-mode)) |
| Praise | "Easy, integrates with everything, great reporting" ([r/smallbusiness](https://www.reddit.com/r/smallbusiness/comments/xsk0zf/square_pos_for_retail/)). "Easy to set up and use" ([r/smallbusiness](https://www.reddit.com/r/smallbusiness/comments/1kl99go/avoid_square_at_all_costs/)) |
| Hate | Account freezes and held funds ([r/smallbusiness](https://www.reddit.com/r/smallbusiness/comments/1c5j0yv/never_use_square/), [Play](https://play.google.com/store/apps/details?id=com.squareup&reviewId=2ebb307a-1883-4f7e-ad4e-ea77b3fbfd49): frozen after $28 of sales). Rising fees and no fee refund on returns ([Play](https://play.google.com/store/apps/details?id=com.squareup&reviewId=45be694c-aa52-4b6c-83ad-efb67cd6a2bc)). Tap to Pay failing ([Play](https://play.google.com/store/apps/details?id=com.squareup&reviewId=2726be6e-1f27-443f-9d12-3e5b58bb9ee4)). Bot-only support ([Play](https://play.google.com/store/apps/details?id=com.squareup&reviewId=c726db89-5f77-4e26-a306-8e884ffc3f88)). Glitchy for restaurants ([r/SquarePOS_Users](https://www.reddit.com/r/SquarePOS_Users/comments/1uq46bt/restaurant_owners_considering_square_pos_heres_my/)) |

### Toast

| Item | Detail |
|---|---|
| Target | US full-service and quick-service restaurants |
| Hardware | Own Android terminals and handhelds |
| Price | Starter Kit $0/mo software with pay-as-you-go processing, Point of Sale from $69/mo ([pricing](https://pos.toasttab.com/pricing)) |
| Lock-in | Processing tied to Toast, multi-year contracts |
| Offline | Offline card mode with per-payment limit ([docs](https://doc.toasttab.com/doc/platformguide/adminOfflineCCPayments.html)) |
| Praise | Long-time users report few problems ([r/ToastPOS](https://www.reddit.com/r/ToastPOS/comments/14pbgxx/experience_of_using_toast_pos/)). Strong handhelds and restaurant depth |
| Hate | FTC and 9 states sued in Oct 2026: hidden fees, $150 per remaining month to cancel, $85/mo while closed, a $0.99 diner fee without consent ([FTC](https://www.ftc.gov/news-events/news/press-releases/2026/10/ftc-states-take-action-against-toast-inc-over-hidden-unauthorized-fees-deceptive-subscription)). Bought hardware locked behind new subscriptions ([r/ToastPOS](https://www.reddit.com/r/ToastPOS/comments/1x0x6e8/im_a_restaurant_owner_and_im_so_tired_of_toast/)). Slow onboarding, documents re-submitted ([r/ToastPOS](https://www.reddit.com/r/ToastPOS/comments/1kjle5d/toast_pos_is_a_sham_i_wish_id_never_signed_up_to/)) |

### Clover

| Item | Detail |
|---|---|
| Target | US small retail and restaurants, sold through Fiserv and bank resellers |
| Hardware | Own Clover devices (Station, Mini, Flex, Go) |
| Price | Starter, Standard, Advanced plans; fees vary by business type ([pricing](https://www.clover.com/pricing)) |
| Lock-in | Reseller contracts and equipment leases |
| Praise | Good hardware; some owners find total cost near 1% of sales ([r/restaurateur](https://www.reddit.com/r/restaurateur/comments/1hi2vi5/clover_pos_hidden_fees/)) |
| Hate | Small cafe (30 sales a day) finds many monthly hidden fees; owners unaware of leases ([r/restaurateur](https://www.reddit.com/r/restaurateur/comments/1hi2vi5/clover_pos_hidden_fees/)). Funding delays and overcharges ([r/smallbusiness](https://www.reddit.com/r/smallbusiness/comments/1aqr8s1/cloverpos_fiserv_customers_are_you_having_issues/)). Fiserv securities suit over forced Clover migration ([Payments Dive](https://www.paymentsdive.com/news/fiserv-sued-over-clover-migration/754200/)) |

### Lightspeed

| Item | Detail |
|---|---|
| Target | Mid-size retail and restaurants, multi-location |
| Hardware | iPad first |
| Price | Retail Basic $89, Core $149, Plus $289 per month billed yearly ($109/$179/$339 monthly) ([pricing](https://www.lightspeedhq.com/pos/retail/pricing/), [breakdown](https://skuplugs.com/blog/how-much-does-lightspeed-r-series-and-lightspeed-x-series-cost/)) |
| Praise | Deep inventory and reporting; some praise human tech support ([Trustpilot](https://www.trustpilot.com/review/lightspeedhq.com)) |
| Hate | High cost for a small shop ([YouTube review](https://www.youtube.com/watch?v=3zyZPuTaqSY)). Support "unable to provide a workable solution"; dislike of AI support ([Trustpilot](https://www.trustpilot.com/review/lightspeedhq.com)). Broken commitments ([r/smallbusiness](https://www.reddit.com/r/smallbusiness/comments/14kulgn/lightspeed_pos_a_disappointing_experience_with/)) |

### Shopify POS

| Item | Detail |
|---|---|
| Target | Retailers who already sell online on Shopify |
| Hardware | iPhone, iPad, Android; Shopify reader ~$49, terminal ~$349 ([ecomm.design](https://ecomm.design/shopify-pos-review/)) |
| Price | Shopify plan (Basic $39/mo) plus POS Pro $89/mo per location ($79 yearly) ([askphill](https://askphill.com/blogs/blog/shopify-pos-whitepaper)) |
| Praise | One catalog and stock for web and shop; 24/7 chat |
| Hate | Per-location Pro fee on top of the store plan ([ecomm.design](https://ecomm.design/shopify-pos-review/)). Overkill if you have no web store |

### Loyverse

| Item | Detail |
|---|---|
| Target | Small cafes, bars, shops worldwide; popular in emerging markets |
| Hardware | Any Android or iOS phone/tablet; Bluetooth/LAN printers |
| Price | Free core. Employee management and Advanced inventory $25/mo each per store ([pricing](https://loyverse.com/en-us/pricing)). Free analytics limited to last 31 days ([home](https://loyverse.com/en-us)) |
| Praise | "Great interface layout. Easy to use and introduce for new team members" ([Capterra](https://www.capterra.com/p/150632/Loyverse-POS/)). POS on phone, tablet and computer |
| Hate | Shift cash close is manual ([Capterra](https://www.capterra.com/p/150632/Loyverse-POS/)). Can't add to an open ticket ([Play](https://play.google.com/store/apps/details?id=com.loyverse.sale&reviewId=9656cb23-2c2f-4b11-9ad5-347ccf20a883)). Stock not shown in sale search; back office needs internet ([Play](https://play.google.com/store/apps/details?id=com.loyverse.sale&reviewId=1abc83f5-05fc-4112-8fd5-f0abbc4f8480)). Sales missing from back office ([Play](https://play.google.com/store/apps/details?id=com.loyverse.sale&reviewId=e2cc0fbb-cd46-435d-974d-865547aea293)). Printer trouble ([Play](https://play.google.com/store/apps/details?id=com.loyverse.sale&reviewId=3c2aa64a-8f67-4bb1-9b5b-f87a4c79628f)). No WhatsApp share ([Play](https://play.google.com/store/apps/details?id=com.loyverse.sale&reviewId=ee69f08a-1467-4ecc-8519-5e5a92b43f16)). No GST invoice depth for India |

### Zoho POS (formerly Zakya)

| Item | Detail |
|---|---|
| Target | Indian small and mid retail, now restaurants and US |
| Hardware | Phone, tablet and desktop apps, Zoho-integrated |
| Price | India from ₹649/mo; extra users ₹99, registers ₹199 billed yearly ([pricing](https://www.zoho.com/en-in/pos/retail/pricing.html)). Plans Standard ₹649, Professional ₹1,299, Premium ₹2,099 monthly ([Software Advice](https://www.softwareadvice.com/retail/zakya-profile/)) |
| Praise | Clean modern UI, ties into Zoho Books and Inventory |
| Hate | Few public reviews yet. Price climbs with add-on users and registers. Not verified with user complaints in this pass |

### Petpooja

| Item | Detail |
|---|---|
| Target | Indian restaurants, cloud kitchens, cafes (market leader) |
| Hardware | Windows billing PC plus Android merchant and captain apps; card machine partners |
| Price | Core about ₹10,000/yr, Growth ₹20,000, Scale ₹40,000 ([pricing page](https://www.petpooja.com/poss/pricing), [Techjockey](https://www.techjockey.com/detail/petpooja-pos)) |
| Flows | KOT, tables, Swiggy/Zomato order sync, inventory, GST |
| Praise | "No issues since 3 years ... helpline number too" ([r/FoodEntrepreneurIndia](https://www.reddit.com/r/FoodEntrepreneurIndia/comments/1qzi59b/restaurant_owners_need_help/)). Capterra 4.6 ([Capterra](https://www.capterra.com/p/172163/Petpooja-Restaurant-Management-Platform/)) |
| Hate | "Very bad UX ... sizes of texts arbitrary, no way to close side menus" ([Play](https://play.google.com/store/apps/details?id=com.petpooja.billing&reviewId=ac5eb763-8d05-496d-9f07-7a4b8b4c7bd8)). Renewal higher than promised ([Play](https://play.google.com/store/apps/details?id=com.petpooja.billing&reviewId=138813ef-8460-47ae-8b2a-7ce7996abd55)). Support needs chasing ([Play](https://play.google.com/store/apps/details?id=com.petpooja.billing&reviewId=54470c94-389b-4323-bd03-9813aed68ad8)). New dashboard "outdated, not easy" ([Play](https://play.google.com/store/apps/details?id=com.petpooja.billing&reviewId=b6d3955a-038a-429e-9a99-0a79704b3d58)). Stock disappears ([r/Indianbusinesses](https://www.reddit.com/r/Indianbusinesses/comments/1rti402/my_honest_experience_with_vyapar_app_for_my/)) |

### Vyapar

| Item | Detail |
|---|---|
| Target | Indian traders, retail, distributors; billing + accounting |
| Hardware | Android, Windows desktop, iOS; 10M+ Play installs, 4.9 rating ([Play](https://play.google.com/store/apps/details?id=in.android.vyapar)) |
| Price | 1 yr desktop + mobile: Silver ₹3,999, Gold ₹4,299, Platinum ₹11,999 + GST ([price sheet](http://5.imimg.com/data5/SELLER/Doc/2026/2/583543317/HG/UA/FE/220311670/vyapar-billing-accounting-inventory-management-software-1-year-combo-gold-plan-dextop-mobile.pdf), [pricing](https://vyaparapp.in/pricing)) |
| Praise | "GST billing is much faster now and I can send invoices directly through WhatsApp" ([Software Advice](https://www.softwareadvice.com/accounting/vyapar-profile/reviews/)). 14 invoice formats; easy to learn |
| Hate | Counter speed: no Enter-to-select, mouse needed, WhatsApp invoice says "Balance Due" before cash is marked, UPI QR needs a Sale Order first ([r/Indianbusinesses](https://www.reddit.com/r/Indianbusinesses/comments/1rti402/my_honest_experience_with_vyapar_app_for_my/)). Gold pop-up blocks sync and editing ([Play](https://play.google.com/store/apps/details?id=in.android.vyapar&reviewId=eccc72ed-88f1-4458-ad92-74522f68e270), [Play](https://play.google.com/store/apps/details?id=in.android.vyapar&reviewId=f9f42ff7-2e90-49ca-acf5-63587e754bad)). Renewals 2 to 3x the intro price ([App Store](https://apps.apple.com/in/app/6478382307?see-all=reviews&platform=ipad)). One barcode, one price ([Play](https://play.google.com/store/apps/details?id=in.android.vyapar&reviewId=96dc4411-1988-4278-bf8f-915569345ced)). Split UPI + cash payments not recordable ([Play](https://play.google.com/store/apps/details?id=in.android.vyapar&reviewId=a7b735b3-91bc-4dd5-98eb-4877d466d551)). 14-minute support wait ([Play](https://play.google.com/store/apps/details?id=in.android.vyapar&reviewId=0b0acde1-f162-4430-aeb5-c267225eb8be)). "Too complex and English-heavy" for kirana owners ([r/indianstartups](https://www.reddit.com/r/indianstartups/comments/1sk4d47/i_built_a_billing_app_for_kirana_stores_in_hindi/)) |

### Gofrugal

| Item | Detail |
|---|---|
| Target | Indian retail chains, supermarkets, distribution, restaurants |
| Hardware | Windows desktop, cloud, Android apps |
| Price | Monthly or yearly cloud subscription, pause anytime; public page under maintenance ([pricing](https://www.gofrugal.com/plans-pricing.html)) |
| Praise | "Value for money ... simple and easy process"; some praise support ([Software Advice](https://www.softwareadvice.com/retail/gofrugal-pos-profile/reviews/), [Trustpilot](https://www.trustpilot.com/review/www.gofrugal.com)) |
| Hate | "Bad after sales customer support"; slow response on major issues ([Software Advice](https://www.softwareadvice.com/retail/gofrugal-pos-profile/reviews/)). Heavy ERP feel for a single counter |

### eats365

| Item | Detail |
|---|---|
| Target | Restaurants in Asia-Pacific, UK, US |
| Hardware | iPad and Android tablets, handhelds, kiosks |
| Price | From $59/mo ([Capterra](https://www.capterra.com/p/165705/Eats365/)) |
| Praise | Capterra 4.7 (42 reviews); cloud-based for quick and full service ([GetApp](https://www.getapp.com/retail-consumer-services-software/a/eats365/)) |
| Hate | Too few detailed public reviews to rank. Monthly USD pricing is high for India |

### myBillBook

| Item | Detail |
|---|---|
| Target | Indian SMB billing, GST, stock |
| Hardware | Android, iOS, web, desktop |
| Price | Diamond ₹2,599/yr, Platinum ₹2,999, Enterprise ₹4,999; POS billing only on Enterprise ([MobileAppDaily](https://www.mobileappdaily.com/product-review/mybillbook)) |
| Praise | "Simple and handles billing + stock together without much lag" ([r/IndiaBusiness](https://www.reddit.com/r/IndiaBusiness/comments/1r796xe/retail_store_billing_software_what_are_you_all/)) |
| Hate | Trustpilot "Poor"; experience changed after buying a 3-year plan ([Trustpilot](https://www.trustpilot.com/review/mybillbook.in)). The POS screen is locked to the top plan |

### Khatabook

| Item | Detail |
|---|---|
| Target | Kirana and micro shops; credit (udhar) ledger first, billing second |
| Hardware | Android phone; 100M+ installs ([Play](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook)) |
| Price | Free core with paid limits |
| Praise | Used for years by small owners; dead simple udhar tracking |
| Hate | Only 9 free entries ([Play](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&reviewId=a1c3b461-3456-473f-840e-aa8448237c03)). Won't open without internet ([Play](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&reviewId=13714dbe-da0f-4123-8a7a-b6b6952216d9)). Data lost when changing phone ([Play](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&reviewId=615c1526-bd08-4a19-98dd-4b3ba086b279)). Can't change entry date ([Play](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&reviewId=81e8f78c-e36f-4769-8642-6c890f2374b6)) |

### Marg ERP

| Item | Detail |
|---|---|
| Target | Indian pharmacies, distributors, FMCG retail |
| Hardware | Windows desktop, sold through local partners |
| Price | Per-licence via dealers (not public) |
| Praise | Some users report 10+ years of reliable billing ([Trustpilot](https://www.trustpilot.com/review/margcompusoft.com?page=2)) |
| Hate | "Feels like 90s software, bloated, outdated" ([r/IndiaBusiness](https://www.reddit.com/r/IndiaBusiness/comments/1t2upw5/marg_erp_is_sht_any_real_alternatives_for_medical/)). Partners don't answer; "complicated" ([Software Advice](https://www.softwareadvice.com/erp/marg-erp-9-plus-profile/reviews/), [Capterra](https://www.capterra.com/p/151832/Erp-Software-9/reviews/?page=2)) |

### Restroworks (Posist) and DotPe (Rista)

| Item | Restroworks | DotPe Rista |
|---|---|---|
| Target | Mid and large restaurant chains | Indian restaurants and cafes |
| Price | Quote only | Quote only |
| Praise | Prompt backend support ([Capterra](https://www.capterra.com/p/142877/Restroworks/reviews/?page=24)); 1,381 G2 reviews ([G2](https://www.g2.com/products/restroworks-restaurant-pos/reviews)) | QR ordering ecosystem |
| Hate | "Heavier on the pocket" ([Capterra](https://www.capterra.com/p/142877/Restroworks/reviews/?page=24)) | "Interface is a downgrade from Petpooja ... they don't spend on product" ([Play](https://play.google.com/store/apps/details?id=com.ristaapps.business&reviewId=fd6836d3-71c4-4979-86c6-161b95f94f34)). "More complicated than it needs to be" ([Play](https://play.google.com/store/apps/details?id=com.ristaapps.business&reviewId=134b68f5-96de-4b9b-9261-30ed7fd824ce)). Leaving at contract end ([Play](https://play.google.com/store/apps/details?id=com.ristaapps.business&reviewId=6887e546-20d3-4ec7-b02f-fa41168c9441)) |

### Cheap Play Store POS apps

| App | Installs | Note |
|---|---|---|
| Restaurant POS (aadhk) | 500K+, 4.5 | Bluetooth receipt takes about a minute ([Play](https://play.google.com/store/apps/details?id=com.aadhk.restpos&reviewId=09b28a50-f148-46bf-9dca-c3c5db42dee5)); client cannot find server ([Play](https://play.google.com/store/apps/details?id=com.aadhk.restpos&reviewId=8b5fe30a-1a17-475d-a2d1-8cccbe570624)) |
| Zobaze Restaurant POS | 100K+, 4.6 | No split bills ([Play](https://play.google.com/store/apps/details?id=com.zobaze.restaurant.pos&reviewId=678f4d7b-64e1-48e1-ba22-f1530ae6a31d)); non-English print shows garbage characters ([Play](https://play.google.com/store/apps/details?id=com.zobaze.restaurant.pos&reviewId=16ddf431-a791-42c0-8d96-80725a0672e7)) |
| GimBooks | 5M+, 4.7 | GST invoice app, listed in [Play search](https://play.google.com/store/search?q=myBillBook&c=apps&gl=IN) |
| Indie builds (KiranaBook ₹49/mo, BlinkBill ₹299) | New | Founders say existing apps are "too complex and English-heavy" ([r/indianstartups](https://www.reddit.com/r/indianstartups/comments/1sk4d47/i_built_a_billing_app_for_kirana_stores_in_hindi/), [r/POS](https://www.reddit.com/r/POS/comments/1x5mpda/i_built_a_29day_billing_app_for_indian_retail/)) |

## Comparison

| Product | Market | Price | Hardware | Offline | Best at | Worst at |
|---|---|---|---|---|---|---|
| Square | US/UK/AU SMB | Free, $49/mo + 2.6% | Any phone, own devices | Cards, 24-72 h | Setup and polish | Freezes, fees, support |
| Toast | US restaurants | $0 to $69+/mo + processing | Own Android | Cards, limited | Restaurant depth | Contracts, hidden fees |
| Clover | US SMB | Plans + reseller fees | Own devices | Partial | Hardware | Leases, opaque fees |
| Lightspeed | Mid retail | $89 to $289/mo | iPad | Partial | Inventory | Cost, support |
| Shopify POS | Online-first retail | $39 + $89/mo per location | Phone, iPad | Partial | Web + shop sync | Stacked fees |
| Loyverse | Global micro | Free + $25 add-ons | Any phone | Sales yes, back office no | Simplicity | Gaps, no GST depth |
| Zoho POS | India SMB retail | ₹649 to ₹2,099/mo | Phone, tablet, desktop | Claimed | Zoho suite | Cost per user/register |
| Petpooja | India restaurants | ₹10K to ₹40K/yr | Windows + Android | Yes (desktop) | KOT, aggregators | UX, renewals, support |
| Vyapar | India traders | ₹3,999 to ₹11,999/yr | Android, Windows | Yes | GST, accounting | Counter speed, paywalls |
| Gofrugal | India chains | Subscription, quote | Windows, cloud | Yes | Big retail ERP | Support, weight |
| eats365 | APAC restaurants | From $59/mo | iPad, Android | Claimed | Multi-region | Price for India |
| myBillBook | India SMB | ₹2,599 to ₹4,999/yr | Phone, web, desktop | Partial | Simple billing | POS on top plan only |
| Khatabook | India kirana | Free + limits | Android | No | Udhar ledger | Online-only, data loss |
| Marg | India pharma/FMCG | Dealer licence | Windows | Yes | Pharma depth | 90s UI, partner support |

## Pain themes

Tallied from about 90 negative reviews and threads cited above. One item can hit more than one theme.

| Rank | Theme | Count | Where it shows |
|---|---|---|---|
| 1 | Bad or slow support | ~18 | Vyapar, Petpooja, Square, Rista, Marg, Gofrugal, Zobaze, Lightspeed |
| 2 | Surprise pricing, paywall pop-ups, renewals, fees | ~15 | Toast (FTC), Clover, Square, Vyapar, Petpooja, Khatabook, Zobaze |
| 3 | Missing basic flows (split pay, open tickets, back-date, multi-barcode, credit limit) | ~14 | Vyapar, Loyverse, Zobaze, Khatabook |
| 4 | Bugs, update loops, sync or data loss | ~12 | Loyverse, Petpooja, Khatabook, Square, Vyapar |
| 5 | Cluttered, outdated or not-mobile UI | ~8 | Petpooja, Rista, Vyapar, Marg |
| 6 | Payout freezes and processor lock-in | ~5 | Square, Toast, Clover |
| 7 | Printer and hardware trouble | ~4 | Loyverse, aadhk, Zobaze |
| 8 | Needs internet | ~3 | Khatabook, Loyverse back office, supermarket owners asking for on-premise ([r/IndiaBusiness](https://www.reddit.com/r/IndiaBusiness/comments/1yewtmt/pos_software_for_supermarket/)) |
| 9 | English-only, regional print broken | ~3 | Zobaze, KiranaBook thread, aadhk |
| 10 | Data trust and privacy | ~3 | Vyapar iOS, Khatabook, kirana owners hiding revenue ([r/indianstartups](https://www.reddit.com/r/indianstartups/comments/1sk4d47/i_built_a_billing_app_for_kirana_stores_in_hindi/)) |

## UI and UX gaps in the low-end market

| Gap | Evidence | What good looks like |
|---|---|---|
| Counter speed ignored | Vyapar needs the mouse to pick an item ([thread](https://www.reddit.com/r/Indianbusinesses/comments/1rti402/my_honest_experience_with_vyapar_app_for_my/)); "speed during peak hours is most important" ([thread](https://www.reddit.com/r/IndiaBusiness/comments/1r796xe/retail_store_billing_software_what_are_you_all/)) | Type or tap, Enter adds, one key to charge |
| Desktop screens squeezed onto phones | Petpooja text sizes arbitrary, menus won't close ([Play](https://play.google.com/store/apps/details?id=com.petpooja.billing&reviewId=ac5eb763-8d05-496d-9f07-7a4b8b4c7bd8)) | Phone-first layout, big tap targets |
| Upsell pop-ups mid-sale | Vyapar Gold pop-up while adding a sale ([Play](https://play.google.com/store/apps/details?id=in.android.vyapar&reviewId=eccc72ed-88f1-4458-ad92-74522f68e270)) | Never interrupt a sale |
| Payment state confusion | Invoice says "Balance Due" before cash is marked ([thread](https://www.reddit.com/r/Indianbusinesses/comments/1rti402/my_honest_experience_with_vyapar_app_for_my/)) | Receipt only sent after payment is picked |
| Split payment missing | UPI + cash on one bill not recordable ([Play](https://play.google.com/store/apps/details?id=in.android.vyapar&reviewId=a7b735b3-91bc-4dd5-98eb-4877d466d551)) | Split as a normal step |
| Dashboards over-stuffed | Play listings for Vyapar and Petpooja show dense multi-colour tiles and long side menus ([Vyapar](https://play.google.com/store/apps/details?id=in.android.vyapar), [Petpooja](https://play.google.com/store/apps/details?id=com.petpooja.billing)) | One number for today, one list |
| English-first | "Too complex and English-heavy" ([thread](https://www.reddit.com/r/indianstartups/comments/1sk4d47/i_built_a_billing_app_for_kirana_stores_in_hindi/)) | Hindi and regional UI and receipts |
| Brittle printing | Garbage characters for non-English; minute-long Bluetooth prints ([Play](https://play.google.com/store/apps/details?id=com.zobaze.restaurant.pos&reviewId=16ddf431-a791-42c0-8d96-80725a0672e7), [Play](https://play.google.com/store/apps/details?id=com.aadhk.restpos&reviewId=09b28a50-f148-46bf-9dca-c3c5db42dee5)) | Render receipt as image for 58/80 mm printers |

## Opportunities

### Where to win

| Area | Stance |
|---|---|
| First business | Quick-service cafe, tea/juice stall, bakery or small retail counter. Same flow: pick items, take UPI or cash, print or WhatsApp a bill. Full-service restaurants (tables, KOT, aggregators) come later; Petpooja is strong there |
| Device | Any Android phone or tablet first, then web/desktop. No own hardware |
| Offline | Offline-first. Sales, catalog and receipts work with no network; sync when back. Show sync state quietly |
| Pricing | Flat yearly price, shown in full, no processing cut, same renewal price, no feature pop-ups during a sale. A free tier with a sale cap is fine |
| Payments | Dynamic UPI QR on screen and on the bill. Small merchants up to ₹1 lakh/month UPI pay zero MDR ([NPCI](https://www.npci.org.in/uploads/FA_Qs_Merchant_Discount_Rate_MDR_on_Select_UPI_P2_M_Transactions_58dba1d39e.pdf)); UPI ran about 24.7 billion transactions in Nov 2026 ([NPCI](https://www.npci.org.in/product/upi/product-statistics)) |
| Data trust | Data stays on the device by default; backup is opt-in and clear. Export anytime |
| Support | WhatsApp support with a real reply time. It is the top complaint in the whole market |

### Minimal v1 scope

| Flow | Must do |
|---|---|
| Sell | Item grid + search, quantity, discount, hold and resume a bill |
| Pay | Cash, UPI QR, split cash + UPI, mark paid before receipt |
| Bill | GST invoice (GSTIN, HSN, CGST/SGST), or plain bill for non-GST shops |
| Receipt | WhatsApp share, 58/80 mm thermal print (Bluetooth/USB), PDF |
| Catalog | Add item in one screen, price, tax, optional stock count, barcode scan by camera |
| Day | Today's total, cash vs UPI, day close with cash count |
| Language | English + Hindi at launch, receipts too |
| Staff | One owner PIN, optional cashier PIN. No roles matrix |

### Deliberately left out of v1

| Left out | Why |
|---|---|
| Accounting, ledgers, journal entries | Vyapar and Tally own it; it bloats the counter |
| Tables, KOT, aggregator sync | Restaurant phase two |
| Loyalty, marketing SMS | Upsell noise |
| Multi-store, godowns, e-way bills, e-invoice | Bigger businesses |
| Card processing | Avoids lock-in; UPI covers the small counter |
| Ads in the app | Breaks the calm style |

### Gentle Monster style applied to a POS

| Rule | Counter meaning |
|---|---|
| Big object, small caption | Bill total huge; item name and qty small |
| One black button | "Charge" is the only black button on the sale screen |
| Outline pill chips | Categories, payment type, discount presets |
| +/− accordion rows | Item rows open for qty, note, discount |
| Frosted modal | Payment sheet and UPI QR |
| Stacked full-width buttons | Payment sheet: UPI, Cash, Split |
| #F3F4F6 page, #111 ink, 50% quiet ink | High contrast for bright shops; no colour except real meaning (unpaid, offline) |
| Plain short copy, no full stops | "Paid", "Print", "Send on WhatsApp" |

## Open questions

| Question | Why it matters |
|---|---|
| Cafe counter or kirana/retail first? | Changes catalog size, barcode need and stock depth |
| Android app, web app, or both at launch? | Reddit founders say shop owners won't use a website ([thread](https://www.reddit.com/r/indianstartups/comments/1sk4d47/i_built_a_billing_app_for_kirana_stores_in_hindi/)) |
| Price point: ₹999/yr, ₹1,999/yr, or free with a cap? | Indian tools sit at ₹2,600 to ₹12,000/yr |
| Cloud backup by default or opt-in? | Trust versus data-loss risk |
| Udhar (credit) ledger in v1? | Kirana owners depend on it; cafes don't |
| Which languages after Hindi? | Depends on first city |
| Does Kai appear in POS? | Fits Moat and Cluster; must not slow the counter |
| Any GST e-invoice need for target shops? | Only above turnover thresholds; likely out of v1 |
