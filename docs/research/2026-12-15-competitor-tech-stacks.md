# Competitor tech stacks

2026-12-15. Follows the [build-fast stack](2026-12-15-build-fast-stack.md) and the [market scan](2026-12-15-pos-market.md). That doc picks our stack. This one asks what 19 competitors actually run, from public evidence, and where our choices are faster, lighter or riskier.

## Summary

1. Indian mobile-first apps (Vyapar, Khatabook, OkCredit, myBillBook) are native Kotlin on Android with SQLite or Room, and a cloud backend in Node.js, Go or Rails. None publish a PWA as the main shop app. Khatabook once shipped a React PWA for web only.
2. Indian counter software (Petpooja, Gofrugal, Marg, Busy) is Windows desktop first with a local database (FoxPro DBF, MS Access, SQL Server, or a local "Bridge Server"), syncing to a cloud HQ. Printing goes through Windows drivers.
3. Global players split three ways: own Android hardware (Toast, Clover), native apps on phones and tablets (Square: 3 million lines of Kotlin and Java), and iPad-first (Lightspeed K, eats365). Shopify ran React Native on Android POS from 2020 and announced a move back to Kotlin in September 2026.
4. Every app that works offline does it with a local database on the device and a later upload. The best ones (Toast, Lightspeed K, eats365, Petpooja) add a local hub on the shop LAN so several devices stay in sync without internet. None of them let card payments, logins or config changes run fully offline.
5. Our stack is lighter than all of them (no 35 to 234 MB install, no Windows server) and the only one built on a browser. The risks are ours alone: Web Bluetooth and Web Serial printing on cheap printers, IndexedDB eviction, and no LAN hub for multi-device offline.

## Method

| Item | Detail |
|---|---|
| Play data | Google Play listing pages fetched on 2026-12-15 (gl=IN). Version, minSdk, targetSdk, installs, "Contains ads" read from the page data |
| App size | AppBrain "App size" per package. Play no longer shows size on the web |
| SDKs | Exodus Privacy static-analysis reports (tracker signatures only, not frameworks or libraries). Report version and date listed, some are years old |
| Stack | Engineering blogs, vendor docs, cloud-provider case studies, job posts (company Keka pages, Hirist, Cutshort, YC Work at a Startup, careers sites) |
| Labels | "inferred" = reasoned from indirect evidence. "not found" = searched, nothing public. Job posts and third-party summaries are weaker than blogs and docs |
| Not done | No APK was downloaded or decompiled (APKPure and AppGoblin blocked automated access; AppBrain library lists are paywalled). So "Flutter vs Kotlin vs React Native" for several apps rests on job posts, not binaries. No vendor contacted |

## Master comparison

