# Type, layout, buttons and pictures

## Fonts

| Finding | Source |
|---|---|
| Humanist sans (open shapes, like Inter, Segoe, Roboto) reads better at a glance than square grotesque; the gap grows at small sizes | [MIT AgeLab / Monotype study](https://pubs.lib.uiowa.edu/driving/article/28591/galley/136883/view), [AgeLab project](https://agelab.mit.edu/transportation-and-livable-communities/projects/glance-based-legibility) |
| Bigger is better for glance reading; avoid small text in fonts with a small x-height | [NN/g glanceable fonts](https://www.nngroup.com/articles/glanceable-fonts/) |
| Letter spacing explains much of why some fonts read better; tight spacing looks darker and harder | [Arditi and Cho](https://pmc.ncbi.nlm.nih.gov/articles/PMC4612630), [MIT 6.813](https://web.mit.edu/6.813/www/sp17/classes/16-typography) |
| Fixed-distance screens: text floor 16 arcminutes, about 9 pt at a seated desk; 0.11 in tall at 24 in, 0.22 in at 48 in | [ACORN HSI style guide](https://arxiv.org/pdf/2312.12579) |
| Fluent reading range is 0.2 to 2 degrees of x-height; one CSS pixel is 1.278 arcminutes | [Legge and Bigelow](https://legge.dl8.umn.edu/sites/legge.psych.umn.edu/files/2020-08/Legge%20Bigelow%202011%20Does%20size%20matter%20for%20reading%3F%20A%20review%20of%20findings%20from%20vision%20science%20and%20typography.pdf) |
| Size type with `clamp()` and rem so zoom and the user's font setting still work; viewport units alone block zoom | [web.dev fluid type](https://web.dev/articles/baseline-in-action-fluid-type) |
| Fluid type does not replace layout breakpoints | [Smashing](https://shop.smashingmagazine.com/2022/01/modern-fluid-typography-css-clamp/) |
| Toast text follows the device's display setting; Square merchants complain they cannot change it | [Toast community](https://community.toasttab.com/t5/restaurant-operations/button-font-size-toast-go2/m-p/10582), [Square community](https://community.squareup.com/t5/Questions-How-to/Editing-Grid-from-5x5-to-3x3/m-p/115131) |

## Buttons and touch

| Finding | Source |
|---|---|
| Minimum target 44 x 44 pt (Apple), 48 x 48 dp (Material), 44 x 44 px (WCAG AAA); 24 px is only the legal floor (WCAG 2.2 AA) | [Adrian Roselli](https://adrianroselli.com/2019/06/target-size-and-2-5-5.html), [WCAG 2.5.8 guide](https://allaccessible.org/blog/wcag-258-target-size-minimum-implementation-guide) |
| NN/g: at least 1 x 1 cm physical; side-by-side pairs beat stacked pairs | [NN/g touch targets](https://www.nngroup.com/articles/touch-target-size/) |
| Touch accuracy is 7 mm in the centre and 12 mm at the corners; edges are harder | [Hoober 2017](https://www.uxmatters.com/mt/archives/2017/07/design-for-fingers-touch-and-people-part-3.php), [Hoober 2013](https://uxmatters.com/mt/archives/2013/11/design-for-fingers-and-thumbs-instead-of-touch.php) |
| Fitts's law: time to hit a target grows with distance and shrinks with size; errors fall as size grows | [NN/g Fitts](https://www.nngroup.com/articles/fitts-law/), [Laws of UX](https://lawsofux.com/fittss-law/) |
| Square buttons give more tap area; keep common tasks within three steps; common functions always in the same place | [KMOK Design](https://www.kmokdesign.com/retechpos), [FTx](https://goftx.com/blog/pos-transaction-speed-importance/) |

## Icons

| Finding | Source |
|---|---|
| Icons need visible text labels, always; hover labels fail on touch | [NN/g icon usability](https://www.nngroup.com/articles/icon-usability/) |
| With labels users predicted the action 88% of the time, without 60% | [UserTesting via CXL](https://cxl.com/blog/icon-usability-testing/) |

## Item tiles and pictures

| Finding | Source |
|---|---|
| Staff rely on muscle memory for tile positions; text tiles fit more items | [Patent 11488236](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11488236) |
| Pictures help new and multilingual staff find items, but make tiles bigger and fewer | [Patent 11488236](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11488236), [Heartland](https://blog.heartlandschoolsolutions.com/quick-tips-to-optimize-your-k-12-pos-menu-boards) |
| Text over a photo reads worse | [Patent 11488236](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11488236) |
| Photos cost space, memory and upkeep | [Dev.Pro](https://dev.pro/insights/designing-a-pos-system-ten-user-experience-tactics-that-improve-usability/) |
| Colour by group helps staff find buttons; fewer, larger buttons when adding images | [Heartland](https://blog.heartlandschoolsolutions.com/quick-tips-to-optimize-your-k-12-pos-menu-boards) |
| Square: Tall tiles (4 columns) or Wide (2 columns, longer names) | [Square help](https://squareup.com/help/au/en/article/8634) |
| Toast: default grid 8 rows x 5 columns, adjustable; per-item POS name and colour, colour by group | [Toast Open View](https://support.toasttab.com/en/article/Get-Started-Open-View), [Toast button colour](https://doc.toasttab.com/doc/platformguide/adminAssigningPOSButtonNicknameColorinMenuBuilder.html) |

## Layout

| Finding | Source |
|---|---|
| Pick layout by window width: under 600 compact, 600 to 839 medium, 840+ expanded | [Android window size classes](https://developer.android.com/develop/adaptive-apps/guides/use-window-size-classes) |
| Big screens: grid middle, order always on the right | [Any-screen research](2026-12-20-any-screen-and-friction.md) |
| Place key targets where they are easy to reach | [Laws of UX](https://lawsofux.com/fittss-law/) |

## Current app against these rules

| Part | Now | Rule | Change |
|---|---|---|---|
| Body text | 14 px | Bigger is better at a glance | 16 px base |
| Tab labels | 12 px grey | Labels must be readable | 13 to 14 px, darker grey |
| Secondary text | 13 px | Floor about 12 px at a desk; counters are read from further | 14 px floor for anything you act on |
| Item name | 16 px | Glance reading, arm's length | 17 to 18 px, scaling to 20 on big screens |
| Prices and totals | Tabular figures already | Keep | Keep |
| Titles | Serif, uppercase, wide tracking | Uppercase and serif slow glance reading at small sizes | Keep for the shop name only; screen titles in normal case |
| Sizes | Fixed px | Use clamp() with rem | One fluid scale, 4 steps |
| Buttons | 44 to 68 px | 44 minimum, bigger for main actions | Keep; Charge at least 56 tall on big screens |
| Tiles | Text, 140 px min | Text default, more items per screen | Keep text; optional small photo above the name, never text on photo |
| Tile colour | None | Group colour helps finding | Optional soft category tint, off by default; show both in the mockup |
| Icons | Tab icons with words | Always labels | Keep words everywhere |
| Corners and edges | Back button top left, Charge bottom right | Edges are harder to hit | Keep Charge big and close to the grid |

## Rules we follow

| Rule | Value |
|---|---|
| Font | System humanist sans (Inter where present); no thin weights |
| Type scale | 14, 16, 18, 22, 32 px, sized in rem with clamp() so zoom works |
| Smallest text | 14 px for anything you act on |
| Targets | 48 px minimum, 56 px for main actions, 8 px gap |
| Labels | Every icon has a word |
| Tiles | Text first; photo optional and small; never text on a photo |
| Same place every time | Charge, back and tabs never move between screens |
| Layout switch | One switch at 840 px wide |
