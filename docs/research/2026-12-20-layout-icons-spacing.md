# Layout, icons and spacing (after round 7)

## What is wrong in round 7

| Where | Problem |
|---|---|
| Computer, Sell | Big empty area under the grid and in the middle of the order panel; Charge sits far from the items |
| Order panel | Each line takes two rows (name, then stepper), so only about 4 lines fit before scrolling |
| Upright tablet 820 | Phone layout stretched: wide empty bottom half, Charge far right, tabs spread across 820px |
| Top bar | Shop name left, search floating right, not lined up with the grid below; no search on phone |
| Tiles | Name top, price bottom, empty middle; tiles grow wide on big screens instead of adding columns |
| Order panel buttons | "Kitchen first" is the same size as Charge, so two big buttons compete |

## How others lay it out

| POS | Layout | Icons |
|---|---|---|
| Shopify POS 10 | Vertical sidebar nav, Smart Grid in the middle, cart always visible on tablet; "more line items in a single view"; workflows open as side windows so the cart stays visible | Nav has icon plus word; grid tiles are text only (custom icons on tiles not allowed) |
| Square | Item grid left, cart right with Charge at its bottom; pages of tiles; tile is photo or colour | Bottom bar is words only (Checkout, Orders, Transactions); no icons on tiles |
| Toast | Categories down the left, items in a grid, check on the right | Text buttons, colour by category |
| Loyverse / Clover | Grid plus ticket panel right | Icons in nav, text tiles |

Agreed pattern on wide screens: nav on the left, items in the middle, the order on the right with the total and Charge at its bottom. Everyone uses words on item tiles, icons only in navigation and always with a word.

## What staff and owners say

| Theme | Evidence |
|---|---|
| Too small on the counter | Bakery that moved from Square to Shopify: many elements and texts too small |
| Density vs size | Some shops want huge checkout buttons, high-volume shops want more room for items (Shopify feature request) |
| Hunting for buttons | Square owner: staff play "where's Waldo" after a layout change |
| Changes break habits | Shopify update caused items added by mistake and retraining after every update |
| Too many taps | Toast reviewer: some items take too many taps to reach |
| Interactions, not buttons | Creative Navy field research: cashiers tap fast when the flow makes sense; adding or hiding buttons both fail |

## Spacing that cuts mis-taps

| Finding | Source |
|---|---|
| Bigger targets cut misses and time; most people plateau near 20 mm | PMC3572909 touchscreen study |
| 1 mm gaps gave about 3x the errors of 5 mm gaps | arXiv 1809.05833 |
| Categories on the left cut selection time for new staff | ASU restaurant POS study, 2016 |

Our rules from this: tiles at least 112px tall and about 160px or more wide; 12px gaps between tiles (about 3 mm, never under 8px); 48px for every control and 56px for Charge; columns grow with width instead of tiles stretching; keep things where they are between updates.

## Sources

- https://www.shopify.com/blog/shopify-pos-design-update
- https://changelog.shopify.com/posts/shopify-pos-split-screen-home-layout-for-tablet
- https://changelog.shopify.com/posts/tablet-improvements-for-the-pos-app
- https://shopify.dev/docs/api/pos-ui-extensions/latest/ui-components/actions/tile
- https://community.shopify.com/t/feature-request-larger-check-out-screen-smaller-buttons/194474
- https://community.shopify.com/t/change-pos-add-to-cart-back-to-previous-version/323437
- https://squareup.com/help/article/8334-set-up-item-grid
- https://squareup.com/help/article/7804
- https://www.capterra.com/p/136301/Toast-POS/reviews/?page=12
- https://medium.com/uxjournal/the-design-principles-in-the-pos-system-pos-design-guide-part-2-57d1bcb30ac0
- https://pmc.ncbi.nlm.nih.gov/articles/PMC3572909
- https://arxiv.org/pdf/1809.05833
- https://keep.lib.asu.edu/system/files/c265/WangC_201605_HSE_RestaurantPOSInterfacesMenuOrganizationEfficiency.pdf
- https://www.fieldstack.com/blog/how-ergonomics-and-accessibility-power-better-retail-tech
- Mobbin: Square checkout demo https://mobbin.com/screens/8acf34b5-ee7f-4224-91c8-e4425e728680