| Competitor | App type | Backend | DB | Cloud | Offline / sync | Printing | Payments | Auth / OTP | Analytics / crash | App size | Min Android |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Petpooja | Windows POS + "Bridge Server", Android merchant and captain apps (Kotlin) | PHP (CodeIgniter, CakePHP, Laravel); Node.js, Python also listed | MySQL, MongoDB (job posts); local DB on Bridge Server | AWS | Bridge Server on shop PC; fully offline if POS and server share a PC, 5 days if not; POS Lite has no offline | Windows drivers via install team (inferred) | Paytm device partnership (Petpooja GO, PAY) | not found | Firebase (job post) | 35.0 MB (merchant app) | 7.1 (merchant), 7.0 (new POS app) |
| Vyapar | Native Android (Kotlin, Java); desktop Electron + React | Node.js, Express, Nest.js, TypeScript | SQLite on device | not found | Local-first. Optional sync to Vyapar server; backup to Google Drive or local | USB, Bluetooth, Wi-Fi; desktop uses Windows drivers; 2, 3 inch thermal and A4/A5 | Payment options printed on invoice (UPI, QR) | not found | Crashlytics, Firebase, Mixpanel, CleverTap, Adjust, UserExperior (Exodus) | 55.0 MB | 6.0 |
| Khatabook | Native Android (Kotlin), iOS (Swift), web React PWA | TypeScript, Node.js | Postgres | not found | Offline entry, auto sync, auto backup (third-party and own pages) | not found | UPI QR, 0% fee claim | not found | Crashlytics, Firebase, Amplitude, Segment, CleverTap, Singular (Exodus 2021) | 39.4 MB | 5.1 |
| OkCredit | Native Android (Kotlin, RxJava) | Go | Postgres, MongoDB, Cassandra, Redis (job post); Cloud SQL | Google Cloud (GKE, Pub/Sub, BigQuery) since 2019 | "Works even when you are offline", cloud backup in real time (Play listing) | not found | Own UPI app inside OkCredit (NPCI, SIM binding) | SMS read for UPI SIM binding | Mixpanel, BigQuery (news) | 32.8 MB | 7.0 |
| myBillBook (FloBiz) | Native Android (Kotlin, Compose, Hilt); iOS; web; "native desktop" | Ruby on Rails, Spring Boot | Room/SQLite on device | not found | Offline invoicing on desktop app only; sync across devices | Thermal 2, 3 inch via Bluetooth or USB | not found | not found | not found (no Exodus report) | 18.6 MB (AppBrain, may be stale) | 9 |
| Swipe | Native Android; iOS in Swift; web React; desktop Electron (StackShare) | Python (Flask) | MySQL | AWS (EC2, S3, Lambda) | not found | Thermal print from mobile (help article) | Payment gateway link in invoice | not found | Crashlytics, Firebase, Mixpanel (Exodus 2023) | 42.4 MB | 7.0 |
| Gofrugal | Windows POS (GoBill); Android apps; mobile team lists Cordova, Ionic, React Native | not found | not found | Oracle Cloud (HQ data) | Store runs locally, syncs to HQ cloud | Separate printer library apps on Play (generic, TVS) | not found | not found | not found | 82.6 MB (GoBill) | 6.0 |
| Marg ERP | Windows desktop; Android companion apps | not found | FoxPro DBF files in a Data folder | On-premise; vendor sells cloud add-ons | Fully local, file backups | Windows drivers (inferred) | Own MargPay app on Play | not found | Crashlytics (MargBooks, Exodus 2023) | not found | 7.0 (MargBooks) |
| Busy | Windows desktop; Android companion app | not found | MS Access (Jet) or SQL Server | On-premise | Fully local; client-server over LAN with SQL Server | Windows drivers (inferred) | not found | not found | 0 trackers (Exodus 2023) | not found | 7.0 |
| Zoho POS / Books / Inventory | Android, iOS, Windows apps | Java (inferred, not confirmed for POS) | not found | Zoho's own data centres, India data in Mumbai, Delhi, Chennai | POS mobile app bills offline and syncs later | Wired and Bluetooth thermal; Ethernet printer guide | Pine Labs and Paytm terminal integrations | Zoho accounts; OTP issue in a review | 0 trackers in Books and Inventory (Exodus 2025) | 46.5 MB (POS) | 7.0 (POS), 8.0 (Books) |
| DotPe | React Native mobile, React web | Go (Java in one post) | MySQL, NoSQL | AWS | not found | Printer setup in their help desk | Own payments product | not found | AppsFlyer, CleverTap, Crashlytics, Firebase, Sentry (Exodus 2021) | not found | 7.0 |
| Restroworks (Posist) | Ionic hybrid app (package `com.ionicframework.posistlite`) | Node.js, Express | MongoDB | not found | not found | not found | not found | not found | not found | not found | 4.4 (Lite) |
| eats365 | iPad app; Android "mPOS" for waiters | not found | not found | not found | Built-in offline mode, local synchronization for tables | LAN printers found by scan on same network, Ethernet | Card terminals (not detailed) | not found | not found | not found | 5.0 (mPOS) |
| Loyverse | Native Android and iOS | not found | not found | not found | Sells offline, manual sync button; back office needs internet | Bluetooth, LAN, USB; ESC/POS (Epson set) and Star | Third-party payments | not found | Crashlytics, Firebase, Sentry, Mixpanel, FullStory, Facebook (Exodus 2026) | 61.8 MB | 7.0 |
| Square POS | Native Android (2M lines Kotlin, 1M Java, 3,500 Gradle modules) | Java, Go, Ruby on Rails | not found | Own data centres + AWS + Google Cloud (hybrid) | Offline card payments, sync within 24 to 72 hours | Star and Epson; own Register and Terminal hardware | Square only | Square account | Bugsnag, AppsFlyer (Exodus 2026) | 234.3 MB | 9 |
| Shopify POS | iOS native; Android React Native since 2020; move to Kotlin announced Sept 2026 | Ruby on Rails (inferred, not confirmed for POS) | not found | not found | Cash and custom payments, Bluetooth/LAN/USB printing offline; no login, returns, product edits | Star and Epson list; one printer per device on Bluetooth | Shopify Payments | Shopify account, staff PINs | Bugsnag, Facebook Flipper (Exodus 2022) | not found | 10 |
| Toast | Own Android hardware, app in Java and Kotlin | Java and Kotlin microservices (DropWizard), Go | PostgreSQL, Aurora, DynamoDB, SQL Server | AWS | Local hub device on Ethernet relays orders to KDS; offline card data encrypted on device | Kitchen printers on local network | Toast only | not found | not found | not on Play | not on Play |
| Clover | Own Android devices, Clover Android SDK | Java, Spring Boot | not found | not found (jobs ask for AWS, Azure or GCP) | not found | Built-in printers; bitmap receipts max 576 px wide via SDK | Fiserv only | not found | not found | not found (Go app) | 8.0 (Clover Go) |
| Lightspeed | iPad (K-Series, from iKentoo acquisition); web back office | Python, Java, Swift, JS, TS listed | not found | Google Cloud (2022 statement) | Active POS caches data; other devices sync over LAN; terminals offline only on 4G | Printers and KDS work while LAN is up | Own terminals, standalone when offline | not found | not found | not on Play (iPad) | n/a |

## Play Store and Exodus evidence

All rows from Play listings fetched 2026-12-15, sizes from AppBrain, trackers from Exodus.

