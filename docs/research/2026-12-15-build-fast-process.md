# Build-fast process research

Date: 2026-12-15. Scope: how real companies shipped POS, billing and ledger apps fast, and what a 1-2 person team (founder-designer plus an AI coding agent) should copy for POS.

## Summary

1. Every Indian winner started with one tiny job done well: Khatabook shipped a 2-feature ledger after about 3 months; OkCredit started with one kirana; Vyapar was built nights and weekends by 2 people.
2. The first real install always breaks something: Toast's first restaurant crashed in 20 minutes; Petpooja's hard part was printers, paper and bad internet. Pilot early, on real counters.
3. Big UI changes lose small-shop users: Khatabook saw drop-off after a large redesign and switched to small, incremental changes.
4. Growth compounded through word of mouth, vernacular video and WhatsApp, then resellers; paid ads came later.
5. For us: 12 weeks, thin slices, weekly shop visits, 10-20 pilot shops, and a Play closed test started by week 9 because Google needs 12 testers for 14 days.

## Method

| Step | What |
|---|---|
| Sources | Company blogs, founder interviews, official docs and pricing pages, news (YourStory, Mint, TechCrunch, Business Insider) |
| Rule | Every claim has a link. "Unverified" means only a secondary or weak source was found. "Not found" means no public source |
| Inputs | [plan.md](../plan.md), [audit and plan](../2026-12-15-audit-and-plan.md), [engineering breakdown](2026-12-15-pos-engineering-breakdown.md), [market](2026-12-15-pos-market.md) |

## Case studies

