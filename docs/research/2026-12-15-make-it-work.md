# Can POS work? A blunt look

2026-12-15. Builds on and challenges [saas-only-pos](2026-12-15-saas-only-pos.md), [pos-market](2026-12-15-pos-market.md), [pos-flexible-and-pricing](2026-12-15-pos-flexible-and-pricing.md) and the [plan](../plan.md). Marks: **Estimate** = our arithmetic. **Inference** = our reading of the evidence. **Unverified** = single or secondary source.

## Verdict

As planned, no. A self-serve, horizontal (kirana + cafe + salon + retail), ₹1,499 a year app whose edge is a calm design will most likely end with a few thousand free users and a few dozen payers. The product is not the problem. Distribution is.

Every Indian player that got paying micro-merchants paid a human to do it: Vyapar has 27,000+ partners, Petpooja pays resellers 15%, Marg and Tally run dealer networks, myBillBook runs inside sales, Paytm and BharatPe run field forces. Players that relied on free installs plus ads (Khatabook, OkCredit) lost money for years and pivoted to lending.

At ₹1,499 there is no margin to pay any human channel. And the cheapest shops, kiranas, are the least willing to pay and the most likely to close.

**Single biggest risk:** no affordable way to reach a shop that will pay. Our price is too low to fund a person, and our free tier gives away exactly what a small shop needs.

It can work as a small, profitable business only if we change four things: one vertical, one city, the founder selling in person, and a higher price or a paid setup fee.

## What kills it

