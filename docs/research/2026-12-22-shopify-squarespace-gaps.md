# What Shopify and Squarespace have that we do not

Date: 2026-12-22. Mockup: `mockups/round-15.html`.

## Gaps

| Need | Shopify POS | Squarespace | Us today | Decision |
|---|---|---|---|---|
| Refund | Per item, reason, restock (Pro plan) | From the order, any amount | Missing | Add |
| Discount | Order or item, percent or amount | One-time discount | Money code ready, no screen | Add, order level first |
| Custom amount, note | Yes | Quick Pay with a note | Missing | Add |
| Tips | 3 presets, custom, dollar presets on small bills, card readers only | On Pay Links | Missing | Add, for QR and cash too |
| Stock reasons and history | Count, received, damaged, theft or loss, promotion or donation, return, correction | Count only seen | Number only | Add 3 actions: Delivery, Waste, Count |
| Low stock | Alerts | Not checked | Sold out dot only | Add "Running low" with a level per item |
| Purchase orders, suppliers | Yes | No source found | Missing | Add as a shopping list per supplier |
| Cash drawer | Cash tracking by register and shift | No source found | Close day ignores the starting cash | Add starting cash, cash in and out |
| Reports | Many | Analytics panel | Today only | Add 7 and 30 days, profit, tips, waste |
| Staff PINs and roles | Yes (roles on Pro) | Not checked | Missing | After sync |
| Customers, gift cards | Yes | Gift cards not accepted at the counter | Missing | Later |
| Card payments | Own reader, Tap to Pay | Tap to Pay, Square Reader | QR and cash | Separate decision: needs a payment company and a phone app |
| Offline | Not re-checked | Needs internet (third-party search summary) | Everything except the first scan of a product | Our advantage, keep |

Skipped on purpose: transfers between locations, shipping, forecasting, 60 reports, custom fees.

## Ready-made items

- 128 now, about 300 planned: more muffins, drinks, bowls, pizza, tacos, kids, plus packaged chips, candy, bottles and cans
- Packaged items need barcode, calories and ingredients. Candidate source: USDA Branded Foods. To check before building: licence, barcode match, file size

## Sources

- https://www.shopify.com/pos/features
- https://help.shopify.com/en/manual/inventory-and-locations/adjusting-inventory/adjustment-history
- https://help.shopify.com/en/manual/sell-in-person/shopify-pos/tips
- https://help.shopify.com/en/manual/sell-in-person/shopify-pos/process-sales-transaction
- https://support.squarespace.com/hc/en-us/articles/360035711431-Selling-in-person-with-Squarespace
- https://squareup.com/help/us/en/article/8333-create-inventory-alerts
- Mobbin: Shopify iOS refund (92412b47), scanned items (b0ddb2c2), inventory (e817f82a)