| Company | First version | Time | Team | What they cut | First users | Lesson |
|---|---|---|---|---|---|---|
| Khatabook | Ledger with 2 features: customer list and transaction list, plus login, backup, SMS ([YourStory](https://yourstory.com/2021/08/product-roadmap-fintech-startup-khatabook-10-million-msme-users)) | About 3 months; launched January 2019 ([YourStory](https://yourstory.com/2021/08/product-roadmap-fintech-startup-khatabook-10-million-msme-users)) | 5 co-founders, earlier pivot from Kyte.ai ([YourStory](https://yourstory.com/2021/08/product-roadmap-fintech-startup-khatabook-10-million-msme-users)) | Payments, staff, invoicing all came later; kept the notebook look of the bahi khata | Word of mouth; about 60k organic merchants early (unverified, [Medium](https://medium.com/@parigoel209/how-khatabook-attained-10-million-downloads-in-record-time-f486d65cc117)). 10M downloads within 18 months ([Business Insider](https://www.businessinsider.com/khatabook-early-market-leader-in-digital-bookkeeping-in-india-2020-11)) | Copy the paper habit. A big UI change made users think "it's not the same app" and drop off ([YourStory](https://yourstory.com/2021/08/product-roadmap-fintech-startup-khatabook-10-million-msme-users)) |
| OkCredit | Credit, payment, return. Hindi and English only ([SaaSworthy interview](https://www.saasworthy.com/blog/interview-with-harsh-pokharna-co-founder-and-ceo-okcredit)) | Founded early 2017 ([Mint](https://www.livemint.com/companies/start-ups/how-okcredit-scaled-to-5-mn-active-merchants-using-its-free-digital-ledger-app-1565780925396.html)); build time not found | Not found | Everything except the credit entry | Their own grocery shop. Founders made daily reports so the owner could check the app against his paper book ([SaaSworthy](https://www.saasworthy.com/blog/interview-with-harsh-pokharna-co-founder-and-ceo-okcredit)) | Run paper and app side by side until the owner trusts it. 5M active merchants by Aug 2019 ([Mint](https://www.livemint.com/companies/start-ups/how-okcredit-scaled-to-5-mn-active-merchants-using-its-free-digital-ledger-app-1565780925396.html)) |
| Vyapar | Simple billing and accounting app; first user was the founder's cousin's furniture unit ([WestBridge](https://westbridgecap.com/people/founder/sumit-agarwal)) | Built nights and weekends in 2016 ([YourStory](https://yourstory.com/smbstory/msme-accounting-software-gst-bengaluru-vyapar)) | 2 co-founders learning Android, then 3; under 5 staff for 6 months on ₹8 lakh savings ([YourStory](https://yourstory.com/smbstory/msme-accounting-software-gst-bengaluru-vyapar)) | No cloud dependency: "works with or without the internet" ([YourStory](https://yourstory.com/smbstory/msme-accounting-software-gst-bengaluru-vyapar)) | Organic downloads; 1M downloads and ₹3 crore revenue in 3 years ([YourStory](https://yourstory.com/smbstory/msme-accounting-software-gst-bengaluru-vyapar)) | "Even a 10th grade pass should be able to use it." Hardest part was trust: owners wanted data on paper |
| Petpooja | Free restaurant POS: works with all printers, prints fast, online and offline, owner dashboard ([Digicorp](https://medium.com/code-to-craft/we-helped-petpooja-build-a-venture-bb4548463f69)) | Founded 2011 as delivery; pivoted to POS 2013 ([Digicorp](https://medium.com/code-to-craft/we-helped-petpooja-build-a-venture-bb4548463f69)) | Not found; agency built the first back end for sweat equity | Price (free at first) | Restaurants they already served as a delivery service | Hard part was service: "different printers, paper types, dismal internet connectivity, biller adoption." Free product had no revenue until a marketplace model ([Digicorp](https://medium.com/code-to-craft/we-helped-petpooja-build-a-venture-bb4548463f69)) |
| Toast | Consumer pay-at-table app, failed; then full restaurant POS ([Wikipedia](https://en.wikipedia.org/wiki/Toast,_Inc.)) | Started 2011 ([Toast history](https://medium.com/@rohit_84770/toast-inc-pivot-growth-ipo-and-beyond-7b383a163394)) | 3 co-founders | The consumer app itself | Restaurants in Boston they talked to while the first idea failed ([Guy Raz](https://guyraz.substack.com/p/his-first-idea-failed-in-20-minutes)) | Listen for the problem owners care about. First install crashed within 20 minutes ([Guy Raz](https://guyraz.substack.com/p/his-first-idea-failed-in-20-minutes)) |
| Square | Card reader plugged into a phone; first readers were "completely analog" ([Product Habits](https://producthabits.com/how-square-became-a-30-billion-company-by-reimagining-payments/)) | Founded Feb 2009 ([timeline](https://timelines.issarice.com/wiki/Timeline_of_Square)), announced Dec 2009 ([Wikipedia](https://en.wikipedia.org/wiki/Square_(financial_services))) | Team size not found | Merchant account paperwork | McKelvey's own glass business could not take a card sale ([Product Habits](https://producthabits.com/how-square-became-a-30-billion-company-by-reimagining-payments/)) | Founder's own pain; hand-built prototype (unverified, [X post](https://x.com/tomaldertweets/status/1801221772987003301)) |
| Shopify POS | iPad POS tied to the online store, launched 12 Aug 2013 ([Shopify](https://www.shopify.com/news/shopify-launches-revolutionary-point-of-sale-system)) | Not found | Not found | Stand-alone use: it was for existing Shopify merchants | Existing online merchants | Sell to people you already serve. Built on an existing catalog |
| Loyverse | Free POS on any phone; paid add-ons for staff and stock ([pricing](https://loyverse.com/en-us/pricing)) | Not found | Not found | Paid core; charges only for add-ons | Not found | Free core plus paid modules works for tiny shops worldwide (business model only, history unverified) |
| Dukaan | Online store builder for shops | 48 hours for v1 (unverified, [LinkedIn](https://www.linkedin.com/posts/vedanti-kohli-03225b199_suumitshah-dukaansuccess-30secondstartup-activity-7314675231413940224-cMUE)); launched 2020 ([PR Newswire](https://www.prnewswire.com/in/news-releases/dukaan-an-app-to-save-indian-businesses-in-covid-19-lockdown-876177558.html)) | 2 founders (unverified) | Everything but store setup | Lockdown sellers; 150k stores in 20 days (unverified, [Prezi](https://prezi.com/p/ralobgk9_u0q/sumit-shah-dukaan-app/)) | Timing plus a 30-second setup. Numbers are self-reported |
| BharatPe | One interoperable UPI QR, zero MDR, launched 2018 ([BharatPe](https://bharatpe.com/presslisting/press-release/bharatpe-becomes-profitable-ushers-in-a-deeper-durable-turnaround)) | Not found | Not found | Card hardware | Not found | One thing every shop needed (accept any UPI app) for free; lending came later |
| DotPe | QR ordering and payments for merchants; founded March 2020 by ex-PayU team ([PR Newswire](https://www.prnewswire.com/in/news-releases/offline-to-online-merchant-platform-dotpe-secures-27-5-million-series-a-funding-from-payu-info-edge-ventures-and-google-835406994.html)) | Not found | Not found | Not found | Not found | Experienced payments team, launched into a lockdown need |
| Zoho (Zakya) | Retail POS for small and mid stores, ₹649 a month, launched Feb 2024 ([Business Standard](https://www.business-standard.com/companies/news/zoho-launches-pos-solution-called-zakya-for-small-medium-enterprises-124022700526_1.html)) | Not found | A new division inside Zoho | Not found | Zoho's existing SMB base | Large firms enter with paid plans; free tiers stay open for us |
| Zomato for Business | Restaurant owner app; v1 "focused on decluttering", fewer taps ([Zomato](https://medium.com/zomato-technology/how-user-research-is-helping-us-design-zomato-for-business-336edd565938)) | Not found | Small PM-designer team | Two of three owner personas, on purpose | Owners met in Delhi-NCR ([Zomato](https://medium.com/zomato-technology/how-user-research-is-helping-us-design-zomato-for-business-336edd565938)) | Pick one owner type first. One owner reviews the day at 11 pm: design for that moment |
| Swiggy partner app | Not found | Not found | Not found | Not found | Not found | No public build story found |

## Process frameworks

| Framework | What | Fits us? | Cost |
|---|---|---|---|
| Shape Up ([Basecamp](https://basecamp.com/shapeup)) | Fixed time, variable scope. Shape a pitch, bet on it, build for a cycle, then cool-down | Yes, shrunk: 2-week cycles with a 2-day cool-down. Fixed time stops endless polish | Low: a 1-page pitch per cycle. Teams find cool-downs hard to fill ([Mind the Product](https://www.mindtheproduct.com/7-lessons-from-trialling-basecamps-shape-up-methodology/)) |
| Lean MVP ([Lean Startup Co.](https://leanstartup.co/resources/articles/what-is-an-mvp/)) | Smallest version that gives the most learning | Yes. Our MVP is step 2 "Sell" in plan.md | Low |
| Concierge MVP ([Ries, Food on the Table](http://www.startuplessonslearned.com/2011/01/case-study-ux-design-and-food-on-table.html)) | Do the service by hand for the first customers | Yes, for setup: we enter items and set the printer for each pilot shop | Founder time, about 2 hours a shop |
| Wizard of Oz | Product looks automatic, a human does it behind | Partly: GST summary to the CA can be sent by hand before it is automated | Founder time |
| Do things that don't scale ([Paul Graham](https://www.paulgraham.com/ds.html)) | Recruit users by hand; install on the spot ("Collison installation") | Yes. This is the pilot playbook below | Founder time |
| Design sprint ([GV](https://www.gv.com/sprint/)) | 5 days: map, sketch, decide, prototype, test with 5 customers | Only the Friday part: test mockups with 5 owners. Full sprint is a group method | 1 day for tests |
| 5-user tests ([NN/g](https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/)) | Small rounds find most problems; several small rounds beat one big one | Yes, every 2 weeks | 3 to 5 shop visits |
| Continuous discovery ([Teresa Torres](https://www.producttalk.org/getting-started-with-discovery/)) | Weekly touchpoints with customers by the team that builds | Yes: one shop visit or call a week, always | 2 to 3 hours a week |
| Jobs to be Done ([HBR](https://hbr.org/2016/09/know-your-customers-jobs-to-be-done)) | Ask what job the customer hires the product for | Yes, as interview questions: "what did you use before, what made you switch" | Low |
| RICE ([Intercom](https://www.intercom.com/blog/rice-simple-prioritization-for-product-managers)) | Reach x Impact x Confidence / Effort | Light: only for the backlog after launch. Before launch, plan.md order wins | Low, but false precision with 10 users |
| ICE | Impact, Confidence, Ease | Skip; RICE or plain judgement is enough | Low |
| Trunk-based development ([site](https://trunkbaseddevelopment.com/)) | Short-lived branches merged to main often; very small teams may commit to trunk | Yes, with small PRs per slice | Low |
| Feature flags ([TBD](https://trunkbaseddevelopment.com/feature-flags/)) | Ship code turned off; turn on per shop | Yes. Our modules are already switches; reuse them as flags | Low; no paid flag service needed |
| Weekly release train | Fixed release day | Yes, after pilot starts: release Monday morning, never on a busy evening | Low |
| Dogfooding ([Wikipedia](https://en.wikipedia.org/wiki/Eating_your_own_dog_food)) | Use your own product | Yes: run a fake shop on our own phone daily from week 3 | Low |

## Field research with shop owners

| Practice | Who did it | How we copy it |
|---|---|---|
| Side by side with paper | OkCredit made daily reports so the owner could check against his book ([SaaSworthy](https://www.saasworthy.com/blog/interview-with-harsh-pokharna-co-founder-and-ceo-okcredit)) | First week in each pilot shop: owner keeps the paper bill book; we compare at close |
| Copy the paper format | Khatabook kept the notebook look ([YourStory](https://yourstory.com/2021/08/product-roadmap-fintech-startup-khatabook-10-million-msme-users)) | Bill and Day screens read like the shop's own book |
| Weekly contact | Khatabook PMs and designers talk to users weekly; owners "open to long conversations" ([YourStory](https://yourstory.com/2021/08/product-roadmap-fintech-startup-khatabook-10-million-msme-users)) | One visit a week, one call a week |
| Personas from visits | Zomato met owners in Delhi-NCR, picked one persona ([Zomato](https://medium.com/zomato-technology/how-user-research-is-helping-us-design-zomato-for-business-336edd565938)) | Pick cafe owner first; kirana second; salon later |
| Vernacular early | Khatabook added 13 languages early ([YourStory](https://yourstory.com/2021/08/product-roadmap-fintech-startup-khatabook-10-million-msme-users)); OkCredit began in Hindi and English ([SaaSworthy](https://www.saasworthy.com/blog/interview-with-harsh-pokharna-co-founder-and-ceo-okcredit)) | Start Hindi + English, like OkCredit. Add the pilot city's language next |
| Video tutorials | Vyapar runs Hindi how-to videos on YouTube ([channel](https://www.youtube.com/@VyaparApp)) | 60-second phone-shot clips, one task each, in Hindi |
| Influencer video | Khatabook used about 250 creators in 15 languages on TikTok (unverified, [Medium](https://medium.com/@parigoel209/how-khatabook-attained-10-million-downloads-in-record-time-f486d65cc117)) | Later. Not in the 12 weeks |
| Resellers | Petpooja reseller program ([Petpooja](https://www.petpooja.com/poss/reseller-program)); Tally has "thousands of authorised partners" ([Tally](https://tallysolutions.com/business-guides/how-to-choose-the-right-tallyprime-partner/)) | After launch; test 1 printer shop as a reseller |
| Test on the real printer | Petpooja's pain was printers and paper ([Digicorp](https://medium.com/code-to-craft/we-helped-petpooja-build-a-venture-bb4548463f69)) | Buy the 2 most common printers in the pilot market; test every release on them |

## Proposed 12-week build and pilot plan

Maps to the milestones in the [engineering breakdown](2026-12-15-pos-engineering-breakdown.md#build-order). Each week ends with a demo. Pilot shops join in waves so problems surface before scale.

| Week | Build | Test | Field | Metric to watch |
|---|---|---|---|---|
| 1 | M0 shell, PWA install; M1 pricing engine | 50 golden carts pass | Visit 5 shops with round-5 mockups on a phone; 5-user test | Mockup tasks done without help: 4 of 5 |
| 2 | M2 local DB, Items, Sell grid, cart | Reload keeps data; cart on a 3 GB phone | Shortlist 10 pilot shops; buy 2 printers they use | Tap count to charge (target 2) |
| 3 | M3 cash, UPI QR, split, Done | QR opens in GPay and PhonePe with right amount | Dogfood: our own fake shop, 20 bills a day | Bills without error in dogfood |
| 4 | M4 bills, refunds; M5 printing, WhatsApp share | Hindi bill prints on both printers | Show printed bill to 3 owners | Print success rate |
| 5 | M6 day close, CSV | Close day matches a hand count | Pilot wave 1: 2 shops. We set up items by hand (concierge) | Time to first bill per shop |
| 6 | Fix list from wave 1; M7 presets (cafe, kirana) | Cafe and kirana show different Sell screens | Visit wave 1 twice; paper book side by side | Bills per day per shop |
| 7 | M8 PINs, owner gate | Cashier can't refund | Pilot wave 2: +3 shops (5 total) | D7 retention of wave 1 |
| 8 | M9 account, backup, restore | Restore onto a new phone, nothing lost | Ask wave 1 for 2 referrals each | Backup success rate |
| 9 | M9 sync between 2 phones; Play wrapper (if chosen) | 2 phones offline, reconnect, no double bills | Pilot wave 3: +5 (10 total). Start Play closed test with 15+ testers | Sync failures per shop per day |
| 10 | M10 only Udhar, Stock, Barcode (rest after launch) | Kirana flow end to end | WhatsApp group with all pilot owners | Support messages per shop per week |
| 11 | M11 speed pass; Hindi copy review | Budgets met on a 3 GB phone | Wave 4: up to 20 shops; record 5 Hindi clips | Crash-free sessions |
| 12 | Pricing live; Play production (14-day test done) | Paid plan unlock works offline | Ask every shop past 300 bills to pay | Free-to-paid conversion; D30 of wave 1 |

Play note: new personal developer accounts must run a closed test with at least 12 testers opted in for 14 days before production ([Google](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)). Pilot owners and their staff can be those testers. Start by week 9.

Cut to fit 12 weeks: Batch, Serial, Tables + KOT, Appointments, Tips move after launch. Salon waits.

## Pilot recruitment playbook

| Step | What | Why |
|---|---|---|
| 1. Pick one area | One market street or two adjacent lanes | Visits stay cheap; owners know each other, so referrals work. Word of mouth is strong in MSME retail ([YourStory](https://yourstory.com/2021/08/product-roadmap-fintech-startup-khatabook-10-million-msme-users)) |
| 2. Pick shop types | 6 cafes or tea stalls, 8 kiranas, 4 others (bakery, stationery) | Matches the two presets built first |
| 3. Fit criteria | Android phone at the counter, 30+ bills a day, owner present most days, uses UPI QR already | Enough volume to see problems; owner can decide |
| 4. Warm sources first | Own contacts, the family's shops (like Vyapar), the shop we buy from (like OkCredit), our CA's clients, the local printer and phone repair shop | Trust beats cold visits |
| 5. Cold visits | Go at 3 to 5 pm, the quiet hours. Show the phone, not a pitch | Owners are busy at open and close |
| 6. The offer | Free paid plan for one year; we set up items for them; we fix bugs within a day | Concierge setup removes the biggest barrier |
| 7. The ask | Use it for every bill for 2 weeks, keep the paper book the first week, one 15-minute chat a week | Side by side builds trust ([SaaSworthy](https://www.saasworthy.com/blog/interview-with-harsh-pokharna-co-founder-and-ceo-okcredit)) |
| 8. Install on the spot | Set up on their phone right then ([Paul Graham](https://www.paulgraham.com/ds.html)) | "Later" means never |
| 9. Consent | Written note: what data we see, that bills stay theirs, how to leave | Shops fear sharing data ([YourStory](https://yourstory.com/smbstory/msme-accounting-software-gst-bengaluru-vyapar)) |
| 10. Support | One WhatsApp Business number; one group for all pilot owners | Free app has quick replies and lists ([WhatsApp FAQ](https://faq.whatsapp.com/653415899610349)) |
| 11. Waves | 2, then 5, then 10, then 20 shops | Fix before you scale |
| 12. Exit | Export of all bills as CSV if they leave | Keeps trust and reputation |

Expect drop-outs. Plan on recruiting 1.5 times the target (our estimate, no source).

## First-90-day metrics

| Metric | Definition | Target | Benchmark |
|---|---|---|---|
| Activation | Shop makes its first real bill | 80% of installs within 1 day | Our target; no public POS benchmark found |
| Time to first bill | Install to first paid bill | Under 10 minutes; plan.md says sell within 2 minutes of setup | Our target |
| Bills per day | Median per active shop | 30+ (matches pilot criteria) | Our target |
| D7 shop retention | Share of shops billing on day 7 | 70% | No public POS number found |
| D30 shop retention | Share of shops billing on day 30 | 60% | SMB SaaS 6-month user retention: 60% good, 80% great ([Lenny](https://x.com/lennysan/status/1277620704146423809)) |
| Offline sync failures | Ops that fail to sync after reconnect | 0 lost bills; under 1 retry per shop per day | Our target; lost bills are a legal problem |
| Crash-free sessions | Sessions not ended by a crash ([Sentry](https://docs.sentry.io/product/releases/health/)) | 99.9% | Google Play bad behaviour: 1.09% user-perceived crash rate, 0.47% ANR ([Android vitals](https://developer.android.com/google/play/vitals)); 99.9%+ crash-free users for mature apps (unverified, [blog](https://www.theusefulapps.com/news/crash-free-mobile-apps-crashlytics-sentry)) |
| Print success | Bills printed on first try | 98% | Our target |
| Support tickets | Messages per shop per week | Under 1 by week 12 | Our target |
| Free-to-paid | Shops paying within 6 months | 3 to 5% overall; higher among shops past 300 bills | Self-serve freemium: 3-5% good, 6-8% great ([Lenny](https://www.lennysnewsletter.com/p/what-is-a-good-free-to-paid-conversion)) |

## Go-to-market that compounds

| Channel | Evidence | Use for POS |
|---|---|---|
| Word of mouth | Khatabook: works "exceptionally well" in MSME retail ([YourStory](https://yourstory.com/2021/08/product-roadmap-fintech-startup-khatabook-10-million-msme-users)); Vyapar grew on organic downloads ([YourStory](https://yourstory.com/smbstory/msme-accounting-software-gst-bengaluru-vyapar)) | Every bill shared on WhatsApp carries a small "Made with POS" line (owner can turn off) |
| WhatsApp | OkCredit sends a message to the customer for each credit entry ([Mint](https://www.livemint.com/companies/start-ups/how-okcredit-scaled-to-5-mn-active-merchants-using-its-free-digital-ledger-app-1565780925396.html)) | WhatsApp bills are the viral loop; customers who own shops see the app |
| YouTube Hindi tutorials | Vyapar's channel ranks for "how to make GST bill" ([YouTube](https://www.youtube.com/@VyaparApp)) | One clip per task; title is the search phrase |
| Vernacular | Khatabook 13 languages early ([YourStory](https://yourstory.com/2021/08/product-roadmap-fintech-startup-khatabook-10-million-msme-users)) | Hindi first, then pilot language |
| Short video creators | Khatabook TikTok and creators (unverified, [Medium](https://medium.com/@parigoel209/how-khatabook-attained-10-million-downloads-in-record-time-f486d65cc117)) | After product fit |
| Resellers and dealers | Petpooja resellers ([Petpooja](https://www.petpooja.com/poss/reseller-program)); Tally's partner network ([Tally](https://tallysolutions.com/business-guides/how-to-choose-the-right-tallyprime-partner/)) | Printer and phone shops earn a share of the ₹1,499 |
| CAs | Vyapar: "Chartered accountants often force businesses to use Tally" ([YourStory](https://yourstory.com/smbstory/msme-accounting-software-gst-bengaluru-vyapar)) | Make the monthly GST export the CA's favourite file; CAs recommend tools |
| Play Store ASO | Localized store listing experiments in up to 5 languages ([Google](https://support.google.com/googleplay/android-developer/answer/12053285?hl=en)) | Hindi listing; test screenshots of the Sell screen vs the bill |
| Free core | Vyapar free mobile, paid desktop ([YourStory](https://yourstory.com/smbstory/msme-accounting-software-gst-bengaluru-vyapar)); Loyverse free core ([pricing](https://loyverse.com/en-us/pricing)) | 300 free bills a month already fits this |

## Tools

| Job | Tool | Free tier | Pick |
|---|---|---|---|
| Design | Figma | Free Starter plan (limits not checked) | Keep HTML mockups as source; Figma only for share-outs |
| UI references | Mobbin | Already in use | Yes |
| Prototype on real phones | Mockup HTML on a cheap Android | Free | Yes; better than any desktop tool for counter tests |
| Remote user tests | Maze | 1 study a month ([Maze](https://maze.co/pricing/)) | No. Owners won't do remote tests |
| Recorded sessions | Lookback | 5 free sessions, then $35 a month ([Lookback](https://www.lookback.com/pricing)) | No. Use in-person visits with phone screen recording |
| Product analytics | PostHog | 1M events, 5k web and 2.5k mobile recordings a month ([PostHog](https://posthog.com/docs/billing/what-you-pay-for-per-recording)) | Yes: analytics, replays and flags in one. Queue events offline |
| Product analytics alt | Mixpanel | 1M events, 10k replays a month ([Mixpanel](https://mixpanel.com/pricing/)) | Backup choice |
| Session replay | Microsoft Clarity | Free, no traffic limits ([Clarity](https://clarity.microsoft.com/)) | Optional for the website only |
| Crashes and errors | Sentry | 1 user, 5,000 errors a month ([summary](https://fixter.dev/blog/sentry-pricing), [pricing](https://sentry.io/pricing/)) | Yes |
| App quality | Play Console Android vitals | Free ([Google](https://developer.android.com/google/play/vitals)) | Yes, once on Play |
| Feedback | WhatsApp Business app | Free: quick replies, lists, broadcasts ([guide](https://chatmitra.com/blog/whatsapp-business-features/)) | Yes |
| Feedback board | Canny | Free plan exists ([Canny](https://help.canny.io/en/articles/9131812-canny-s-billing-plans)) | No. Owners won't use a web board |
| Support at scale | WhatsApp Business Platform API | Per message; India utility about $0.0014 (secondary, [rate summary](https://reflektlab.ai/blog/whatsapp-business-api-pricing/), [Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)) | Later, for receipts and reminders |
| Support alt | Intercom | Paid (not checked) | No. Wrong channel for Indian shops |
| Roadmap and issues | GitHub Issues + Projects | Free (not checked) | Yes; lives next to the code and the agent can read it |
| Roadmap alt | Linear | Free: 250 issues, 2 teams ([Linear](https://linear.app/pricing)) | No need yet |
| Docs | Markdown in repo docs/ | Free | Yes (already used) |
| Release notes | One WhatsApp broadcast + in-app "What's new" line | Free | Yes; short, in Hindi |
| Testing tracks | Play closed testing | Free; required for new personal accounts ([Google](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)) | Yes, from week 9 |

## AI-assisted development

| Practice | Source | How we use it |
|---|---|---|
| Explore, plan, code, commit | Anthropic: asking Claude "to research and plan first significantly improves performance" ([Anthropic](https://www.anthropic.com/research/claude-code-best-practices)) | Every slice starts with a short plan in the PR |
| Tests first | Anthropic: TDD "becomes even more powerful with agentic coding"; Claude works best with "a clear target to iterate against" ([Anthropic](https://www.anthropic.com/research/claude-code-best-practices)) | Golden carts, sync tests and print snapshots before code |
| A check that must pass | Claude Code docs: give the command so Claude can check its own work ([docs](https://code.claude.com/docs/en/best-practices)) | One `npm test` that covers money, sync and budgets |
| Human plans, agent executes | People make most planning decisions, Claude most execution decisions ([Anthropic research](https://www.anthropic.com/research/claude-code-expertise)) | Founder owns the what (mockups, plan.md); agent owns the how |
| Spec-first | GitHub Spec Kit: specify, plan, tasks ([GitHub](https://github.com/github/spec-kit)) | plan.md and screen docs are the spec; no extra tool needed |
| Small batches | DORA 2025: small batches amplify AI's benefit; AI raises throughput but instability stays high ([DORA](https://dora.dev/dora-report-2025/), [IT Revolution](https://itrevolution.com/articles/ais-mirror-effect-how-the-2025-dora-report-reveals-your-organizations-true-capabilities/)) | One slice per PR; release weekly |
| Measure, don't assume speed | METR: experienced devs took 19% longer with early-2025 AI tools, against their own belief ([METR](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/)) | Track real demo dates against this plan, not feel |
| Preview deploys | Every PR gets its own URL (Cloudflare Pages style; not checked for our setup) | Open each PR on the pilot phone before merge |
| Test on real device | plan.md: "Test on real cheap hardware early" | Playwright on a real low-end Android, already in stack |

## Top 10 lessons

| # | Lesson | Evidence |
|---|---|---|
| 1 | Pilot on real counters by week 5; the first install will break | Toast crashed in 20 minutes ([Guy Raz](https://guyraz.substack.com/p/his-first-idea-failed-in-20-minutes)) |
| 2 | Run app and paper side by side until the owner trusts it | OkCredit's first shop ([SaaSworthy](https://www.saasworthy.com/blog/interview-with-harsh-pokharna-co-founder-and-ceo-okcredit)) |
| 3 | Ship the smallest version of one job | Khatabook's 2 features in 3 months ([YourStory](https://yourstory.com/2021/08/product-roadmap-fintech-startup-khatabook-10-million-msme-users)) |
| 4 | Change the UI in small steps after launch | Khatabook drop-off after a big change ([YourStory](https://yourstory.com/2021/08/product-roadmap-fintech-startup-khatabook-10-million-msme-users)) |
| 5 | Printers, paper and bad internet are the real product | Petpooja ([Digicorp](https://medium.com/code-to-craft/we-helped-petpooja-build-a-venture-bb4548463f69)) |
| 6 | Offline is a selling point, say it | Vyapar "works with or without the internet" ([YourStory](https://yourstory.com/smbstory/msme-accounting-software-gst-bengaluru-vyapar)) |
| 7 | Talk to a shop every week, forever | Continuous discovery ([Torres](https://www.producttalk.org/getting-started-with-discovery/)); Khatabook weekly contact |
| 8 | Recruit and install by hand | Paul Graham ([essay](https://www.paulgraham.com/ds.html)) |
| 9 | Hindi first; video beats text | OkCredit Hindi + English; Vyapar Hindi videos ([channel](https://www.youtube.com/@VyaparApp)) |
| 10 | Plan for Google's 14-day closed test | Play rule ([Google](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)) |

## Open questions

| Question | Why it matters |
|---|---|
| Web app only for pilot, or Play wrapper from week 9? | Decides if the 14-day closed test is on the critical path |
| Which city and street for the pilot? | Language, printer models and shop mix depend on it |
| Does "Made with POS" on shared bills annoy owners? | It is our main free growth loop |
| Who answers WhatsApp when the founder is in a shop? | Support load grows with each wave |