| Risk | Evidence | How likely | What to do |
|---|---|---|---|
| No channel we can afford | Vyapar sells through 27,000+ partners incl. 500+ CAs, commission on first sale and renewals ([Vyapar partners](https://vyaparapp.in/distributor/create)). Petpooja pays resellers 15% ([Petpooja](https://www.petpooja.com/poss/reseller-program)). myBillBook's paid revenue runs through an inside-sales team ([CleverTap release](https://www.nasdaq.com/press-release/mybillbook-leverages-clevertap-elevate-customer-engagement-and-drive-revenue-growth)). A Reddit builder: competitors "have people on foot, going to shops ... setting up their phones" ([r/IndiaBusiness](https://www.reddit.com/r/IndiaBusiness/comments/1xk5l9c/i_asked_kirana_owners_why_they_still_use_a_bill/)) | Very high | Founder sells in person in one city first. Price must cover a ₹300 to ₹600 partner cut later |
| Kiranas do not want a bill trail | "No one will use an app that exposes their daily sales ... not everything is billed" and "To avoid tax" were top replies ([r/indianstartups](https://www.reddit.com/r/indianstartups/comments/1sk4d47/i_built_a_billing_app_for_kirana_stores_in_hindi/), [r/IndiaBusiness](https://www.reddit.com/r/IndiaBusiness/comments/1xk5l9c/i_asked_kirana_owners_why_they_still_use_a_bill/)). Only 1.65 crore GST taxpayers ([PIB](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2279318)) against 8.7 crore Udyam registrations ([PIB](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2278107&reg=48&lang=2)) | High for kirana | Do not lead with kirana. Lead with a type that must issue bills (cafes, GST-registered retail) |
| Solo builders in this exact niche earn ₹0 | KiranaBook: solo dev, Hindi, works in Chrome, ₹49/month, "6 months of building, ₹0 revenue" ([r/indianstartups](https://www.reddit.com/r/indianstartups/comments/1sk4d47/i_built_a_billing_app_for_kirana_stores_in_hindi/)). Another team built ERP for medical and kirana shops for 2 years, "better product didn't mean a viable business", shut down ([r/IndiaBusiness](https://www.reddit.com/r/IndiaBusiness/comments/1xk5l9c/i_asked_kirana_owners_why_they_still_use_a_bill/)) | High | Treat this as the base rate. Sell before building the long tail (phases 6-9) |
| Free tools and free-feeling tools everywhere | Vyapar mobile free, 1.5 crore users ([Vyapar](https://vyaparapp.in/distributor/create)). Paytm ships a billing POS with inventory, 11 languages, "free integration" with its devices ([Paytm Billing POS](https://business.paytm.com/pos-billing-software)). Khatabook, OkCredit free ledgers | High | Do not compete on "free billing". Compete on one job a vertical pays for |
| Low paid conversion | Vyapar FY25 revenue ₹69 Cr ([Entrackr](https://entrackr.com/fintrackr/vyapar-posts-rs-63-cr-loss-in-fy25-cash-reserve-fades-93-10819211)) over 1.5 crore claimed users is about ₹46 per user per year. At about ₹4,000 per paid plan that implies roughly 1% paying (**estimate**). Our docs assume 3% | High | Plan on 1% self-serve. Anything above comes from assisted sales |
| Shops die | About 2 lakh kiranas closed in metro and tier-1 per AICPDF; FRAI forecasts 18.5 lakh by 2030-31 (industry bodies, **unverified** advocacy figures) ([The Hindu](https://www.thehindu.com/business/185-lakh-kirana-stores-will-shut-down-by-2030-31-due-to-quick-commerce-warns-retailers-association/article71795220.ece)) | Medium | Expect renewal losses from closures. Avoid kirana as the first vertical |
| "Beautiful" is not a buying reason | Petpooja leads with 1 lakh+ restaurants ([Petpooja](https://www.petpooja.com/poss/reseller-program)) while reviews call its UX "very bad" (market doc). Owners cite speed, offline, language, udhar, price; none cite looks ([r/IndiaBusiness](https://www.reddit.com/r/IndiaBusiness/comments/1xk5l9c/i_asked_kirana_owners_why_they_still_use_a_bill/)). Vyapar's founder sold "a 10th grade pass can use it", which is simplicity, not beauty ([YourStory](https://yourstory.com/smbstory/msme-accounting-software-gst-bengaluru-vyapar)) | High | Keep the design, stop calling it the differentiator. Sell speed (2 taps), offline, Hindi, udhar |
| Web app distrust | Top reply to KiranaBook: "No one will use website for this. Try to build an app" (23 votes) ([r/indianstartups](https://www.reddit.com/r/indianstartups/comments/1sk4d47/i_built_a_billing_app_for_kirana_stores_in_hindi/)) | Medium | Ship the TWA Play listing before the pilot, not at launch. Owners must find it in Play |
| Support load drowns a solo founder | Vyapar runs phone support with 14-minute waits (market doc). Printer pairing is the top complaint area (market doc). Vyapar's FY25 staff cost is 72% of expenses ([Entrackr](https://entrackr.com/fintrackr/vyapar-posts-rs-63-cr-loss-in-fy25-cash-reserve-fades-93-10819211)) | Medium | Tested-printer list, set up the printer yourself at sale, WhatsApp-only support with saved Hindi replies |
| Funded rivals cut price at will | Vyapar burned ₹2.04 per ₹1 of revenue and cash fell 93% to ₹6 Cr in FY25 ([Entrackr](https://entrackr.com/fintrackr/vyapar-posts-rs-63-cr-loss-in-fy25-cash-reserve-fades-93-10819211)) | Low near term | Their cash squeeze cuts the other way: they will raise prices and push renewals. Be the honest-renewal option |

## What worked for others

| Company | Model | Why it worked | Source |
|---|---|---|---|
| Vyapar (early) | Bootstrapped, under 5 staff for 6 months on ₹8 lakh savings; free mobile app, paid desktop; made the app paid in 2017 | Self-sustaining within about a year; ₹3 Cr revenue and 1M downloads by 2019. Revenue came only after charging | [YourStory 2019](https://yourstory.com/smbstory/msme-accounting-software-gst-bengaluru-vyapar), [founder post](https://www.linkedin.com/posts/agarwalsumit12_i-left-my-last-job-and-started-pursuing-vyapar-activity-6933736919130324992-0nMZ) |
| Vyapar (now) | 27,000+ partners: CAs, resellers, shop owners; commission on sale and every renewal | Trusted local person sells; renewals pay the partner, so they chase them | [Vyapar partners](https://vyaparapp.in/distributor/create) |
| Petpooja | One vertical (restaurants), ₹10K to ₹40K a year, resellers at 15%, hardware partners | Vertical depth (KOT, Swiggy/Zomato sync) worth 7x our price; 1 lakh+ outlets; FY24 revenue about ₹76 Cr, loss narrowing | [Petpooja reseller](https://www.petpooja.com/poss/reseller-program), [Entrackr](https://entrackr.com/news/petpooja-raises-155-mn-series-c-at-over-3x-valuation-premium-10512396) |
| Marg ERP | One vertical (pharma), local dealer support network, distributor network effect | 1.75 lakh chemists linked to distributors by ERP-to-ERP ordering; the distributor pulls the chemist in | [Pharmabiz](https://www.pharmabiz.com/NewsDetails.aspx?aid=191778&sid=1) |
| Tally | Dealer and partner network, CA ecosystem | 28,000+ partners; CAs "force businesses to use Tally" (Vyapar's founder) | [Tally](https://tallysolutions.com/us/about-tally/), [YourStory](https://yourstory.com/smbstory/msme-accounting-software-gst-bengaluru-vyapar) |
| Busy | Bootstrapped desktop accounting, dealer channel, 6 lakh+ businesses | Sold to IndiaMART for ₹500 Cr | [VCCircle](https://www.vccircle.com/indiamart-sees-12-drop-in-q3-net-profit-as-jump-in-operating-costs-offset-revenue-rise), [LinkedIn](https://ae.linkedin.com/company/busy-infotech) |
| Gofrugal | Retail and restaurant POS via partner network | Acquired into profitable Zoho (Feb 2025); partner network kept | [Gofrugal](https://www.gofrugal.com/announcements/CEO-letter-announcement.html), [PitchBook](https://pitchbook.com/profiles/company/267751-81) |
| Paytm Soundbox | Device rent about ₹125 a month + GST, sold by field force | Merchants pay about ₹1,770 a year for one clear job (hear the payment). 1.44 crore merchant subscriptions in Q2 FY27 (**unverified**, secondary) | [Paytm Soundbox](https://business.paytm.com/soundbox), [AIM on LinkedIn](https://www.linkedin.com/posts/analytics-india-magazine_paytm-q2fy27-fintechindia-activity-7520786411021664256-EkA9) |
| myBillBook | Free trial, WhatsApp nurture, inside-sales calls to "hand-raisers" | Inside-sales revenue +35% after targeting; 1 crore businesses claimed. FY24 revenue ₹38.9 Cr, down from ₹44.9 Cr | [Nasdaq/JCN](https://www.nasdaq.com/press-release/mybillbook-leverages-clevertap-elevate-customer-engagement-and-drive-revenue-growth), [Inc42](https://inc42.com/company/flobiz/) |

**Common pattern:** one vertical (or one job), a paid human or partner who sets it up, yearly renewals that the partner is paid to chase. Nobody profitable got there on self-serve installs alone.

**Failures and pivots, repeated causes:**

| Company | What happened | Cause | Source |
|---|---|---|---|
| Khatabook | FY20: ₹126 Cr loss on zero revenue, 62% of spend on ads. FY25: ₹172.9 Cr revenue, ₹72 Cr loss. Laid off 40+ for "profitability goals" | Bought users with ads, free core, monetisation via lending later | [Entrackr FY20](https://entrackr.com/2021/02/khatabook-lost-rs-126-cr-with-zero-revenue-in-fy20/), [Inc42](https://inc42.com/company/khatabook/financials/), [Inc42 layoffs](https://inc42.com/buzz/khatabook-fires-over-40-employees-restructuring-exercise/) |
| OkCredit | Pivoted from bookkeeping to fintech (2022), cut 35 then 70 staff; FY25 revenue ₹23.3 Cr, loss ₹23.2 Cr | Free ledger did not earn; "hiring too fast and burning" | [CNBC-TV18](https://www.cnbctv18.com/news/after-lido-learning-layoffs-at-okcredit-as-startup-pivots-from-digital-bookkeeping-to-fintech-12626532.htm), [LinkedIn](https://www.linkedin.com/posts/ceo-review-magazine-india_harshpokharna-okcredit-layoffs-activity-7500498690965528576-rvp0), [Inc42](https://inc42.com/buzz/tiger-global-backed-okcredit-narrows-fy25-loss-by-34-to-inr-23-cr/) |
| Vyapar | Revenue up 53% to ₹69 Cr but loss ₹63 Cr, cash ₹91 Cr to ₹6 Cr | Big team (staff 72% of cost) chasing scale | [Entrackr](https://entrackr.com/fintrackr/vyapar-posts-rs-63-cr-loss-in-fy25-cash-reserve-fades-93-10819211) |
| DotPe | Shut its lending unit after fast scale-up, layoffs (**unverified**, LinkedIn post) | Chasing lending revenue | [LinkedIn](https://www.linkedin.com/posts/arti-singh-1812bb15_what-led-google-backed-dotpe-to-shut-down-activity-7331532654518960128-gyqT) |
| Dukaan | Cut 90% of support staff for an AI bot; later 80% of workforce | Cost cutting after low SMB revenue (cause **unverified**) | [Founder on X](https://x.com/suumitshah/status/1678460567000850450) |
| Unnamed ERP for medical + kirana | 2 years, onboarded stores, shut | Owners asked for features but would not pay | [r/IndiaBusiness](https://www.reddit.com/r/IndiaBusiness/comments/1xk5l9c/i_asked_kirana_owners_why_they_still_use_a_bill/) |

Repeated causes: free core with no paid job, ads-bought users, betting on lending to pay later, and team cost ahead of revenue.

## Numbers

| Item | Value | Basis |
|---|---|---|
| Price | ₹1,499 a year | Plan |
| Net after gateway | About ₹1,470 | **Estimate**, ~2% gateway ([Razorpay](https://razorpay.com/pricing/)) |
| Infra per shop | About ₹12 a year | saas-only doc estimate |
| Paid shops for ₹1 L a month (₹12 L a year) | About 800 | **Estimate**: 12,00,000 ÷ 1,499 |
| Paid shops for ₹10 L a month (₹1.2 Cr a year) | About 8,000 | **Estimate** |
| Free signups needed for 800 paid at 3% / at 1% | 26,700 / 80,000 | **Estimate** |
| Free signups needed for 8,000 paid at 3% / at 1% | 2.7 lakh / 8 lakh | **Estimate** |
| Observed paid share, Vyapar | About 1% of claimed users | **Estimate**: ₹69 Cr ÷ 1.5 Cr users ÷ ~₹4,000 plan |
| Lifetime at 60% / 40% yearly renewal | 2.5 / 1.7 years | **Estimate**: 1 ÷ (1 − renewal) |
| Lifetime value at those rates | About ₹3,700 / ₹2,500 | **Estimate** |
| Max CAC at 3:1 LTV:CAC | About ₹1,200 / ₹830 | **Estimate** |
| Reseller cut at Petpooja's 15% | ₹225 per shop | **Estimate**. No reseller visits a shop for ₹225 |
| One field agent, 25 days × 15 visits, 5% buy | About 19 paid a month; CAC about ₹1,000 at ₹18K salary + travel | **Estimate**, salary and hit rate **unverified** |
| Founder in-person selling, 20 visits a week, 10% buy | 8 paid a month; 800 paid takes about 8 years | **Estimate**. Founder selling proves demand, it does not scale |
| Price anchor merchants already pay | Paytm Soundbox about ₹1,770 a year | [Paytm](https://business.paytm.com/soundbox) |
| Price anchors for billing software | myBillBook ₹3,490, Vyapar ₹3,999 to ₹4,799, Petpooja ₹10K+, salon tool Wellnito ₹4,790 a year | Market doc, [Wellnito](https://wellnito.com/pricing/) |

Reading: at ₹1,499 any paid human channel eats most of year one. With 40% renewal (plausible given closures, **inference**) a field channel barely breaks even. At ₹2,999 to ₹3,999 the same channel works. That is why every working player sits at ₹3,000+.

**Is 3% free→paid realistic?** Not for self-serve to micro shops. The 3% to 8% benchmarks are global SaaS ([Lenny's](https://www.lennysnewsletter.com/p/what-is-a-good-free-to-paid-conversion)). The only Indian proxy we can derive is about 1%.

**Is the 300-bill cap wrong?** Yes, in two ways (**inference**). Shops that bill under 300 a month never pay, and they are most micro shops. Shops that pass 300 are busy shops that already have options and want a human to set them up. Rivals cap far lower: Zoho 50 transactions ([Zoho](https://www.zoho.com/en-in/pos/retail/pricing.html)), Wellnito 100 bills ([Wellnito](https://wellnito.com/pricing/)). Vyapar's revenue started when it made the app paid ([founder post](https://www.linkedin.com/posts/agarwalsumit12_i-left-my-last-job-and-started-pursuing-vyapar-activity-6933736919130324992-0nMZ)).

**Payments revenue?** Still none. UPI P2M MDR of 0.4% above ₹2,000 was set for 15 Oct 2026, then deferred to an unnamed post-Diwali date ([DFS FAQ](https://financialservices.gov.in/sites/default/files/2026-09/FAQs---Merchant-Discount-Rate--MDR--on-Select-UPI--P2M--Transactions_0.pdf), [NPCI](https://www.npci.org.in/uploads/UPI_MDR_on_Select_Merchant_Transactions_Shall_be_Implemented_Post_Diwali_4c9cdd77d5.pdf)); a report says it may slip past the 2027 state elections ([Moneycontrol](https://www.moneycontrol.com/news/business/upi-mdr-rollout-may-be-delayed-until-after-2027-assembly-elections-report-14084125.html)). Small P2PM merchants under ₹1 lakh a month stay at zero MDR, and UPI apps may not charge platform fees (DFS FAQ Q17, Q23-24). MDR, if it comes, goes to banks and payment aggregators, not to a billing app. Static QR stays the right choice.

## The plan that could work

| Change | From | To | Evidence |
|---|---|---|---|
| Vertical | Kirana, cafe, salon, retail at once | Small cafes, bakeries, tea and snack counters first (**inference**) | They must issue bills, bill often, want KOT and speed; Petpooja at ₹10K+ is too dear for them ([Petpooja pricing](https://www.petpooja.com/poss/pricing)). Kirana has the worst pay signals (Reddit above); pharma is owned by Marg's network ([Pharmabiz](https://www.pharmabiz.com/NewsDetails.aspx?aid=191778&sid=1)) |
| Geography | All India via Play | One city, one market area, within reach of a two-wheeler | Every winner had local presence; field setup is the job (pattern above) |
| Channel, months 0-6 | Website + Play, self-serve | Founder walks in, installs, pairs the shop's printer, takes first payment by UPI on the spot | Solo self-serve base rate is ₹0 (KiranaBook) |
| Channel, months 6-18 | Referral month free | Pay a recurring commission (20% of every renewal) to local billing-printer sellers and CAs | Vyapar pays on renewals to 27,000+ partners incl. CAs ([Vyapar](https://vyaparapp.in/distributor/create)); Petpooja pays 15% ([Petpooja](https://www.petpooja.com/poss/reseller-program)) |
| Price | ₹1,499 a year | Test ₹2,999 a year, or ₹1,499 + ₹999 paid setup, in the pilot. Both still below myBillBook and Petpooja | Channel math above; merchants already pay ~₹1,770 for a soundbox |
| Free tier | Free forever up to 300 bills | 30-day full trial in the pilot, then pay or read-only. Revisit a free tier only if a self-serve channel ever shows up | Vyapar's revenue began when it charged; free ledgers lost money (above) |
| Pitch | "Beautiful and simple" | "Bill in 2 taps, works without net, Hindi, prints on your printer" | What owners actually name (Reddit above) |
| Play listing | At launch (phase 11) | Before the pilot | "Build an app" was the top reply to a web-only competitor |
| Build scope | 11 modules, all shop types (phases 6-9) | Sell + KOT + print + UPI QR + day close for cafes only, until 10 shops pay | Sell before building the long tail |

**First 90 days**

| Days | Do | Done when |
|---|---|---|
| 1-14 | Visit 30 cafes and snack counters in one area. Ask what they use, what they pay, what breaks. Show the mockups on a phone | 30 notes; at least 10 say yes to a trial |
| 15-30 | Thin build: sell, KOT, print, UPI QR, close day. TWA on Play | Bills print on 3 of their own printers |
| 31-60 | 20 shops live, installed in person. Daily WhatsApp check-in for week one | 20 shops billing |
| 61-75 | Ask for money: ₹2,999, or ₹1,499 + setup, by UPI | Count who pays, not who says yes |
| 76-90 | Ask each paying shop for one nearby shop. Sign up 2 local printer sellers or CAs on 20% recurring | Referral and partner numbers below |

## Kill criteria

Measured in the 20-shop pilot. Stop or pivot if any red line is hit.

| Signal | Red line | When |
|---|---|---|
| Shops still billing on 5+ days a week | Under 10 of 20 | Day 30 |
| Shops that pay full price by UPI | Under 5 of 20 | Day 45 after trial ends |
| Bills per active shop per day | Under 20 (it is a side tool, not the counter) | Day 30 |
| Founder support time per shop per month | Over 60 minutes after month one | Day 60 |
| Own printers we fail to pair | Over 1 in 5 | Day 30 |
| Paying shops that refer one other shop | Under 1 in 5 | Day 90 |
| Partners (printer seller or CA) who close a sale | 0 of first 5 signed | Day 120 |
| Field cost per paid shop | Over ₹1,500 | Month 6 |
| First-year renewal of the first paid cohort | Under 50% | Month 13 |

If the cafe pilot fails on the first two lines, test one more vertical (salons) with the same rules before stopping. Do not widen to all shop types to rescue it.

## Open questions

| # | Question | Why it matters |
|---|---|---|
| 1 | Do small cafes in our city actually lack a billing tool, or do they use Petpooja Lite, Paytm POS or a free app? | The wedge depends on it; only shop visits answer this |
| 2 | Is Paytm Billing POS free for small merchants, and what does it cost? Page says "competitive pricing", no number | It may be the real free rival in cafes |
| 3 | What do local printer sellers earn per printer and would they take ₹300 to ₹600 a year per shop? | The scalable channel |
| 4 | Real renewal and closure rate for small cafes | Sets lifetime value; no source found |
| 5 | FloBiz FY25 and Petpooja FY25 filings | Tracxn lists them; figures not readable to us |
| 6 | Does Vyapar's 1.5 crore count include inactive installs? | Changes the 1% estimate |
| 7 | Will a CA recommend a ₹2,999 tool over Vyapar where the CA already earns commission? | CA channel may be closed to us |

## Sources

- Entrackr, Vyapar FY25: https://entrackr.com/fintrackr/vyapar-posts-rs-63-cr-loss-in-fy25-cash-reserve-fades-93-10819211
- Entrackr, Vyapar FY22 ad spend: https://entrackr.com/2022/09/vyapars-revenue-touches-rs-20-cr-in-fy22-losses-shoot-up-over-4x/
- YourStory, Vyapar 2019 interview: https://yourstory.com/smbstory/msme-accounting-software-gst-bengaluru-vyapar
- Sumit Agarwal, LinkedIn: https://www.linkedin.com/posts/agarwalsumit12_i-left-my-last-job-and-started-pursuing-vyapar-activity-6933736919130324992-0nMZ
- Vyapar partner program: https://vyaparapp.in/distributor/create
- Petpooja reseller program: https://www.petpooja.com/poss/reseller-program
- Petpooja pricing: https://www.petpooja.com/poss/pricing
- Entrackr, Petpooja Series C: https://entrackr.com/news/petpooja-raises-155-mn-series-c-at-over-3x-valuation-premium-10512396
- Pharmabiz, Marg ERP: https://www.pharmabiz.com/NewsDetails.aspx?aid=191778&sid=1
- Tally about: https://tallysolutions.com/us/about-tally/
- VCCircle, IndiaMART buys Busy: https://www.vccircle.com/indiamart-sees-12-drop-in-q3-net-profit-as-jump-in-operating-costs-offset-revenue-rise
- Busy on LinkedIn: https://ae.linkedin.com/company/busy-infotech
- Gofrugal + Zoho: https://www.gofrugal.com/announcements/CEO-letter-announcement.html
- PitchBook, GoFrugal: https://pitchbook.com/profiles/company/267751-81
- Paytm Soundbox: https://business.paytm.com/soundbox
- Paytm Billing POS: https://business.paytm.com/pos-billing-software
- Analytics India Magazine, Paytm Q2 FY27: https://www.linkedin.com/posts/analytics-india-magazine_paytm-q2fy27-fintechindia-activity-7520786411021664256-EkA9
- CleverTap/myBillBook release: https://www.nasdaq.com/press-release/mybillbook-leverages-clevertap-elevate-customer-engagement-and-drive-revenue-growth
- Inc42, FloBiz: https://inc42.com/company/flobiz/
- Inc42, Khatabook financials: https://inc42.com/company/khatabook/financials/
- Entrackr, Khatabook FY20: https://entrackr.com/2021/02/khatabook-lost-rs-126-cr-with-zero-revenue-in-fy20/
- Inc42, Khatabook layoffs: https://inc42.com/buzz/khatabook-fires-over-40-employees-restructuring-exercise/
- CNBC-TV18, OkCredit pivot: https://www.cnbctv18.com/news/after-lido-learning-layoffs-at-okcredit-as-startup-pivots-from-digital-bookkeeping-to-fintech-12626532.htm
- OkCredit layoffs, LinkedIn: https://www.linkedin.com/posts/ceo-review-magazine-india_harshpokharna-okcredit-layoffs-activity-7500498690965528576-rvp0
- Inc42, OkCredit FY25: https://inc42.com/buzz/tiger-global-backed-okcredit-narrows-fy25-loss-by-34-to-inr-23-cr/
- DotPe lending shutdown, LinkedIn: https://www.linkedin.com/posts/arti-singh-1812bb15_what-led-google-backed-dotpe-to-shut-down-activity-7331532654518960128-gyqT
- Dukaan founder on X: https://x.com/suumitshah/status/1678460567000850450
- DFS FAQ on UPI MDR (15 Sep 2026): https://financialservices.gov.in/sites/default/files/2026-09/FAQs---Merchant-Discount-Rate--MDR--on-Select-UPI--P2M--Transactions_0.pdf
- NPCI deferral: https://www.npci.org.in/uploads/UPI_MDR_on_Select_Merchant_Transactions_Shall_be_Implemented_Post_Diwali_4c9cdd77d5.pdf
- New Indian Express on deferral: https://www.newindianexpress.com/business/2026/Oct/13/npci-defers-04-mdr-on-upi-transactions-above-rs-2000-until-after-diwali
- Moneycontrol, MDR may slip: https://www.moneycontrol.com/news/business/upi-mdr-rollout-may-be-delayed-until-after-2027-assembly-elections-report-14084125.html
- PIB, nine years of GST: https://www.pib.gov.in/PressReleasePage.aspx?PRID=2279318
- PIB, MSME story (Udyam 8.7 crore): https://www.pib.gov.in/PressReleasePage.aspx?PRID=2278107&reg=48&lang=2
- The Hindu, kirana closures: https://www.thehindu.com/business/185-lakh-kirana-stores-will-shut-down-by-2030-31-due-to-quick-commerce-warns-retailers-association/article71795220.ece
- Reddit, KiranaBook: https://www.reddit.com/r/indianstartups/comments/1sk4d47/i_built_a_billing_app_for_kirana_stores_in_hindi/
- Reddit, why kiranas use a bill book: https://www.reddit.com/r/IndiaBusiness/comments/1xk5l9c/i_asked_kirana_owners_why_they_still_use_a_bill/
- Zoho POS pricing: https://www.zoho.com/en-in/pos/retail/pricing.html
- Wellnito pricing: https://wellnito.com/pricing/
- Lenny's Newsletter, free-to-paid: https://www.lennysnewsletter.com/p/what-is-a-good-free-to-paid-conversion
- Razorpay pricing: https://razorpay.com/pricing/

Not found or not checked: any Indian CAC figure from filings (no filing splits marketing per new payer; Khatabook FY20 and Vyapar FY22 ad shares are the only proxies), Play Store install counts re-checked today, field-agent salaries, Petpooja and FloBiz FY25 figures.
