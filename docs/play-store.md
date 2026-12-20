# Play Store listing

The Play app is a Trusted Web Activity: a thin Android shell that opens the hosted web app in Chrome. Same code, and Web Bluetooth printing keeps working.

| # | Step | Who | Notes |
|---|---|---|---|
| 1 | Pick a domain and host `dist/` on HTTPS | You decide, I deploy | e.g. `pos.samuelabhinav.com` on Cloudflare Pages. `public/_headers` already stops the service worker being cached |
| 2 | Play Console developer account | You | One-time fee, needs your ID |
| 3 | `npx @bubblewrap/cli init --manifest=https://<domain>/manifest.webmanifest` | Me | Package id e.g. `com.<you>.pos`; creates the signing key. Keep the key and its passwords safe: losing them means no more updates |
| 4 | `npx @bubblewrap/cli build` | Me | Needs JDK 17 and the Android SDK (Bubblewrap offers to install them). Outputs `app-release-bundle.aab` |
| 5 | Put `/.well-known/assetlinks.json` on the domain with the signing key's SHA-256 | Me | Bubblewrap prints it (`bubblewrap fingerprint`). Without it the app shows a browser bar. If Play App Signing is on, add Play's fingerprint too |
| 6 | Upload the AAB to internal testing, then production | You | Listing text below |

Listing text

| Field | Text |
|---|---|
| Title | POS: Cafe Billing, UPI, KOT |
| Short description | Bill in 2 taps. Works without net. Prints on your printer. Hindi and English |
| Data safety | Bills and menu stay on the phone. No account, no data collected or shared in this version |
| Category | Business |

Do not sell the subscription inside the Play app: Play takes 11 to 15%. Payment stays on our website ([saas-only research](research/2026-12-15-saas-only-pos.md)).
