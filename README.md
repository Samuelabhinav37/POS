# POS

Point of sale for small shops, United States first: tap items, take cash or the shop's own payment QR, print the receipt and kitchen ticket. Works without internet.

| Command | Does |
|---|---|
| `npm run dev` | Run locally |
| `npm test` | Money, order and receipt tests |
| `npm run test:screens` | Real sales on five screen sizes in Chrome: nothing cut, covered or overlapping |
| `npm run check` | Type check |
| `npm run build` | Build the installable app into `dist/` |
| `npm run golden` | Regenerate the 100 worked carts from the separate Python reference |
| `python -I tools/library.py <zip>` | Rebuild the ready-made items in `src/library.json` from the USDA food list |

Ready-made calories: [USDA FoodData Central](https://fdc.nal.usda.gov) (public domain). Scanned product details: [Open Food Facts](https://world.openfoodfacts.org) (ODbL), looked up by barcode and kept only in the shop's own list.

Plan: [docs/plan.md](docs/plan.md). Play Store steps: [docs/play-store.md](docs/play-store.md).
