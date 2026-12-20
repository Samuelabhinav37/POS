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

## Round 8 review: spacing, layout, glass

### What looks wrong in round 8

| Where | Problem |
|---|---|
| Computer | Four zones side by side (menu bar, categories, grid, order), each with its own edge and padding; the category column is mostly empty |
| Spacing | Paddings mixed (10, 12, 14, 20, 24px), so nothing lines up across columns |
| Order panel | Outlined steppers repeated on every line, full-width dividers, a gap between the order type and the totals |
| Glass | White glass on a light, flat page just looks grey; the dark phone bar sits on empty grey |

### What Mobbin shows

| App | Pattern |
|---|---|
| Shopify admin | One grey canvas; sidebar same grey with no border; content in white rounded cards; nav rows are icon plus word; sub-items nest under the active item |
| DoorDash web | One left sidebar (icon plus word rows), grid with even 16px gaps, 24px page margin |
| sweetgreen, Uber Eats, Instacart | Cart is one white panel on the right; rows: name, small borderless stepper, price; totals and a full-width button pinned to the bottom |
| Blank Street, Blue Bottle | Quiet palette, categories as a plain text tab row, hairline dividers, lots of white space |
| Square demo | Grid left, plain text cart right, Charge pinned at the bottom of the cart |

### How Shopify's glass really works (measured on hardware.shopify.com)

| Part | Value |
|---|---|
| Nav bar | rgba(30,30,30,.6), blur 20px, saturate 1.8, hairline white 10% border, radius 25px |
| Dropdown panels | Same tint, blur 40px, radius 40px, shadow 0 4px 20px rgba(0,0,0,.15) |
| Backdrop behind a popup | rgba(0,0,0,.4) with only 5px blur, so the page stays recognisable |
| Why it works | The page is dark with big photos, so the glass has something to show |

Apple: glass belongs to the floating control layer only, never content; on bright content add a dim layer of about 35%; avoid glass on glass. NN/g: glass hurts legibility unless the panel is near opaque over busy backgrounds.

Meaning for us: our app is light and flat, so glass panels will always read as grey. Use the Shopify backdrop (dim 40%, blur 5px) behind popups, keep the popup itself solid white, and keep the Charge bar solid.

### Sources

- https://hardware.shopify.com/ (computed styles)
- https://developer.apple.com/design/human-interface-guidelines/materials
- https://www.nngroup.com/articles/glassmorphism/
- https://developer.android.com/codelabs/adaptive-material-guidance
- Mobbin: Shopify https://mobbin.com/screens/9d340199-2077-4a72-9fd6-4e235e10b410, DoorDash https://mobbin.com/screens/97763dbc-2558-442a-876f-b713e7d55974, sweetgreen https://mobbin.com/screens/1057b3f6-3710-4f37-b2f0-8e5ada1eb6d4, Uber Eats https://mobbin.com/screens/5a3e701b-f2d5-4307-8ff5-d026d7d5ac0c, Instacart https://mobbin.com/screens/d348ad45-becf-4175-bac1-2ebaebd3263b, Blank Street https://mobbin.com/screens/72bb4cc2-5638-4758-af69-9e4f34054444

## Round 9 collisions and the fix (round 10)

| Collision found by an automatic overlap check | Fix, and why |
|---|---|
| Tablet: last row of tiles under the Charge bar and cut at the screen edge | Grid shows only whole rows as pages with a pager, the way Square (add/delete pages, auto tile size) and Toast (items land on later pages) work; positions stay fixed, which helps staff memory |
| Phone: category pill cut at the right edge | Pills sized to fit the width (5 categories fit on a 390 screen) |
| Narrow order panel: item name touching the stepper | Panel 380px, price column 68px, long names wrap |
| Doubled line between order items | One divider only |
| Order type far from the order | Here / To go / Table moved under the Order title, as in Toast and Square |

Sources: https://squareup.com/help/article/7804, https://support.toasttab.com/en/article/Get-Started-Open-View