| Package | Product | Version | Min Android (API) | Target API | Installs | Ads | Size | Exodus trackers (report version, date) |
|---|---|---|---|---|---|---|---|---|
| `com.petpooja.billing` | Petpooja Merchant | 4.5.7 | 7.1 (25) | 36 | 500K+ | No | 35.0 MB | no report |
| `com.petpooja.pos` | Petpooja POS | 1.0 | 7.0 (24) | 36 | 0+ | No | not found | no report |
| `in.android.vyapar` | Vyapar | 34.0.0 | 6.0 (23) | 36 | 10M+ | No | 55.0 MB | Adjust, CleverTap, Facebook Analytics/Login/Share, Crashlytics, Firebase Analytics, Mixpanel, UserExperior (26.0.1, May 2026) |
| `com.vaibhavkalpe.android.khatabook` | Khatabook | 10.1.1 | 5.1 (22) | 36 | 100M+ | Yes | 39.4 MB | Amplitude, CleverTap, Facebook Login/Places/Share, Crashlytics, Firebase Analytics, HMS Core, Segment, Singular, UserExperior (6.6.0, June 2021) |
| `in.okcredit.merchant` | OkCredit | 2026.12.14.00 | 7.0 (24) | 37 | 10M+ | Yes | 32.8 MB | no report |
| `com.valorem.flobooks` | myBillBook | 8.19.0 | 9 (28) | 37 | 10M+ | No | 18.6 MB (older build) | no report |
| `in.swipe.app` | Swipe | 1.6.50 | 7.0 (24) | 36 | 1M+ | No | 42.4 MB | Facebook Login/Share, Crashlytics, Firebase Analytics, Mixpanel (1.2.66, June 2023) |
| `com.gofrugal.sellquick` | GoBill POS | 21.5.0 | 6.0 (23) | 36 | 10K+ | No | 82.6 MB | no report |
| `com.margbooks` | MargBooks | 1.11.77 | 7.0 (24) | 36 | 100K+ | No | not found | Crashlytics (1.4.1, June 2023) |
| `in.busy.app` | Busy | 5.6 | 7.0 (24) | 36 | 100K+ | No | not found | none, 10 permissions (1.11, June 2023) |
| `com.zakya.pos` | Zoho POS | 5.0.12 | 7.0 (24) | 36 | 10K+ | No | 46.5 MB | no report |
| `com.zoho.books` | Zoho Books | 6.4.2 | 8.0 (26) | 36 | 5M+ | No | not found | none (6.3.5, Sept 2025) |
| `com.zoho.inventory` | Zoho Inventory | 2.24.0 | 8.0 (26) | 36 | 1M+ | No | not found | none (2.8.1, Sept 2025) |
| `com.digitaldukaan` | DotPe Digital Showroom | 4.10.17 | 7.0 (24) | 35 | 10M+ | No | not found | AppsFlyer, CleverTap, Crashlytics, Firebase Analytics, Sentry (4.1.6, June 2021) |
| `com.ionicframework.posistlite` | Posist-Lite | 2.212.0 | 4.4 (19) | 36 | 10K+ | No | not found | no report |
| `com.eats365.waiter` | eats365 mPOS | 1.12.1 | 5.0 (21) | 36 | 5K+ | No | not found | no report |
| `com.loyverse.sale` | Loyverse POS | 2.78 | 7.0 (24) | 36 | 1M+ | No | 61.8 MB | Facebook Analytics, FullStory, Crashlytics, Firebase Analytics, Mixpanel, Sentry (2.69, May 2026) |
| `com.squareup` | Square POS | 7.37 | 9 (28) | 36 | 10M+ | No | 234.3 MB | AppsFlyer, Bugsnag, Pusher (7.30, Oct 2026) |
| `com.shopify.pos` | Shopify POS | 11.20.1 | 10 (29) | 36 | 1M+ | No | not found | Bugsnag, Facebook Flipper (7.12.1, Dec 2022) |
| `clover.companion.app` | Clover Go | 5.17 | 8.0 (26) | 36 | 500K+ | No | not found | no report |

Links: Play `https://play.google.com/store/apps/details?id=<package>`, AppBrain `https://www.appbrain.com/app/<package>`, Exodus `https://reports.exodus-privacy.eu.org/en/reports/<package>/latest/`.

## Per-competitor notes

### Petpooja

| Fact | Evidence |
|---|---|
| Offline POS runs a "Bridge Server" on a Windows 11 PC; POS app on Windows and Mac. Same PC: fully offline. Separate PCs: up to 5 days offline, then sync. POS Lite is cloud only | Vendor pages: [offline POS](https://www.petpooja.com/offline-pos), [blog](https://blog.petpooja.com/industry-business-guides/restaurant-pos-without-internet/), [local setup](https://blog.petpooja.com/industry-business-guides/petpooja-pos-local-hardware-setup-guide/) |
| PHP backend (CodeIgniter, CakePHP, Laravel) | Job post, [Unstop](https://unstop.com/jobs/php-software-engineer-petpooja-877675/amp) |
| Android in Kotlin, MVVM, SQLite, Firebase | Job post, [Expertia](https://expertia.ai/petpooja/job/hiring-android-developer-653210bb4dd8914798470e01) |
| AWS (Auto Scaling, Route 53) | Job post, [Cutshort](https://cutshort.io/company/petpooja-40-L6WmFKFm) |
| Paytm device partnership: "Petpooja GO" runs POS on a Paytm device | Play description via [AppBrain](https://www.appbrain.com/app/com.petpooja.billing) |
| New Android "Petpooja - POS" app published, v1.0, 0+ installs, updated 2026-12-15 | Play listing |
| 75,000+ restaurants | Play description |

### Vyapar

| Fact | Evidence |
|---|---|
| Android: Kotlin, Core Java, SQLite, Jetpack, MVVM, Hilt; Compose and KMM "good to have" | Job posts, [Vyapar Keka](https://vyaparapp.keka.com/careers/jobdetails/74200), [Hirist](https://www.hirist.tech/j/android-developer-ii-java-kotlin-1578317) |
| Desktop built with Electron, React, Node.js | Job post, [Hirist lead engineer](https://www.hirist.tech/j/vyapar-apps-lead-engineer-nodejs-reactjs-1591036) |
| Backend Node.js, TypeScript, Nest.js | Job post, [Peerlist](https://peerlist.io/company/vyapar/careers/backend-developer--nodejs/jobhlkna7koqkndn6hl9m76pgrndm7) |
| Local-first: data on device; optional sync via Vyapar server needs a license per device; e-way bill and e-invoice need internet | Vendor, [sync guide](https://vyaparapp.in/guides/how-to-use-vyapar-app-on-multiple-devices), [offline bills](https://vyaparapp.in/guides/how-to-make-bills-offline-in-vyapar), [cloud page](https://vyaparapp.in/free/small-business-accounting-software/cloud-based) |
| Printing: USB, Bluetooth, Wi-Fi; desktop needs the maker's Windows driver; 58 and 80 mm thermal, A4/A5 | Vendor, [printer guide](https://vyaparapp.in/guides/how-to-connect-my-printer-with-vyapar) |
| 9 trackers including two session-recording tools (UserExperior) | [Exodus](https://reports.exodus-privacy.eu.org/en/reports/in.android.vyapar/latest/) |

### Khatabook

| Fact | Evidence |
|---|---|
| Kotlin (Android), Swift (iOS), React + Redux + TypeScript web PWA; backend TypeScript, Node.js, Postgres; 9M+ MAU (Sept 2021) | Interview with VP Engineering, [Analytics India Magazine](https://analyticsindiamag.com/ledger-app-khatabook-helps-smbs-to-keep-up-with-indias-digital-aspirations/) |
| Offline entry with auto sync; automatic backup | Third-party summary [aiaccountant](https://www.aiaccountant.com/blog/mobile-accounting-apps-india-3); vendor [features](https://khatabook.com/blog/khatabook-app-features) |
| Contains ads; 100M+ installs | Play listing |
| Also publishes a separate soundbox app "AlertPay UPI Mobile Soundbox" (`com.khatabook.alertpay`) | [AppBrain](https://www.appbrain.com/app/in.okcredit.merchant) alternatives list |
| Cloud provider | not found |

### OkCredit

| Fact | Evidence |
|---|---|
| Moved from another cloud to Google Cloud in 2019: GKE, Pub/Sub (replaced RabbitMQ), Cloud SQL, Cloud Storage, BigQuery. ~1M heavily active businesses weekly | Case study, [Google Cloud](https://cloud.google.com/customers/okcredit) |
| Go backend; Kotlin and RxJava front end; Mixpanel and BigQuery analytics (March 2021) | News, [YourStory](https://yourstory.com/2021/03/product-roadmap-fintech-startup-okcredit-800-million-transactions) (read via search summary, page blocked direct fetch) |
| Works offline; real-time cloud backup; 11 languages; own UPI inside the app with SIM binding via SMS | Play description via [AppBrain](https://www.appbrain.com/app/in.okcredit.merchant) |
| Now shows ads and a paid plan; reviews complain of both | AppBrain review snippets |

### myBillBook (FloBiz)

| Fact | Evidence |
|---|---|
| Android: Kotlin, Jetpack Compose, Hilt; Flutter "desirable" | Job post, [Hirist](https://www.hirist.tech/j/flobiz-software-development-engineer-i-android-platform-1664737?jobPos=5) (Aug 2026) |
| Room/SQLite in Android roles | Job posts via search ([myinternships](https://myinternships.in/job/flobiz-android-engineer-patna-be3b28)) |
| Backend Ruby on Rails and Spring Boot | Job posts, [Keka](https://valorem.keka.com/careers/jobdetails/69890), [CodeChef](https://www.codechef.com/jobs/flobiz/backend-developer) |
| "Mobile, web app & native desktop" | Company text on [Keka](https://valorem.keka.com/careers/jobdetails/124256) |
| Offline invoicing only on desktop app | Vendor, [offline billing page](https://mybillbook.in/s/?p=27840) |
| Thermal 2 and 3 inch via Bluetooth or USB | Vendor, [thermal page](https://mybillbook.in/s/thermal-printer-billing-software/) |
| Highest min Android among Indian apps (Android 9) | Play listing |

### Swipe

| Fact | Evidence |
|---|---|
| ReactJS, Redux, Python, AWS, MySQL, microservices | Job post, [YC Work at a Startup](https://workatastartup.com/jobs/68079) |
| iOS in Swift; separate Android roles | Job posts, [iOS](https://workatastartup.com/jobs/68082), [Android intern](https://www.workatastartup.com/jobs/84399) |
| Python, Flask, MySQL, NGINX, AWS Lambda, EC2, S3, Electron | [StackShare](https://stackshare.io/companies/swipe-billing) (user maintained) |
| Thermal print from mobile | Help, [Intercom article](https://intercom.help/swipebilling/en/articles/8655825-how-to-take-thermal-print-on-mobile) |
| Android framework (Kotlin vs Flutter) | not found. Native inferred from separate iOS Swift and Android roles |

### Gofrugal

| Fact | Evidence |
|---|---|
| GoBill is "windows based auto sync" billing; cloud billing has offline mode that syncs on reconnect | Vendor, [cloud vs offline](https://cdn.gofrugal.com/blog/cloud-vs-offline-billing-software/), [cloud POS](https://gofrugal.com/cloud-pos) |
| About 70% of HQ data on Oracle Cloud Infrastructure | Vendor case, [Oracle blog](https://blogs.oracle.com/japac/dream-big-and-scale-confidently-with-gofrugal-and-ocis-bundled-point-of-sale-pos-solution) |
| Mobile team: Angular or React, native iOS/Android, Cordova, Ionic or React Native | Job post, [theindiajobs](https://jobs.theindiajobs.com/c/Gofrugal-Technologies-Pvt-Ltd/jobs/Mobile-App-Developer-9WmgbfPM6H) |
| Ships printer drivers as separate Play apps: `com.gofrugal.library.printer`, `tvsprinter.library.gofrugal.com.androidtvsprinter`, NGX Printer, weighing scale library | Play search results |
| GoBill APK 82.6 MB, largest Indian app here | AppBrain |

### Marg ERP

| Fact | Evidence |
|---|---|
| Data stored as FoxPro DBF files in a local `Data` folder; backups to a `Backup` folder or C drive | Vendor support, [Marg Care DBF](https://care.margcompusoft.com/Question.aspx/1523/1/dbf), [Marg Care backup](https://care.margcompusoft.com/Question.aspx/168738/1/Restoring-IMP-Backup-in-Marg) |
| Windows and Linux on-premise listings | [Capterra](https://www.capterra.com/p/151832/Erp-Software-9/) |
| Many separate Android apps (MargBooks, eBilling, MargPay, order apps) | Play search results |
| Backend language | not found |

### Busy

| Fact | Evidence |
|---|---|
| MS Access (file mode) or MS SQL Server (client-server); switch advised above 2 GB | Vendor FAQ, [Busy Access to SQL](https://busy.in/faqs/data-conversion/access-to-sql-vice-versa/1/) |
| Company data as Jet 4 `.bds` files per year | Third party, [Univik](https://univik.com/file/extension/bds-file.html) |
| Owned by IndiaMART | [Uplers](https://www.uplers.com/company/busy-infotech-pvt-ltd--an-indiamart-company-12564) |
| Android app has 0 trackers and only 10 permissions | [Exodus](https://reports.exodus-privacy.eu.org/en/reports/in.busy.app/latest/) |

### Zoho (POS, Books, Inventory)

| Fact | Evidence |
|---|---|
| Runs its own data centres, says no AWS or Azure; India data in Mumbai, Delhi, Chennai | News quoting founder, [Business Today](https://www.businesstoday.in/latest/corporate/story/we-dont-use-aws-or-azure-sridhar-vembu-clears-air-on-arattai-zohos-desi-tech-backbone-496250-2025-09-30) |
| Builds its own servers (Nathu La, June 2026) | News, [Business Today](https://www.businesstoday.in/technology/artificial-intelligence/story/zoho-unveils-india-designed-nathu-la-server-deepens-push-to-own-ai-and-cloud-infrastructure-stack-535955-2026-06-10) |
| POS: offline billing with later sync; thermal printers, scanners, displays, scales; Cash, card, UPI split payments | Play description via [AppBrain](https://www.appbrain.com/app/com.zakya.pos) |
| Printer setup in Windows app; Ethernet printer static IP guide | Vendor, [hardware help](https://www.zoho.com/en-in/pos/resources/help/hardware.html), [Ethernet](https://www.zoho.com/en-in/pos/resources/help/ethernet-printer.html) |
| Pine Labs terminals mapped to registers; Paytm integration | Vendor, [Pine Labs](https://www.zoho.com/en-in/pos/resources/help/pine-labs.html), [Paytm](https://www.zoho.com/en-in/pos/resources/help/paytm-integration.html) |
| No third-party trackers in Books or Inventory | Exodus, [Books](https://reports.exodus-privacy.eu.org/en/reports/com.zoho.books/latest/) |
| App framework | not found |

### DotPe

| Fact | Evidence |
|---|---|
| "ReactJS, React Native, Golang, MySQL, NoSQL, hosting AWS" | Job post, [Cutshort](https://cutshort.io/company/dotpe-70-FsLtiom8) |
| Backend Engineer (Golang) | Job post, [foundit](https://www.foundit.in/job/back-end-developer-dotpe-gurugram-46453556) |
| Merchant app "Digital Showroom" (`com.digitaldukaan`) with AppsFlyer, CleverTap, Crashlytics, Firebase, Sentry | [Exodus](https://reports.exodus-privacy.eu.org/en/reports/com.digitaldukaan/latest/) (2021) |
| Support desk on Zoho Desk with printer setup article | [DotPe help](https://dotpeindia.zohodesk.in/portal/en/kb/articles/how-to-add-a-printer) |

### Restroworks (Posist)

| Fact | Evidence |
|---|---|
| Android package `com.ionicframework.posistlite`: Ionic hybrid app | Play listing (inferred from package id, which Ionic's starter template generates) |
| MEAN/MERN: Node.js, Express, MongoDB, React or Angular | Job posts, [Hirist](https://www.hirist.tech/j/restroworks-senior-software-engineer-mean-mern-stack-1530723), [PlacementIndia](https://www.placementindia.com/job-detail/mean-stack-developer-jobs-in-delhi-kirti-nagar-for-posist-technolgies-1049495.htm) |
| Rebranded Posist to Restroworks in 2024 | Vendor, [news](https://www.restroworks.com/news/posist-restroworks-rebranding-2024/) |
| Offline approach, printing, cloud | not found |

### eats365

| Fact | Evidence |
|---|---|
| iPad-only POS; one licence and one iPad per terminal | Vendor support, [getting started](https://support.eats365pos.com/quick-links/getting-started-with-eats365-pos) |
| Built-in offline mode for orders, cash, printing; auto sync; table management needs "Local Synchronization"; do not clear app data while offline | Vendor, [offline mode](https://support.eats365pos.com/maintain-restaurant-operations-using-offline-mode) |
| Printers found by network scan; Ethernet works locally | Vendor, [printer troubleshooting](https://support.eats365pos.com/troubleshooting/pos-not-connecting-to-a-printer) |
| Backend, cloud | not found |

### Loyverse

| Fact | Evidence |
|---|---|
| POS sells and runs shifts offline; manual sync button | Vendor, [offline help](https://help.loyverse.com/help/offline-work-of-pos) |
| Printers: Star, Epson, Citizen, Xprinter and others; ESC/POS (Epson command set) | Vendor, [hardware](https://loyverse.com/hardware), [llms.txt](https://loyverse.com/llms.txt) |
| Six trackers including FullStory session replay and Sentry | [Exodus](https://reports.exodus-privacy.eu.org/en/reports/com.loyverse.sale/latest/) |
| Backend stack | not found (job post names no stack, [Built In](https://builtin.com/job/backend-engineer/7653225)) |

### Square POS

| Fact | Evidence |
|---|---|
| Android POS mega-repo: 2M lines Kotlin, 1M Java, 3,500+ Gradle modules (Nov 2021) | Blog, [Herding Elephants](https://developer.squareup.com/blog/herding-elephants/) |
| Backend Go, Java, Ruby on Rails; hybrid of own data centres, AWS and Google Cloud; in-house deploy platform on Kubernetes ideas; Terraform | Job posts, [Square careers](https://www.smartrecruiters.com/Square/743999658087269), [Cloud Foundations](https://www.smartrecruiters.com/Square/743999730924590) |
| Offline card payments must sync within 24 to 72 hours | Vendor, [help](https://squareup.com/help/us/en/article/7777-process-card-payments-with-offline-mode) |
| APK 234.3 MB, the largest here; 50 permissions | AppBrain, Exodus |

### Shopify POS

| Fact | Evidence |
|---|---|
| 2019 six-week React Native trial on POS; new POS native on iOS and React Native on Android, launched 2020 | Blog, [Shopify Engineering, Jan 2020](https://shopify.engineering/react-native-future-mobile-shopify) |
| Sept 2026: all mobile apps moving to Swift and Kotlin with AI help; POS not named but "the rest of our apps will be migrated soon" | Blog, [Back to native](https://shopify.engineering/back-to-native); news, [InfoQ](https://www.infoq.com/news/2026/09/shopify-drops-react-native/) |
| Facebook Flipper in the APK (a React Native debug tool) | [Exodus](https://reports.exodus-privacy.eu.org/en/reports/com.shopify.pos/latest/) (supports React Native on Android, inferred) |
| Offline: cash and custom payments, scanners, printing over Bluetooth/LAN/USB if connected. No login, product edits, returns, discount codes, card capture | Vendor, [offline features](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/selling-offline/offline-features) |
| Printers: Star TSP143IIIBI2 (1-to-1 Bluetooth pairing), Epson TM-m30II/III; USB through POS Hub recommended | Vendor, [supported printers](https://help.shopify.com/en/manual/sell-in-person/hardware/receipt-printers/supported-receipt-printers) |
| Third parties extend POS through React-based POS UI extensions with a printing API | Docs, [Shopify dev](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/printing-api.md) |

### Toast

| Fact | Evidence |
|---|---|
| Android POS in Java and Kotlin on Toast hardware; backend Java/Kotlin microservices on DropWizard, newer work in Kotlin and Go | Job posts, [Toast careers](https://careers.toasttab.com/jobs/senior-backend-engineer-high-availability-infrastructure-remote-united-states), [Built In](https://builtin.com/job/senior-software-engineer/7571781) |
| AWS (S3, RDS, DynamoDB, Lambda), Terraform, Pulsar, Camel, RabbitMQ for tablet-to-cloud traffic, PostgreSQL, Aurora, DynamoDB | Job posts (same) |
| Offline with local sync: one Ethernet-wired hub device relays updates to other devices and KDS; offline after 40 s without internet; separate check-number range; login, EMV, gift cards off | Docs, [local sync](https://doc.toasttab.com/doc/platformguide/platformOfflineModeLocalSync.html), [offline mode](https://doc.toasttab.com/doc/platformguide/platformOfflineMode.html) |
| Offline card data encrypted and stored on device until online | Docs, [offline payments](https://doc.toasttab.com/doc/platformguide/platformOfflinePaymentsOverview.html) |

### Clover

| Fact | Evidence |
|---|---|
| Android-based devices; Clover Android SDK for apps on the device; REST API for web apps | Docs, [architecture](https://docs.clover.com/dev/docs/clover-architecture), [SDK](https://clover.github.io/clover-android-sdk/overview-summary.html) |
| Custom receipts via CloverConnector; pre-scale bitmaps to 576 px wide | Docs, [custom receipts](https://docs.clover.com/docs/creating-custom-receipts) |
| Payments SDK only works on Clover devices | Docs, [SDK FAQ](https://docs.clover.com/dev/docs/android-sdk-faqs) |
| Backend Java, Spring Boot; cloud named only as "AWS, Azure or GCP" in jobs | Job posts, [Dice](https://www.dice.com/job-detail/0b851bff-eedf-44b3-8fc1-0d02fda76fda) |

### Lightspeed

| Fact | Evidence |
|---|---|
| K-Series came from the iKentoo acquisition; iPad app | [App Store](https://apps.apple.com/app/id1486190847), [TouchBistro summary](https://touchbistro.com/?p=7437) |
| Google Cloud (2022 statement by an analytics manager) | [StackShare](https://stackshare.io/companies/lightspeed) |
| Offline: active POS caches data; passive devices send to it over LAN; printers and KDS need the LAN; card terminals offline only on 4G and in standalone mode | Vendor, [K-Series offline](https://k-series-support.lightspeedhq.com/hc/en-us/articles/53028167251867-Offline-POS-functionality) |
| Tempo iOS app in Swift and Objective-C | Job post, [Greenhouse](https://job-boards.greenhouse.io/lightspeedhq/jobs/7682663) |

## Patterns

| Area | What most do | What the best do | What the weak do |
|---|---|---|---|
| App type | Native Kotlin on Android, plus a separate desktop app | One codebase per platform, very modular (Square 3,500 modules), or own hardware (Toast, Clover) | Hybrid wrappers kept alive for years (Posist on Ionic, min Android 4.4) |
| Local data | SQLite/Room on phone; Access, SQL Server or FoxPro on PC | Local copy of menu, prices and staff so billing never waits on the network | Cloud-only tiers with no offline (Petpooja POS Lite, myBillBook mobile) |
| Multi-device offline | Each device alone; sync later through the cloud | A LAN hub (Toast hub, Lightspeed active POS, Petpooja Bridge Server, eats365 local sync) | Devices can't see each other's orders until internet returns |
| Sync | Upload queue on reconnect, manual "sync" button | Separate offline number ranges so bill numbers never collide (Toast) | Paid per-device sync licences (Vyapar) |
| Printing | Bluetooth or USB ESC/POS on phones; Windows driver on PC | Tested printer list, image receipts at fixed width (Clover 576 px), USB hub for reliability (Shopify) | Separate printer "driver" apps per brand (Gofrugal) |
| Payments | UPI QR on bill; card terminal integration (Pine Labs, Paytm) | Own rails (Square, Toast, Clover) with offline card capture | Locked to one processor, no alternative |
| Cloud | AWS for Indian startups; GCP for OkCredit, Lightspeed; Zoho own DCs; Oracle for Gofrugal | Managed services (Pub/Sub, Cloud SQL) over self-hosting | Single VM until it fell over (OkCredit before 2019, per its CTO) |
| Analytics | Firebase + Crashlytics + Mixpanel or CleverTap | Few SDKs (Square 3, Shopify 2, Zoho 0) | 9 to 10 SDKs incl. session replay and ad attribution (Vyapar, Khatabook) |
| App size | 30 to 60 MB | Under 40 MB (OkCredit, Petpooja, Khatabook) | 82 MB (GoBill), 234 MB (Square) |
| Min Android | 7.0 | Khatabook still supports 5.1, Vyapar 6.0 | Shopify needs 10, Square and myBillBook need 9 |

## Our stack vs theirs

### Where we are faster to build

| Point | Why |
|---|---|
| One codebase for phone, tablet and PC | Everyone else keeps two to four (Vyapar: Kotlin + Electron + web; Khatabook: Kotlin + Swift + React) |
| Updates without store review | Service-worker updates; they ship a Play build each time (OkCredit pushed 5 builds between 6 Nov and 14 Dec 2026, per AppBrain) |
| No desktop installer | Petpooja, Marg, Busy, Gofrugal need an install team or Windows setup |
| No server to run per shop | Petpooja Bridge Server and Busy SQL Server live on the shop PC; our Durable Object is per store in the cloud |

### Where we are lighter

| Point | Numbers |
|---|---|
| Install size | TWA shell plus cached assets, likely a few MB (inferred, not yet measured) vs 18 to 234 MB |
| Trackers | PostHog + Sentry (2) vs 9 to 10 in Vyapar and Khatabook |
| Running cost | Cloudflare minimum vs GKE, RDS, Pub/Sub clusters at OkCredit and Toast scale |
| Min device | Any Chrome on Android 7+ (to be checked against TWA and Web Bluetooth support) |

### Where we are riskier

| Risk | Why it is ours only |
|---|---|
| Printing | Every competitor prints through native Bluetooth, USB or Windows drivers. Nobody here prints through Web Bluetooth or Web Serial. Cheap Indian printers are untested |
| Storage | They use SQLite files the OS keeps. IndexedDB can be evicted unless persistent storage is granted |
| Multi-device offline | Best-in-class keep tills in sync over the LAN with a hub. Our devices only meet through the Durable Object, so two phones offline can't see each other's bills |
| iOS | Shopify, Lightspeed and eats365 lean on iPad. Web Bluetooth and Web Serial do not exist in iOS Safari |
| Trust | Owners know "app from Play Store" and "software on PC". A web app may read as less solid, even inside a TWA |
| Card payments | Competitors with card rails capture cards offline. We record "marked paid" only |

### What to copy

| Copy | From | How for us |
|---|---|---|
| Separate offline bill-number range per device | Toast | Prefix numbers with a device code so offline bills never collide |
| Explicit "what works offline" list in help | Shopify, Lightspeed | One help screen; keep login cached so it is never needed offline |
| Fixed-width image receipts | Clover (576 px) | Already planned; use 384 px (58 mm) and 576 px (80 mm) presets |
| Tested printer list | Shopify, Loyverse | Buy and test 5 cheap Indian printers; publish the list |
| "Don't clear app data offline" warning | eats365, Shopify | Warn before logout or clear when unsynced ops exist |
| Optional LAN hub later | Toast, Petpooja | A "main phone" mode that other phones reach over local Wi-Fi, if multi-till demand appears |
| Few SDKs | Square, Zoho, Busy | Keep to PostHog + Sentry; no ad attribution, no session replay by default |
| Keep min Android low | Khatabook (5.1), Vyapar (6.0) | Check TWA and Chrome floor and test on an Android 7 phone |

## Risks and open questions

| Item | Status |
|---|---|
| Web Bluetooth with clone ESC/POS printers (BLE vs classic SPP) | Open. Many cheap printers speak only Bluetooth Classic, which Web Bluetooth cannot reach. Web Serial over Bluetooth on Android needs checking |
| IndexedDB persistence on low-end phones under storage pressure | Open. Need `navigator.storage.persist()` behaviour in a TWA |
| Whether Vyapar or myBillBook use Flutter anywhere | Not found. Job posts point to native Kotlin; no APK checked |
| Auth and OTP vendors of Indian competitors | Not found for all. Needs APK inspection or network capture |
| Exodus reports for Khatabook, DotPe are from 2021 | Their SDK lists may have changed |
| myBillBook size 18.6 MB is from an older build on AppBrain | Recheck |
| Shopify POS still on React Native in Dec 2026? | Likely yes, with a Kotlin move announced; not confirmed for POS |
| Petpooja's new Android POS app (v1.0, Dec 2026) | Watch: the market leader is moving to Android counters |
| Square, Toast, Clover payment rails are not available in India | Their offline card designs are reference only |
| Cloudflare Durable Objects have no India jurisdiction | Same issue as in the stack doc; Zoho markets India-only hosting, which could matter to some buyers |

## Why they chose what they chose

Reasoning from the evidence above and the era each product was born in. These are inferences, not quotes from the companies, unless a source is given in the per-competitor notes.

| Choice | Who | Why they picked it | Cost of the choice |
|---|---|---|---|
| Windows desktop with a local database (FoxPro, MS Access, SQL Server, Bridge Server) | Marg, Busy, Gofrugal, Petpooja | Born in the 1990s to 2010s when shops had a PC and no reliable internet. Windows drivers make any printer, cash drawer and scale work. Local files keep billing alive with no network | Needs a PC, an install visit and manual backups. Hard to update. Weak on phones |
| Native Android (Kotlin, SQLite/Room) | Vyapar, Khatabook, OkCredit, myBillBook, Square | Their user only has an Android phone. Native gives full Bluetooth Classic and USB printing, SMS read for OTP and UPI SIM binding, background sync, and fast on cheap phones. Android hiring pool in India is large | Separate iOS, web and desktop apps to build. Large installs (18 to 234 MB) and slow Play review for each fix |
| Electron desktop | Vyapar, Swipe | Reuse web code (React) for a Windows app that still reaches local printers through Node | Heavy install, about 100 MB+ |
| React Native or Ionic/Cordova hybrid | Shopify (Android), DotPe, Restroworks, parts of Gofrugal | One code base for iOS and Android, ship faster with web skills | Bridges to printers and scanners still need native code. Shopify is moving back to Kotlin in 2026 for speed and polish |
| iPad app | Lightspeed, eats365, Shopify iOS | Western restaurants and boutiques use iPads, and iOS hardware is uniform | Too expensive for small Indian shops |
| Own hardware (Android based) | Toast, Clover, Square Terminal | Control the whole counter, lock-in, and earn on card payments | Capital heavy. Not our model (we are SaaS only) |
| Node.js / TypeScript backend | Vyapar, Khatabook, Restroworks | Same language as the web team, fast to build JSON APIs | Fine at their scale |
| Go backend | OkCredit, DotPe, Square, Toast | Cheap servers at high request volume, simple to run, fast | Smaller hiring pool than Node in India |
| Ruby on Rails / Java Spring | myBillBook, Square, Shopify, Clover | Mature, fast CRUD, big libraries for accounting and payments | Heavier servers |
| PHP (Laravel, CodeIgniter) | Petpooja | Cheapest Indian hiring pool when they started (2011) | Older code base |
| Postgres / MySQL in the cloud | Most | Money data needs transactions and reports; well known | They run a database server per region |
| AWS / Google Cloud | Petpooja, Swipe, DotPe, Toast (AWS); OkCredit, Lightspeed (GCP) | Mumbai regions for data localisation, startup credits | Ops work and fixed monthly cost |
| A local hub on the shop network | Toast, Lightspeed, Petpooja, eats365 | Many tills, kitchen screens and printers stay in sync when internet drops | Extra device and setup |
| Many tracking SDKs (CleverTap, Mixpanel, AppsFlyer) | Vyapar, Khatabook, DotPe, Swipe | Paid marketing and re-engagement pushes at scale | Bigger app, privacy cost, slower phones |
| Own payments (UPI app, Paytm/Pine Labs) | OkCredit, Petpooja, Square, Clover | Payments are their real revenue, software is the hook | Regulated, RBI licences or partners |

### What this means for our SaaS-only stack

| Our choice | Why it fits us | Where they are right and we must adapt |
|---|---|---|
| Web app (PWA) first | One code base on any phone, tablet or PC; updates instantly with no Play review; a few MB | Native apps reach Bluetooth Classic printers. We need a thin native wrapper for printing if hardware tests show Classic printers dominate |
| Own sync to one Durable Object per store | No database server to run, cost scales with shops, natural tenant isolation | Copy their local-hub idea later for multi-till shops |
| TypeScript everywhere | Same reasons as Vyapar and Khatabook: one language, fast to build | None |
| No hardware, no payments licence | SaaS only; UPI QR needs no gateway | Payment revenue is how others fund free tiers. Our revenue is the subscription only |
| PostHog + Sentry only | Small app, no ad tracking | None |
